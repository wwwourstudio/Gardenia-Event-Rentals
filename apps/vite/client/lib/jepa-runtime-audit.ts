import {
  JEPA_CONFIG, corpusFingerprint, explainJepaMetadata, isJepaCheckpoint,
  metadataSimilarity, metadataTokens, validateJepaInference, validateJepaTraining,
  type JepaCheckpoint, type JepaDocument, type JepaWorkerCommand, type JepaWorkerEvent,
} from "./browser-jepa-model";
import { testOperationsContract } from "./operations-endpoint";
import { testJepaRentalWiring } from "./compass-evaluation";

export type JepaAuditCheck = { id: string; label: string; passed: boolean; detail: string };
export type JepaAuditReport = {
  schema: "gardenia.jepa-audit.v1"; at: string; durationMs: number;
  scope: string; checks: JepaAuditCheck[]; completed: boolean; checkpointAt: string | null;
};
// Deliberately synthetic text fixtures. These are never saved as a model or mixed
// into the published gallery corpus. No image or customer data enters this test.
const fixtureCopy = [
  "ivory rose garden wedding foliage ceremony linen",
  "amber candle intimate dinner glass lantern evening",
  "modern sculptural acrylic plinth geometric white reception",
  "crystal gold ballroom candelabra romantic table wedding",
  "botanical green arch outdoor garden floral canopy",
  "colorful summer flower pedestal bright celebration backdrop",
  "simple white linen clear goblet elegant tabletop",
  "moody evening lantern candle gold intimate sweetheart",
  "fresh green courtyard foliage natural ceramic centerpiece",
  "minimal architectural glass wall sculptural modern display",
  "champagne romantic rose silk dinner crystal reception",
  "autumn amber floral warm candle outdoor terrace",
];
const fixtures: JepaDocument[] = fixtureCopy.map((text, index) => ({ id: `audit-${index}`, tokens: metadataTokens(text) }));

