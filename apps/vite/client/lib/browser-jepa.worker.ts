import {
  JEPA_CONFIG, copyEncoder, createEncoder, embeddingSpread, encode, features,
  hashMetadata, randomGenerator, metadataSimilarity, validateJepaInference, validateJepaTraining,
  type Encoder, type JepaCheckpoint, type JepaDocument, type JepaNetwork,
  type JepaPoint, type JepaTrainRequest, type JepaWorkerCommand, type JepaWorkerEvent,
} from "./browser-jepa-model";

const scope = globalThis as unknown as {
  onmessage: ((event: MessageEvent<JepaWorkerCommand>) => void) | null;
  postMessage: (message: JepaWorkerEvent) => void;
};
type Pair = { context: number[]; target: number[] };
const { features: dimensions, latent, epochs } = JEPA_CONFIG;
let pauseRequested = false;
let resumeRun: (() => void) | null = null;
let busy = false;

function pairsFor(documents: JepaDocument[], seed: number): Pair[] {
  const random = randomGenerator(seed);
  return documents.flatMap(document => {
    const shuffled = [...document.tokens];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    const middle = Math.max(1, Math.floor(shuffled.length / 2));
    const a = features(shuffled.slice(0, middle));
    const b = features(shuffled.slice(middle));
    return [{ context: a, target: b }, { context: b, target: a }];
  });
}
function predictionLoss(pairs: Pair[], network: JepaNetwork): number {
  let loss = 0;
  for (const pair of pairs) {
    const prediction = encode(encode(pair.context, network.context), network.predictor);
    const target = encode(pair.target, network.target);
    for (let dim = 0; dim < latent; dim++) loss += (prediction[dim] - target[dim]) ** 2;
  }
  return loss / (pairs.length * latent);
}
function zeroGradient(inputSize: number): Encoder {
  return { weights: Array<number>(inputSize * latent).fill(0), bias: Array<number>(latent).fill(0) };
}
function gradients(pairs: Pair[], network: JepaNetwork): { context: Encoder; predictor: Encoder } {
  const context = zeroGradient(dimensions);
  const predictor = zeroGradient(latent);
  const z = pairs.map(pair => encode(pair.context, network.context));
  const dz = z.map(() => Array<number>(latent).fill(0));
  // Stop-gradient target: this branch receives EMA updates only, never gradients.
  for (let sample = 0; sample < pairs.length; sample++) {
    const prediction = encode(z[sample], network.predictor);
    const target = encode(pairs[sample].target, network.target);
    for (let row = 0; row < latent; row++) {
      const derivative = 2 * (prediction[row] - target[row]) * (1 - prediction[row] ** 2) / (pairs.length * latent);
      predictor.bias[row] += derivative;
      for (let col = 0; col < latent; col++) {
        predictor.weights[row * latent + col] += derivative * z[sample][col];
        dz[sample][col] += derivative * network.predictor.weights[row * latent + col];
      }
    }
  }
  // Variance regularization discourages the trivial constant-embedding solution.
  // It is part of training, not evidence of real-world recommendation quality.
  const varianceWeight = 4;
  const minimumStd = 0.16;
  for (let dim = 0; dim < latent; dim++) {
    const mean = z.reduce((sum, vector) => sum + vector[dim], 0) / z.length;
    const std = Math.sqrt(z.reduce((sum, vector) => sum + (vector[dim] - mean) ** 2, 0) / z.length + 1e-4);
    if (std < minimumStd) {
      const scale = -2 * varianceWeight * (minimumStd - std) / (latent * z.length * std);
      for (let sample = 0; sample < z.length; sample++) dz[sample][dim] += scale * (z[sample][dim] - mean);
    }
  }
  for (let sample = 0; sample < pairs.length; sample++) {
    for (let row = 0; row < latent; row++) {
      const derivative = dz[sample][row] * (1 - z[sample][row] ** 2);
      context.bias[row] += derivative;
      for (let col = 0; col < dimensions; col++) context.weights[row * dimensions + col] += derivative * pairs[sample].context[col];
    }
  }
  return { context, predictor };
}
function adam(parameters: number[], gradient: number[], first: number[], second: number[], step: number): void {
  const norm = Math.sqrt(gradient.reduce((sum, value) => sum + value * value, 0));
  const clip = norm > 1 ? 1 / norm : 1;
  const correction1 = 1 - 0.9 ** step;
  const correction2 = 1 - 0.999 ** step;
  for (let i = 0; i < parameters.length; i++) {
    const g = gradient[i] * clip;
    first[i] = 0.9 * first[i] + 0.1 * g;
    second[i] = 0.999 * second[i] + 0.001 * g * g;
    parameters[i] -= JEPA_CONFIG.learningRate * ((first[i] / correction1) / (Math.sqrt(second[i] / correction2) + 1e-8) + 1e-4 * parameters[i]);
  }
}
async function train(request: JepaTrainRequest): Promise<JepaCheckpoint> {
  const started = performance.now();
  let pausedMs = 0;
  const documents = request.documents;
  validateJepaTraining(request);
  const seed = hashMetadata(request.corpusKey);
  const ordered = [...documents].sort((a, b) => hashMetadata(a.id) - hashMetadata(b.id) || a.id.localeCompare(b.id));
  const heldOutCount = Math.max(2, Math.floor(ordered.length * 0.2));
  // Split by distinct metadata record BEFORE generating masked views. Held-out
  // records never update the model; their error does not select a checkpoint.
  const heldOutDocs = ordered.slice(0, heldOutCount);
  const trainingDocs = ordered.slice(heldOutCount);
  const evaluation = pairsFor(heldOutDocs, seed ^ 0x123456);
  const trainingEvaluation = pairsFor(trainingDocs, seed ^ 0x345678);
  const random = randomGenerator(seed);
  const online = createEncoder(dimensions, random);
  const network: JepaNetwork = { context: online, predictor: createEncoder(latent, random), target: copyEncoder(online) };
  const first = { context: zeroGradient(dimensions), predictor: zeroGradient(latent) };
  const second = { context: zeroGradient(dimensions), predictor: zeroGradient(latent) };
  const history: JepaPoint[] = [];
  const report = (epoch: number) => {
    const point = { epoch, training: predictionLoss(trainingEvaluation, network), heldOut: predictionLoss(evaluation, network) };
    if (!Number.isFinite(point.training) || !Number.isFinite(point.heldOut)) throw new Error("Training became numerically unstable. Your previous checkpoint is unchanged; try training again.");
    history.push(point);
    scope.postMessage({ type: "progress", point });
  };
  report(0);
  for (let epoch = 1; epoch <= epochs; epoch++) {
    const gradient = gradients(pairsFor(trainingDocs, seed + epoch), network);
    adam(network.context.weights, gradient.context.weights, first.context.weights, second.context.weights, epoch);
    adam(network.context.bias, gradient.context.bias, first.context.bias, second.context.bias, epoch);
    adam(network.predictor.weights, gradient.predictor.weights, first.predictor.weights, second.predictor.weights, epoch);
    adam(network.predictor.bias, gradient.predictor.bias, first.predictor.bias, second.predictor.bias, epoch);
    for (let i = 0; i < network.target.weights.length; i++) network.target.weights[i] = JEPA_CONFIG.ema * network.target.weights[i] + (1 - JEPA_CONFIG.ema) * network.context.weights[i];
    for (let i = 0; i < latent; i++) network.target.bias[i] = JEPA_CONFIG.ema * network.target.bias[i] + (1 - JEPA_CONFIG.ema) * network.context.bias[i];
    if (epoch % 12 === 0 || epoch === epochs) {
      report(epoch);
      if (epoch < epochs) {
        // Yield to the worker's message queue between batches. Keeping this
        // async frame alive preserves weights, Adam moments, seed and epoch.
        await new Promise<void>(resolve => setTimeout(resolve, 0));
        if (pauseRequested) {
          const pausedAt = performance.now();
          scope.postMessage({ type: "paused" });
          await new Promise<void>(resolve => { resumeRun = resolve; });
          resumeRun = null;
          pausedMs += performance.now() - pausedAt;
          scope.postMessage({ type: "resumed" });
        }
      }
    }
  }
  const targetVectors = documents.map(document => encode(features(document.tokens), network.target));
  const center = Array.from({ length: latent }, (_, dim) => targetVectors.reduce((sum, vector) => sum + vector[dim], 0) / targetVectors.length);
  const trainingTargets = trainingEvaluation.map(pair => encode(pair.target, network.target));
  const meanTarget = Array.from({ length: latent }, (_, dim) => trainingTargets.reduce((sum, vector) => sum + vector[dim], 0) / trainingTargets.length);
  const meanBaseline = evaluation.reduce((sum, pair) => {
    const target = encode(pair.target, network.target);
    return sum + target.reduce((loss, value, dim) => loss + (value - meanTarget[dim]) ** 2, 0);
  }, 0) / (evaluation.length * latent);
  const final = history[history.length - 1];
  return {
    schema: 1, corpusKey: request.corpusKey, trainedAt: new Date().toISOString(), network, center, history,
    metrics: { training: final.training, heldOut: final.heldOut, meanBaseline, spread: embeddingSpread(targetVectors), trainRecords: trainingDocs.length, heldOutRecords: heldOutDocs.length, durationMs: performance.now() - started - pausedMs },
  };
}
scope.onmessage = async event => {
  if (!event.data || typeof event.data.type !== "string") { scope.postMessage({ type: "error", message: "A typed JEPA worker command is required. No model or records were changed." }); return; }
  if (event.data.type === "health") { scope.postMessage({ type: "healthy", schema: 1, runtime: "gardenia-metadata-jepa" }); return; }
  if (event.data.type === "infer") {
    try {
      const { checkpoint, query, documents } = event.data;
      validateJepaInference(checkpoint, query, documents);
      scope.postMessage({ type: "inference", scores: documents.map(doc => ({ id: doc.id, score: metadataSimilarity(checkpoint, query, doc.text) })) });
    } catch (error) { scope.postMessage({ type: "error", message: error instanceof Error ? error.message : "Inference failed. No records were changed." }); }
    return;
  }
  if (event.data.type === "pause") { if (busy) pauseRequested = true; return; }
  if (event.data.type === "resume") { pauseRequested = false; resumeRun?.(); return; }
  if (event.data.type !== "train") { scope.postMessage({ type: "error", message: "Unsupported JEPA worker command." }); return; }
  if (busy) { scope.postMessage({ type: "error", message: "A training run is already in progress in this worker." }); return; }
  busy = true; pauseRequested = false;
  try { scope.postMessage({ type: "complete", checkpoint: await train(event.data) }); }
  catch (error) { scope.postMessage({ type: "error", message: error instanceof Error ? error.message : "Training stopped. Your previous checkpoint is unchanged. Try again." }); }
  finally { busy = false; resumeRun = null; }
};
