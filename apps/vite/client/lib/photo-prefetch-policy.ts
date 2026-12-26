// One opt-in, user-intent-only HTTP cache warming request. No GPU upload,
// decoded texture cache, analytics or personalization data is stored.
import { publicPhotoSizeHints } from "./public-photo-size-hints";
export const MAX_WARM_BYTES = 384 * 1024;
export const MAX_WARM_ATTEMPTS = 2;

export type WarmEnvironment = {
  origin: string;
  baseUrl: string;
  visible: boolean;
  online: boolean;
  saveData?: boolean;
  effectiveType?: string;
  deviceMemory?: number;
};
export type WarmCandidate = { src: string; approvedPublic: boolean };
export type AdmittedWarmPhoto = { url: string; sizeHint: number };
const admittedPhotos = new WeakSet<AdmittedWarmPhoto>();
// Only a previously measured optimized static JPEG, in the app's own public
// asset directory, may qualify. A path alone never proves publication.
export function admitWarmPhoto(candidate: WarmCandidate, env: WarmEnvironment): AdmittedWarmPhoto | null {
  if (!candidate.approvedPublic || !env.visible || !env.online || env.saveData ||
      ["slow-2g", "2g", "3g"].includes(env.effectiveType ?? "") ||
      (typeof env.deviceMemory === "number" && env.deviceMemory <= 2)) return null;
  try {
    const origin = new URL(env.origin);
    const base = new URL(env.baseUrl, origin);
    const source = new URL(candidate.src, base);
    if (!["http:", "https:"].includes(source.protocol) || source.origin !== origin.origin ||
        base.origin !== origin.origin || source.username || source.password || source.search || source.hash) return null;
    const directory = new URL("mercury-attachments/", base).pathname;
    if (!source.pathname.startsWith(directory)) return null;
    const name = source.pathname.slice(directory.length);
    if (!/^[A-Za-z0-9][A-Za-z0-9._-]*\.jpe?g$/i.test(name) ||
        !Object.prototype.hasOwnProperty.call(publicPhotoSizeHints, name)) return null;
    const sizeHint = publicPhotoSizeHints[name];
    if (!Number.isSafeInteger(sizeHint) || sizeHint <= 0 || sizeHint > MAX_WARM_BYTES) return null;
    const result = Object.freeze({ url: source.href, sizeHint });
    admittedPhotos.add(result);
    return result;
  } catch { return null; }
}

export async function warmAdmittedPhoto(photo: AdmittedWarmPhoto, signal: AbortSignal, requester: typeof fetch = fetch): Promise<boolean> {
  if (!admittedPhotos.has(photo) || signal.aborted || !Number.isSafeInteger(photo.sizeHint) || photo.sizeHint <= 0 || photo.sizeHint > MAX_WARM_BYTES) return false;
  // No cookies, referer, redirects, third-party requests, or decoded bitmap.
  // The native <img> remains authoritative; cache reuse is browser-dependent.
  try {
    const response = await requester(photo.url, { signal, mode: "same-origin", credentials: "omit", redirect: "error", referrerPolicy: "no-referrer", cache: "default" });
    const raw = response.headers.get("content-length");
    const length = raw === null ? null : Number(raw);
    if (!response.ok || response.redirected || response.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "image/jpeg" ||
        (length !== null && (!Number.isSafeInteger(length) || length <= 0 || length > MAX_WARM_BYTES || length !== photo.sizeHint)) || !response.body) {
      await response.body?.cancel();
      return false;
    }
    const reader = response.body.getReader();
    let bytes = 0;
    try {
      for (;;) {
        if (signal.aborted) { await reader.cancel(); return false; }
        const result = await reader.read();
        if (result.done) return bytes === photo.sizeHint;
        bytes += result.value.byteLength;
        // Abort surplus even if unknown/chunked length; no buffering of chunks.
        // Network bytes already in flight are outside a JavaScript read limit.
        if (bytes > photo.sizeHint || bytes > MAX_WARM_BYTES) { await reader.cancel(); return false; }
      }
    } finally { reader.releaseLock(); }
  } catch { return false; }
}
