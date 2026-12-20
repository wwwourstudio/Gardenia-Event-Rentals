import { metadataSimilarity, validateJepaInference, type JepaCheckpoint, type JepaDocument, type JepaWorkerEvent } from "./browser-jepa-model";

export type JepaRuntimeCheck = { at: string; durationMs: number; checkedCheckpoint: boolean };

// Check the real module transport and, when available, the current saved weights.
// This is not a fabricated HTTP health endpoint or a recommendation-quality test.
export function checkJepaRuntime(checkpoint: JepaCheckpoint | null, documents: JepaDocument[], signal: AbortSignal): Promise<JepaRuntimeCheck> {
  return new Promise((resolve, reject) => {
    const started = performance.now();
    let worker: Worker | null = null;
    let timer: number | undefined;
    let settled = false;
    let phase: "health" | "infer" = "health";
    const sample = documents.slice(0, 2).map(doc => ({ id: doc.id, text: doc.tokens.join(" ") }));
    const query = documents[0]?.tokens.slice(0, 8).join(" ") || "garden flowers candlelit reception";
    const clean = () => { window.clearTimeout(timer); worker?.terminate(); signal.removeEventListener("abort", cancel); };
    const fail = (failure: Error) => { if (settled) return; settled = true; clean(); reject(failure); };
    const cancel = () => fail(new DOMException("Local connection check cancelled. No records were changed.", "AbortError"));
    const finish = (checkedCheckpoint: boolean) => {
      if (settled) return;
      settled = true; clean(); resolve({ at: new Date().toISOString(), durationMs: Math.round(performance.now() - started), checkedCheckpoint });
    };
    if (signal.aborted) { cancel(); return; }
    signal.addEventListener("abort", cancel, { once: true });
    try {
      worker = new Worker(new URL("./browser-jepa.worker.ts", import.meta.url), { type: "module" });
      timer = window.setTimeout(() => fail(new Error("The browser JEPA connection did not respond within 15 seconds. Retry in an active tab; styling suggestions and saved records are unchanged.")), 15000);
      worker.onerror = event => { event.preventDefault(); fail(new Error("The browser blocked the JEPA worker. Allow this site's worker scripts or try a current browser; styling suggestions still work.")); };
      worker.onmessageerror = () => fail(new Error("The local JEPA response could not be read. Retry the connection check."));
      worker.onmessage = (event: MessageEvent<JepaWorkerEvent>) => {
        if (settled) return;
        try {
          const result = event.data;
          if (!result || result.type === "error") throw new Error(result?.type === "error" ? result.message : "The worker returned an empty response.");
          if (phase === "health") {
            if (result.type !== "healthy" || result.schema !== 1 || result.runtime !== "gardenia-metadata-jepa") throw new Error("The worker returned an unexpected runtime identity. Reload before retrying.");
            if (!checkpoint || !sample.length) { finish(false); return; }
            phase = "infer";
            worker!.postMessage({ type: "infer", checkpoint, query, documents: sample });
            return;
          }
          if (result.type !== "inference" || !checkpoint || !Array.isArray(result.scores) || result.scores.length !== sample.length
            || result.scores.some((item, index) => !item || item.id !== sample[index].id || !Number.isFinite(item.score) || Math.abs(item.score - metadataSimilarity(checkpoint, query, sample[index].text)) > 1e-10)) {
            throw new Error("Saved-weight inference did not match the recommendation scorer. Learned ordering is off; retry the local connection check.");
          }
          finish(true);
        } catch (failure) { fail(failure instanceof Error ? failure : new Error("Local connection check failed.")); }
      };
      worker.postMessage({ type: "health" });
    } catch (failure) { fail(failure instanceof Error ? failure : new Error("Could not start the browser JEPA worker.")); }
  });
}

// Browser-native transport for learned metadata inference. This is deliberately
// separate from the optional operations/advisory HTTP adapter.
export function inferJepaCheckpoint(
  checkpoint: JepaCheckpoint, query: string, documents: { id: string; text: string }[], signal: AbortSignal,
): Promise<{ id: string; score: number }[]> {
  return new Promise((resolve, reject) => {
    try { validateJepaInference(checkpoint, query, documents); }
    catch (failure) { reject(failure); return; }
    let worker: Worker | null = null;
    let timeout: number | undefined;
    let settled = false;
    const clean = () => { window.clearTimeout(timeout); worker?.terminate(); signal.removeEventListener("abort", cancel); };
    const fail = (error: Error) => { if (settled) return; settled = true; clean(); reject(error); };
    const cancel = () => fail(new DOMException("Inference cancelled. No data was changed.", "AbortError"));
    if (signal.aborted) { cancel(); return; }
    signal.addEventListener("abort", cancel, { once: true });
    try {
      worker = new Worker(new URL("./browser-jepa.worker.ts", import.meta.url), { type: "module" });
      timeout = window.setTimeout(() => fail(new Error("The inference worker did not respond within 15 seconds. Retry in an active tab; your saved weights are unchanged.")), 15000);
      worker.onerror = event => { event.preventDefault(); fail(new Error("The browser blocked or crashed the inference worker. Check worker permissions and retry.")); };
      worker.onmessageerror = () => fail(new Error("The inference response could not be read."));
      worker.onmessage = (event: MessageEvent<JepaWorkerEvent>) => {
        if (settled) return;
        const result = event.data;
        if (!result || typeof result.type !== "string") { fail(new Error("The inference worker returned an unreadable message. Your weights are unchanged.")); return; }
        if (result.type === "error") { fail(new Error(result.message)); return; }
        if (result.type !== "inference") { fail(new Error("Unexpected response from the JEPA inference worker.")); return; }
        if (!Array.isArray(result.scores) || result.scores.length !== documents.length || result.scores.some((item, index) => !item || item.id !== documents[index].id || !Number.isFinite(item.score) || item.score < -1 || item.score > 1)) {
          fail(new Error("The inference response does not match the submitted metadata records.")); return;
        }
        settled = true; clean(); resolve(result.scores);
      };
      worker.postMessage({ type: "infer", checkpoint, query, documents });
    } catch (error) { fail(error instanceof Error ? error : new Error("Could not start browser inference.")); }
  });
}
