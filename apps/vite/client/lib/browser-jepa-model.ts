// Tiny metadata-only joint-embedding predictive model. No image decoding, network
// requests, pretrained weights, customer records, or availability decisions.
export const JEPA_CONFIG = {
  schema: 1, features: 96, latent: 12, epochs: 360,
  minRecords: 8, maxRecords: 128, learningRate: 0.006, ema: 0.98,
} as const;
export const JEPA_STORAGE_KEY = "gardenia-browser-jepa-v1";
export type JepaDocument = { id: string; tokens: string[] };
export type Encoder = { weights: number[]; bias: number[] };
export type JepaNetwork = { context: Encoder; predictor: Encoder; target: Encoder };
export type JepaPoint = { epoch: number; training: number; heldOut: number };
export type JepaCheckpoint = {
  schema: 1; corpusKey: string; trainedAt: string; network: JepaNetwork;
  center: number[]; history: JepaPoint[];
  metrics: {
    training: number; heldOut: number; meanBaseline: number; spread: number;
    trainRecords: number; heldOutRecords: number; durationMs: number;
  };
};
export type JepaTrainRequest = { corpusKey: string; documents: JepaDocument[] };
export type JepaWorkerCommand =
  | ({ type: "train" } & JepaTrainRequest)
  | { type: "health" }
  | { type: "infer"; checkpoint: JepaCheckpoint; query: string; documents: { id: string; text: string }[] }
  | { type: "pause" }
  | { type: "resume" };
export type JepaWorkerEvent =
  | { type: "progress"; point: JepaPoint }
  | { type: "healthy"; schema: 1; runtime: "gardenia-metadata-jepa" }
  | { type: "inference"; scores: { id: string; score: number }[] }
  | { type: "paused" }
  | { type: "resumed" }
  | { type: "complete"; checkpoint: JepaCheckpoint }
  | { type: "error"; message: string };