export function auditJepaRuntime(options: {
  signal: AbortSignal; checkpoint: JepaCheckpoint | null;
  onStep: (step: string) => void;
}): Promise<JepaAuditReport> {
  return new Promise((resolve, reject) => {
    const started = performance.now();
    const checks: JepaAuditCheck[] = [];
    let worker: Worker | null = null;
    let timer: number | undefined;
    let settled = false;
    let phase: "health" | "invalid" | "train" | "invalid-inference" | "fixture-inference" | "saved-inference" = "health";
    let pauseRequested = false; let pauseAcknowledged = false; let resumeAcknowledged = false;
    let fixtureCheckpoint: JepaCheckpoint | null = null;
    let lastEpoch = -1;
    const add = (id: string, label: string, passed: boolean, detail: string) => checks.push({ id, label, passed, detail });
    const clean = () => { window.clearTimeout(timer); worker?.terminate(); options.signal.removeEventListener("abort", cancel); };
    const finish = (completed: boolean) => {
      if (settled) return;
      settled = true; clean();
      resolve({ schema: "gardenia.jepa-audit.v1", at: new Date().toISOString(), durationMs: Math.round(performance.now() - started), scope: "Real browser worker; synthetic training, pause/resume, weight validation and inference. Optional saved-checkpoint inference. No remote service tested, model replaced, preference changed or record published.", checks, completed, checkpointAt: options.checkpoint?.trainedAt || null });
    };
    const fail = (message: string) => { add(`runtime-${phase}`, "Worker workflow completed", false, message); finish(false); };
    const cancel = () => { if (settled) return; settled = true; clean(); reject(new DOMException("JEPA audit cancelled. Your checkpoint and preferences are unchanged.", "AbortError")); };
    const arm = () => { window.clearTimeout(timer); timer = window.setTimeout(() => fail("No worker response for 30 seconds. Check browser worker policy or retry in an active tab. The test worker was terminated."), 30000); };
    const send = (command: JepaWorkerCommand) => { arm(); worker!.postMessage(command); };
    const inferSavedOrFinish = () => {
      if (!options.checkpoint) { finish(true); return; }
      phase = "saved-inference"; options.onStep("Checking inference with your saved weights…");
      send({ type: "infer", checkpoint: options.checkpoint, query: fixtureCopy[0], documents: [{ id: "saved-probe", text: fixtureCopy[1] }] });
    };
    if (options.signal.aborted) { cancel(); return; }
    options.signal.addEventListener("abort", cancel, { once: true });
    try {
      const key = corpusFingerprint(fixtures);
      validateJepaTraining({ corpusKey: key, documents: fixtures });
      let rejectsMismatch = false; let rejectsDuplicates = false;
      try { validateJepaTraining({ corpusKey: "metadata-v1-invalid", documents: fixtures }); } catch { rejectsMismatch = true; }
      try { validateJepaTraining({ corpusKey: key, documents: [...fixtures.slice(1), fixtures[1]] }); } catch { rejectsDuplicates = true; }
      add("corpus-guards", "Rejects mismatched and duplicate training records", rejectsMismatch && rejectsDuplicates, "Exercised the production training validator without modifying gallery records.");
      for (const test of testOperationsContract()) add(`adapter-${test.id}`, test.label, test.passed, "Local advisory adapter fixture only; not a remote reachability test.");
      options.onStep("Starting the actual JEPA worker…");
      worker = new Worker(new URL("./browser-jepa.worker.ts", import.meta.url), { type: "module" });
      worker.onerror = event => { event.preventDefault(); fail("The browser blocked or crashed the JEPA worker. Check its security policy and retry; no saved model was changed."); };
      worker.onmessageerror = () => fail("The JEPA worker response could not be decoded.");
      worker.onmessage = (event: MessageEvent<JepaWorkerEvent>) => {
        if (settled) return;
        arm();
        const result = event.data;
        try {
          if (phase === "health") {
            if (result.type !== "healthy" || result.schema !== 1 || result.runtime !== "gardenia-metadata-jepa") throw new Error("Unexpected worker health response.");
            add("worker-health", "Worker module loads and answers", true, "Received the expected runtime identity through postMessage, not a simulated API status.");
            phase = "invalid"; options.onStep("Testing invalid training-data recovery…");
            send({ type: "train", corpusKey: key, documents: fixtures.slice(0, 1) }); return;
          }
          if (phase === "invalid") {
            if (result.type !== "error") throw new Error("The worker accepted an undersized training corpus.");
            add("worker-invalid", "Worker rejects invalid data and remains reusable", true, result.message);
            phase = "train"; options.onStep("Training an isolated 12-record test model…");
            send({ type: "train", corpusKey: key, documents: fixtures }); return;
          }
          if (result.type === "error" && phase !== "invalid-inference") throw new Error(result.message);
          if (phase === "train") {
            if (result.type === "progress") {
              if (!Number.isFinite(result.point.training) || !Number.isFinite(result.point.heldOut) || result.point.epoch <= lastEpoch) throw new Error("Training progress is non-finite or out of order.");
              lastEpoch = result.point.epoch;
              options.onStep(`Training test model · epoch ${lastEpoch} / ${JEPA_CONFIG.epochs}`);
              if (!pauseRequested && lastEpoch < JEPA_CONFIG.epochs) { pauseRequested = true; send({ type: "pause" }); }
              return;
            }
            if (result.type === "paused") { pauseAcknowledged = true; options.onStep("Pause acknowledged; checking resume…"); send({ type: "resume" }); return; }
            if (result.type === "resumed") { resumeAcknowledged = true; return; }
            if (result.type !== "complete" || !isJepaCheckpoint(result.checkpoint) || result.checkpoint.corpusKey !== key) throw new Error("Training did not return valid weights for the test corpus.");
            fixtureCheckpoint = result.checkpoint;
            add("pause-resume", "Pause and resume acknowledged by the worker", pauseAcknowledged && resumeAcknowledged, "Paused between batches, then continued the same in-memory run.");
            add("training", "Training completes with finite, ordered measured progress", lastEpoch === JEPA_CONFIG.epochs, `${result.checkpoint.metrics.trainRecords} training records and ${result.checkpoint.metrics.heldOutRecords} held-out records; no recommendation-quality claim.`);
            add("checkpoint-roundtrip", "Checkpoint survives JSON serialization", isJepaCheckpoint(JSON.parse(JSON.stringify(result.checkpoint))), "Production checkpoint parser accepted the serialized real worker output.");
            const invalid = { ...result.checkpoint, center: [NaN] };
            add("checkpoint-guard", "Corrupt checkpoint is rejected", !isJepaCheckpoint(invalid), "Non-finite or wrong-dimension weights cannot be used for inference.");
            const preference = { id: "test", category: "garden", weight: 5, decision: "pending" };
            const pending = explainJepaMetadata(result.checkpoint, fixtureCopy[0], fixtureCopy[1], [preference]);
            const approved = explainJepaMetadata(result.checkpoint, fixtureCopy[0], fixtureCopy[1], [{ ...preference, decision: "approved" }]);
            const hidden = explainJepaMetadata(result.checkpoint, fixtureCopy[0], fixtureCopy[1], [{ ...preference, decision: "hidden" }]);
            const rejected = explainJepaMetadata(result.checkpoint, fixtureCopy[0], fixtureCopy[1], [{ ...preference, decision: "rejected" }]);
            add("preference-consent", "Only approved preferences contribute to learned weighting", pending?.influence === 0 && hidden?.influence === 0 && rejected?.influence === 0 && approved?.influence === 0.2, "Executed the same explanation/scoring function used by Inspiration and photo curation.");
            add("empty-query", "Empty metadata does not produce a learned explanation", explainJepaMetadata(result.checkpoint, "", fixtureCopy[0], []) === null, "Empty queries fall back to ordinary styling rules.");
            const trained = result.checkpoint;
            for (const check of testJepaRentalWiring(text => explainJepaMetadata(trained, fixtureCopy[1], text, [])?.score ?? null)) add(check.id, check.label, check.passed, check.detail);
            let emptyRejected = false; let duplicateRejected = false; let oversizedRejected = false;
            try { validateJepaInference(trained, "and the", [{ id: "empty-query", text: fixtureCopy[0] }]); } catch { emptyRejected = true; }
            try { validateJepaInference(trained, fixtureCopy[0], [{ id: "same", text: fixtureCopy[0] }, { id: "same", text: fixtureCopy[1] }]); } catch { duplicateRejected = true; }
            try { validateJepaInference(trained, "garden ".repeat(5000), [{ id: "large-query", text: fixtureCopy[0] }]); } catch { oversizedRejected = true; }
            add("inference-input-guards", "Empty queries, duplicate IDs and oversized input are rejected", emptyRejected && duplicateRejected && oversizedRejected, "Exercised the shared validator used by both the worker and inference transport. No model or source records changed.");
            phase = "invalid-inference"; options.onStep("Checking invalid inference recovery in the worker…");
            send({ type: "infer", checkpoint: trained, query: fixtureCopy[0], documents: [{ id: "duplicate", text: fixtureCopy[0] }, { id: "duplicate", text: fixtureCopy[1] }] }); return;
          }
          if (phase === "invalid-inference") {
            if (result.type !== "error" || !fixtureCheckpoint) throw new Error("The worker did not reject duplicate inference records.");
            add("worker-invalid-inference", "Worker rejects duplicate inference IDs and remains reusable", true, result.message);
            phase = "fixture-inference"; options.onStep("Checking trained-weight inference through the worker…");
            send({ type: "infer", checkpoint: fixtureCheckpoint, query: fixtureCopy[0], documents: fixtureCopy.slice(0, 3).map((text, index) => ({ id: `probe-${index}`, text })) }); return;
          }
          if (phase === "fixture-inference") {
            if (result.type !== "inference" || !fixtureCheckpoint) throw new Error("No inference response was returned.");
            const current = fixtureCheckpoint;
            const valid = result.scores.length === 3 && result.scores.every((score, index) => score.id === `probe-${index}` && Number.isFinite(score.score) && Math.abs(score.score - metadataSimilarity(current, fixtureCopy[0], fixtureCopy[index])) < 1e-10);
            add("worker-inference", "Worker and public scoring produce identical similarities", valid, "Compared actual target-encoder output for three records against the production scorer.");
            add("self-similarity", "Identical metadata has unit cosine similarity", Math.abs(result.scores[0]?.score - 1) < 1e-8, "Sanity check on the trained target encoder, not a relevance benchmark.");
            inferSavedOrFinish(); return;
          }
          if (phase === "saved-inference") {
            if (result.type !== "inference" || !options.checkpoint) throw new Error("Saved-checkpoint inference returned an unexpected response.");
            const expected = metadataSimilarity(options.checkpoint, fixtureCopy[0], fixtureCopy[1]);
            add("saved-inference", "Your saved weights execute in the worker", result.scores.length === 1 && result.scores[0].id === "saved-probe" && Math.abs(result.scores[0].score - expected) < 1e-10, "Uses a synthetic query, not customer data. This does not certify current gallery fit or model quality.");
            finish(true);
          }
        } catch (failure) { fail(failure instanceof Error ? failure.message : "The runtime audit failed."); }
      };
      send({ type: "health" });
    } catch (failure) { fail(failure instanceof Error ? failure.message : "Could not start the JEPA runtime audit."); }
  });
}
