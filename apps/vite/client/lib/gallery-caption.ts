let worker: Worker | undefined;
let unavailable = false;
let queue: Promise<unknown> = Promise.resolve();

export function resetGalleryCaptioner() { unavailable = false; }

export function describeGalleryImage(image: string, onProgress?: (message: string) => void): Promise<string> {
  const task = queue.catch(() => undefined).then(() => new Promise<string>((resolve, reject) => {
    if (unavailable) { reject(new Error("Visual descriptions are unavailable in this session. Retry automatic details to reconnect.")); return; }
    try {
      worker ||= new Worker(new URL("./gallery-caption.worker.ts", import.meta.url), { type: "module" });
      const current = worker;
      const clear = () => { clearTimeout(timeout); current.onmessage = null; current.onerror = null; };
      const fail = (message: string) => {
        clear(); current.terminate(); worker = undefined; unavailable = true;
        reject(new Error(message));
      };
      const timeout = setTimeout(() => fail("Image description timed out. Your photograph is retained; retry when the model can finish downloading."), 600_000);
      current.onmessage = event => {
        const data = event.data as { type: string; caption?: string; message?: string };
        if (data.type === "progress") onProgress?.(data.message || "Preparing image descriptions…");
        else if (data.type === "result" && data.caption) { clear(); resolve(data.caption); }
        else if (data.type === "error") fail(data.message || "Visual descriptions could not be prepared.");
      };
      current.onerror = () => fail("The image-description model could not run. Check your connection or try another browser.");
      current.postMessage({ image });
    } catch {
      unavailable = true;
      reject(new Error("This browser could not start visual descriptions. Your image is retained for retry."));
    }
  }));
  queue = task;
  return task;
}