const stopWords = new Set("a an and are as at be been before between by for from give has have in into is it its little of on one or our that the their then these this through to two was were where which who with your".split(" "));
export function metadataTokens(text: string): string[] {
  return [...new Set((text.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").match(/[a-z]+/g) || [])
    .filter(word => word.length > 2 && word.length <= 100 && !stopWords.has(word))
    .map(word => word.length > 4 && word.endsWith("s") ? word.slice(0, -1) : word))].sort();
}
export function hashMetadata(text: string): number {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
  return hash >>> 0;
}
export function corpusFingerprint(documents: JepaDocument[]): string {
  const value = documents.map(doc => `${doc.id}:${doc.tokens.join(" ")}`).sort().join("|");
  return `metadata-v1-${hashMetadata(value).toString(16)}-${hashMetadata(value.split("").reverse().join("")).toString(16)}`;
}
// Used at the worker boundary as well as by the runtime audit. Do not trust a
// postMessage simply because its TypeScript sender has the expected type.
export function validateJepaTraining(request: JepaTrainRequest): void {
  const documents = request?.documents;
  if (!Array.isArray(documents) || documents.length < JEPA_CONFIG.minRecords || documents.length > JEPA_CONFIG.maxRecords
    || documents.some(doc => !doc || typeof doc.id !== "string" || !doc.id.trim() || doc.id.length > 400
      || !Array.isArray(doc.tokens) || doc.tokens.length < 4 || doc.tokens.length > 256
      || doc.tokens.some(token => typeof token !== "string" || !/^[a-z]{3,100}$/.test(token))
      || new Set(doc.tokens).size !== doc.tokens.length)
    || new Set(documents.map(doc => doc.id)).size !== documents.length
    || new Set(documents.map(doc => [...doc.tokens].sort().join(" "))).size !== documents.length) {
    throw new Error(`Training requires ${JEPA_CONFIG.minRecords}–${JEPA_CONFIG.maxRecords} distinct published descriptions with unique IDs and 4–256 usable tokens each.`);
  }
  if (request.corpusKey !== corpusFingerprint(documents)) throw new Error("The training data does not match its fingerprint. Refresh the gallery and retry.");
}
export function validateJepaInference(checkpoint: JepaCheckpoint, query: string, documents: { id: string; text: string }[]): void {
  if (!isJepaCheckpoint(checkpoint) || typeof query !== "string" || query.length > 32000 || !metadataTokens(query).length
    || !Array.isArray(documents) || !documents.length || documents.length > JEPA_CONFIG.maxRecords
    || documents.some(doc => !doc || typeof doc.id !== "string" || !doc.id.trim() || doc.id.length > 400 || typeof doc.text !== "string" || doc.text.length > 32000 || !metadataTokens(doc.text).length)
    || new Set(documents.map(doc => doc.id)).size !== documents.length) {
    throw new Error(`Inference needs valid weights, a descriptive query and up to ${JEPA_CONFIG.maxRecords} unique metadata records.`);
  }
}
export function randomGenerator(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value ^= value + Math.imul(value ^ (value >>> 7), 61 | value);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}
export function features(tokens: string[]): number[] {
  const vector = Array<number>(JEPA_CONFIG.features).fill(0);
  for (const token of tokens) {
    const hash = hashMetadata(token);
    vector[hash % vector.length] += (hash & 0x10000) ? 1 : -1;
  }
  const norm = Math.sqrt(vector.reduce((sum, value) => sum + value * value, 0)) || 1;
  return vector.map(value => value / norm);
}
export function encode(input: number[], encoder: Encoder): number[] {
  return encoder.bias.map((bias, row) => {
    let total = bias;
    for (let col = 0; col < input.length; col++) total += encoder.weights[row * input.length + col] * input[col];
    return Math.tanh(total);
  });
}
export function createEncoder(inputSize: number, random: () => number): Encoder {
  const scale = Math.sqrt(6 / (inputSize + JEPA_CONFIG.latent));
  return {
    weights: Array.from({ length: inputSize * JEPA_CONFIG.latent }, () => (random() * 2 - 1) * scale),
    bias: Array<number>(JEPA_CONFIG.latent).fill(0),
  };
}
export function copyEncoder(encoder: Encoder): Encoder {
  return { weights: [...encoder.weights], bias: [...encoder.bias] };
}
export function embeddingSpread(vectors: number[][]): number {
  if (vectors.length < 2) return 0;
  let total = 0;
  for (let dim = 0; dim < JEPA_CONFIG.latent; dim++) {
    const mean = vectors.reduce((sum, vector) => sum + vector[dim], 0) / vectors.length;
    total += Math.sqrt(vectors.reduce((sum, vector) => sum + (vector[dim] - mean) ** 2, 0) / vectors.length);
  }
  return total / JEPA_CONFIG.latent;
}
export function metadataSimilarity(checkpoint: JepaCheckpoint, query: string, document: string): number {
  const a = encode(features(metadataTokens(query)), checkpoint.network.target).map((value, dim) => value - checkpoint.center[dim]);
  const b = encode(features(metadataTokens(document)), checkpoint.network.target).map((value, dim) => value - checkpoint.center[dim]);
  const dot = a.reduce((sum, value, dim) => sum + value * b[dim], 0);
  const norm = Math.sqrt(a.reduce((sum, value) => sum + value * value, 0) * b.reduce((sum, value) => sum + value * value, 0));
  return norm > 1e-8 ? Math.max(-1, Math.min(1, dot / norm)) : 0;
}

export type JepaPreferenceInput = { id: string; category: string; weight: number; decision: string };
// Shared by public ranking and diagnostics, so explanations cannot silently use
// a different weighting rule from the actual recommendations.
export function explainJepaMetadata(checkpoint: JepaCheckpoint, query: string, document: string, input: JepaPreferenceInput[]) {
  if (!metadataTokens(query).length || !metadataTokens(document).length) return null;
  const base = metadataSimilarity(checkpoint, query, document);
  const approved = input.filter(p => p.decision === "approved" && Number.isInteger(p.weight) && p.weight >= 1 && p.weight <= 5);
  const total = approved.reduce((sum, p) => sum + p.weight, 0);
  const preferences = approved.map(p => ({ id: p.id, category: p.category, weight: p.weight, similarity: metadataSimilarity(checkpoint, p.category, document) }));
  const preferenceScore = total ? preferences.reduce((sum, p) => sum + p.similarity * p.weight, 0) / total : 0;
  const influence = total ? 0.2 * total / (approved.length * 5) : 0;
  return { base, influence, preferences, score: base * (1 - influence) + preferenceScore * influence };
}

export function isJepaCheckpoint(value: unknown): value is JepaCheckpoint {
  if (!value || typeof value !== "object") return false;
  const model = value as JepaCheckpoint;
  const finite = (number: unknown): number is number => typeof number === "number" && Number.isFinite(number) && Math.abs(number) < 1e8;
  const vector = (array: unknown, length: number) => Array.isArray(array) && array.length === length && array.every(finite);
  const encoder = (candidate: Encoder | undefined, inputs: number) => !!candidate && vector(candidate.weights, inputs * JEPA_CONFIG.latent) && vector(candidate.bias, JEPA_CONFIG.latent);
  return model.schema === JEPA_CONFIG.schema && typeof model.corpusKey === "string" && model.corpusKey.startsWith("metadata-v1-")
    && typeof model.trainedAt === "string" && Number.isFinite(Date.parse(model.trainedAt))
    && !!model.network && encoder(model.network.context, JEPA_CONFIG.features) && encoder(model.network.target, JEPA_CONFIG.features) && encoder(model.network.predictor, JEPA_CONFIG.latent)
    && vector(model.center, JEPA_CONFIG.latent) && Array.isArray(model.history) && model.history.length > 1 && model.history.length < 100
    && model.history.every(point => point && Number.isInteger(point.epoch) && point.epoch >= 0 && point.epoch <= JEPA_CONFIG.epochs && finite(point.training) && point.training >= 0 && finite(point.heldOut) && point.heldOut >= 0)
    && model.history[model.history.length - 1].epoch === JEPA_CONFIG.epochs
    && model.history[0].epoch === 0 && model.history.every((point, index) => index === 0 || point.epoch > model.history[index - 1].epoch)
    && !!model.metrics && [model.metrics.training, model.metrics.heldOut, model.metrics.meanBaseline, model.metrics.spread, model.metrics.durationMs].every(number => finite(number) && number >= 0)
    && Number.isInteger(model.metrics.trainRecords) && model.metrics.trainRecords >= 4
    && Number.isInteger(model.metrics.heldOutRecords) && model.metrics.heldOutRecords >= 2
    && model.metrics.trainRecords + model.metrics.heldOutRecords >= JEPA_CONFIG.minRecords
    && model.metrics.trainRecords + model.metrics.heldOutRecords <= JEPA_CONFIG.maxRecords
    && model.metrics.training === model.history[model.history.length - 1].training
    && model.metrics.heldOut === model.history[model.history.length - 1].heldOut;
}
