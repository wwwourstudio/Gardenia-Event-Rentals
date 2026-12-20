import type { GalleryEntry } from "./gallery-store";

export const GARDENIA_GALLERY_URL = "https://www.gardeniaeventdecor.com/gallery";
export const SOURCE_GALLERY_COUNT = 100;
export type SourcePhoto = { url: string; alt: string };
// Exact rendered URLs captured from the owner-authorized source page.
export const verifiedGalleryPhotos: SourcePhoto[] = [
  { url: "https://static.wixstatic.com/media/ee1cab_726d32ff62614f4eaef5575431f99808f003.jpg/v1/fill/w_313,h_234,q_74,enc_avif,quality_auto/ee1cab_726d32ff62614f4eaef5575431f99808f003.jpg", alt: "" },
  { url: "https://static.wixstatic.com/media/ee1cab_fb66d55585664cd3855ad214c0b8eb4e~mv2.jpeg/v1/fill/w_312,h_234,q_74,enc_avif,quality_auto/ee1cab_fb66d55585664cd3855ad214c0b8eb4e~mv2.jpeg", alt: "" },
  { url: "https://static.wixstatic.com/media/ee1cab_51b6f482435642f68ad0dbe07f481979~mv2.jpg/v1/fill/w_312,h_234,q_74,enc_avif,quality_auto/ee1cab_51b6f482435642f68ad0dbe07f481979~mv2.jpg", alt: "" },
];
function safePhoto(raw: string): string | null {
  try {
    const url = new URL(raw);
    return url.protocol === "https:" && url.hostname === "static.wixstatic.com" && /^\/media\/[^/]+\.(jpe?g|png|webp)(\/|$)/i.test(url.pathname) ? url.href : null;
  } catch { return null; }
}
export function extractGardeniaPhotos(text: string): SourcePhoto[] {
  if (text.length > 25_000_000) throw new Error("Choose a gallery HTML file or image manifest smaller than 25 MB.");
  const result: SourcePhoto[] = [];
  const add = (url: string, alt = "") => { const safe = safePhoto(url); if (safe) result.push({ url: safe, alt: alt.slice(0, 500) }); };
  if (text.trimStart().startsWith("[")) {
    const rows: unknown = JSON.parse(text);
    if (!Array.isArray(rows)) throw new Error("The image manifest must be a JSON array.");
    for (const row of rows.slice(0, 1000)) {
      if (typeof row === "string") add(row);
      else if (row && typeof row === "object") { const value = row as Record<string, unknown>; if (typeof (value.url || value.src || value.image) === "string") add(String(value.url || value.src || value.image), typeof value.alt === "string" ? value.alt : ""); }
    }
  } else {
    // Parse inert HTML only. Never inject/execute source scripts or import logos,
    // Instagram thumbnails, tracking pixels, or other non-gallery images.
    const document = new DOMParser().parseFromString(text, "text/html");
    for (const img of document.querySelectorAll<HTMLImageElement>('[data-hook="gallery-item-image-img"], [data-hook="gallery-item-container"] img')) {
      const sources = [...(img.getAttribute("srcset") || "").matchAll(/(\S+)\s+(\d+)w/g)].sort((a, b) => Number(b[2]) - Number(a[2]));
      add(sources[0]?.[1] || img.getAttribute("data-src") || img.getAttribute("src") || "", img.getAttribute("alt") || "");
    }
  }
  const seen = new Set<string>();
  return result.filter(photo => { const id = new URL(photo.url).pathname.split("/v1/")[0]; if (seen.has(id)) return false; seen.add(id); return true; });
}
export async function fetchGardeniaPhotos(): Promise<SourcePhoto[]> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(GARDENIA_GALLERY_URL, { signal: controller.signal, credentials: "omit", referrerPolicy: "no-referrer" });
    if (!response.ok) throw new Error(`The source gallery returned ${response.status}.`);
    const photos = extractGardeniaPhotos(await response.text());
    if (!photos.length) throw new Error("The source gallery loads its photographs in the browser. Import its fully loaded saved HTML instead.");
    return photos;
  } catch (error) {
    if (error instanceof TypeError) throw new Error("The source site did not allow a browser import. Open the original gallery, click Load More, save the fully loaded page as HTML, then import that file below. No images were added.");
    if (error instanceof DOMException && error.name === "AbortError") throw new Error("The gallery import timed out. Retry or import a saved copy of the fully loaded page.");
    throw error;
  } finally { clearTimeout(timeout); }
}
export async function verifyGardeniaPhotos(photos: SourcePhoto[], onProgress: (completed: number, total: number) => void) {
  const good = new Set<string>();
  let cursor = 0; let completed = 0;
  const check = (photo: SourcePhoto) => new Promise<boolean>(resolve => {
    const image = new Image();
    const finish = (result: boolean) => { clearTimeout(timer); image.onload = null; image.onerror = null; resolve(result); };
    const timer = window.setTimeout(() => finish(false), 12000);
    image.onload = () => finish(image.naturalWidth > 0 && image.naturalHeight > 0);
    image.onerror = () => finish(false);
    image.referrerPolicy = "no-referrer";
    image.src = photo.url;
  });
  const worker = async () => {
    while (cursor < photos.length) {
      const photo = photos[cursor++];
      if (await check(photo)) good.add(photo.url);
      onProgress(++completed, photos.length);
    }
  };
  await Promise.all(Array.from({ length: Math.min(4, photos.length) }, () => worker()));
  return { usable: photos.filter(photo => good.has(photo.url)), failed: photos.filter(photo => !good.has(photo.url)) };
}
export function sourcePhotoEntries(photos: SourcePhoto[]): GalleryEntry[] {
  return photos.map((photo, index): GalleryEntry => {
    const originalName = photo.alt.replace(/\.(jpg|jpeg|png|webp)$/i, "").replace(/([a-z])([A-Z])/g, "$1 $2").replace(/[-_+]+/g, " ").trim();
    return { id: crypto.randomUUID(), image: photo.url, title: `Gardenia portfolio · ${index + 1}`, category: "Gardenia portfolio", alt: /\.(jpg|jpeg|png|webp)$/i.test(photo.alt) ? "" : photo.alt, note: "", layout: "gallery-placement-detail", published: true, automation: { batchId: "", originalName: originalName || `Source photograph ${index + 1}`, basis: "source", sourceUrl: GARDENIA_GALLERY_URL } };
  });
}
