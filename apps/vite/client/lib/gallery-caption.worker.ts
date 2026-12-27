// Legacy worker entrypoint remains incapable of fetching a model or reading images.
const port = globalThis as unknown as { onmessage: (() => void) | null; postMessage: (message: unknown) => void };
port.onmessage = () => port.postMessage({ type: "error", message: "Dojo visual descriptions are unavailable. No image was interpreted." });
export {};
