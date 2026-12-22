import type { GalleryAlbum, GalleryEntry } from "./gallery-store";

export function readablePhotoName(value: string): string {
  if (/^(?:untitled|unnamed|image|photo(?:graph)?|img|dsc|pxl)(?:\s|\d|$)/i.test(value.trim())) return "";
  const name = value.replace(/\.[^.]+$/, "").replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/[a-f\d]{14,}/gi, " ").replace(/~mv\d+/gi, " ")
    .replace(/(?:^|\s)(?:img|dsc|dscn|pxl|image|photo|screenshot|whatsapp|ee1cab)\b/gi, " ")
    .replace(/[_~\d-]+/g, " ").replace(/\s+/g, " ").trim();
  return name.length >= 4 && /[a-z]{4}/i.test(name) ? name : "";
}

const sentence = (value: string) => {
  const clean = value.replace(/\s+([,.])/g, "$1").replace(/\s+/g, " ").trim().replace(/[.!?]+$/, "");
  return clean ? `${clean[0].toUpperCase()}${clean.slice(1)}.` : "";
};
const titleCase = (value: string) => value.replace(/\b\w/g, letter => letter.toUpperCase());
export function photoNeedsDetails(photo: GalleryEntry) {
  return !readablePhotoName(photo.title) || !photo.alt.trim() || !photo.note.trim() || photo.automation?.detailsState === "context" || !!photo.automation?.detailsIssue;
}
export function suggestPhotoCategory(text: string): string {
  if (/\b(propos\w*|engag\w*)\b/i.test(text)) return "Proposals";
  if (/\b(bouquet|centerpieces?|centrepieces?|candelabra|tablescape|orchid|vase|roses?|flowers?|floral|foliage|cake|candles?)\b/i.test(text) && !/\b(bride|groom|couple|ceremony|aisle)\b/i.test(text)) return "Florals & details";
  if (/\b(wedding|bridal|bride|groom|ceremony|aisle|couple|church|chapel|arch)\b/i.test(text)) return "Weddings";
  if (/\b(reception|ballroom|birthday|party|celebration|dinner|tables?|chairs?|banquet|room|hall|stage)\b/i.test(text)) return "Celebrations";
  return "Portfolio details";
}

function photoTitle(description: string) {
  const compact = description.replace(/^(?:an? |the )/i, "").replace(/\b(?:is|are) (?:sitting|standing|seen|shown)\b/gi, "").replace(/\s+/g, " ").replace(/[.!?]+$/, "");
  const words = compact.split(" ").slice(0, 12).join(" ");
  return titleCase(words).slice(0, 90).trim();
}

export async function preparePhotoDetails(photo: GalleryEntry, options: { album?: GalleryAlbum; onProgress?: (message: string) => void } = {}): Promise<GalleryEntry> {
  const originalName = photo.automation?.originalName || photo.title;
  const name = readablePhotoName(originalName);
  const retryContext = photo.automation?.detailsState === "context" || !!photo.automation?.detailsIssue;
  const prior = photo.automation?.generatedCopy;
  const replaceAlt = !photo.alt.trim() || (retryContext && (!prior || photo.alt === prior.alt));
  const freshUpload = photo.automation?.basis === "review" && !photo.automation.batchId && !photo.alt.trim() && !photo.note.trim();
  const replaceTitle = freshUpload || !readablePhotoName(photo.title) || (retryContext && (!prior || photo.title === prior.title));
  const replaceNote = !photo.note.trim() || (retryContext && (!prior || photo.note === prior.note));
  let description = replaceAlt ? "" : photo.alt.trim();
  let method: "vision" | "filename" | "metadata" | "context" = photo.automation?.detailsState === "vision" ? "vision" : "metadata";
  let issue = "";
  if (!description) {
    try {
      const { describeGalleryImage } = await import("./gallery-caption");
      description = sentence(await describeGalleryImage(photo.image, options.onProgress));
      method = "vision";
    }
    catch (error) {
      issue = error instanceof Error ? error.message : "Visual descriptions are unavailable.";
      // A context fallback is explicitly marked, never passed off as pixel recognition.
      description = name ? sentence(name) : `Photograph from ${options.album?.title || "the Gardenia portfolio"}.`;
      method = name ? "filename" : "context";
    }
  }
  const title = !replaceTitle ? photo.title : method === "context" ? `${options.album?.category && options.album.category !== "To review" ? options.album.category : "Portfolio"} — Photograph` : photoTitle(description);
  const keepCategory = !freshUpload && photo.category.trim() && !["To review", "Portfolio details", "Gardenia portfolio"].includes(photo.category) && photo.automation?.basis !== "review";
  const category = keepCategory ? photo.category : options.album && options.album.category !== "To review" ? options.album.category : suggestPhotoCategory(description);
  const tags = [...new Set(description.toLowerCase().match(/\b(?:wedding|bridal|bride|groom|ceremony|bouquet|floral|flowers|roses|orchids|candles|table|reception|ballroom|cake|outdoor|garden|white|pink|red|gold|green|purple|rustic)\b/g) || [])];
  const note = !replaceNote ? photo.note : method === "context" ? `A photograph in ${options.album?.title || "the Gardenia portfolio"}. A visual description is still awaiting review.` : `${sentence(description)} A reference for your celebration’s design direction.`;
  return {
    ...photo, title: title.slice(0, 100), category,
    alt: description.slice(0, 300),
    note,
    automation: { ...photo.automation, originalName, batchId: photo.automation?.batchId || "", basis: method === "vision" ? "vision" : method === "filename" ? "filename" : method === "metadata" ? "metadata" : "review", detailsState: method, detailsIssue: issue, tags, generatedAt: new Date().toISOString(), generatedCopy: { title: replaceTitle ? title.slice(0, 100) : undefined, alt: replaceAlt ? description.slice(0, 300) : undefined, note: replaceNote ? note : undefined } },
  };
}

export function uniquePhotoTitle(title: string, used: Set<string>) {
  let next = title; let count = 2;
  while (used.has(next.toLowerCase())) { next = `${title.slice(0, 92)} · ${String(count++).padStart(2, "0")}`; }
  used.add(next.toLowerCase());
  return next;
}
