import { env, pipeline } from "@huggingface/transformers";

// A separate captioning model, not JEPA. Keep model work off the UI thread.
env.allowLocalModels = false;
if (env.backends.onnx.wasm) env.backends.onnx.wasm.numThreads = 1;

type Captioner = (image: string, options: { max_new_tokens: number }) => Promise<unknown>;
const port = globalThis as unknown as {
  onmessage: ((event: MessageEvent<{ image: string }>) => void) | null;
  postMessage: (message: unknown) => void;
};
let model: Promise<Captioner> | undefined;

port.onmessage = async event => {
  try {
    if (!model) {
      port.postMessage({ type: "progress", message: "Downloading the image-description model for first use. This can take several minutes…" });
      model = pipeline("image-to-text", "Xenova/vit-gpt2-image-captioning", {
        dtype: "q8",
        device: "wasm",
        progress_callback: (progress: { status: string; file?: string; progress?: number }) => {
          if (progress.status === "progress" && typeof progress.progress === "number") {
            port.postMessage({ type: "progress", message: `Loading image-description model · ${progress.file?.split("/").pop() || "model"} · ${Math.round(progress.progress)}%` });
          }
        },
      }).then(value => value as unknown as Captioner);
    }
    const captioner = await model;
    port.postMessage({ type: "progress", message: "Reading the photograph and writing its details…" });
    const result = await captioner(event.data.image, { max_new_tokens: 48 });
    const first = Array.isArray(result) ? result[0] : result;
    const caption = first && typeof first === "object" && "generated_text" in first ? String(first.generated_text).trim() : "";
    if (caption.split(/\s+/).length < 4) throw new Error("The model could not describe this photograph.");
    port.postMessage({ type: "result", caption });
  } catch (error) {
    model = undefined;
    port.postMessage({ type: "error", message: error instanceof Error ? error.message : "Image description is unavailable." });
  }
};
