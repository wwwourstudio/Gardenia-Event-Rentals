import type { GalleryAlbum, GalleryEntry, GalleryLibrary } from "./gallery-store";
import { slugify, type JournalPost } from "./journal-types";
import { uniquePhotoTitle } from "./gallery-photo-metadata";
import { photographKey } from "./photograph-key";

export type GalleryAutomationJob = {
  id: string; createdAt: string; entryIds: string[]; albumIds: string[];
  state: "pending" | "complete"; postIds: string[]; source: "upload" | "gardenia";
};
export type GalleryAutomationMeta = {
  originalName: string; basis: "filename" | "metadata" | "owner" | "review" | "source" | "vision";
  batchId: string; sourceUrl?: string;
  detailsState?: "vision" | "filename" | "metadata" | "context";
  detailsIssue?: string; tags?: string[]; generatedAt?: string;
  generatedCopy?: { title?: string; alt?: string; note?: string };
};
type Similarity = (query: string, target: string) => number | null;
const rules = [
  { category: "Weddings", words: /\b(wedding|bridal|bride|groom|ceremony|newlyweds|nuptial)\b/i },
  { category: "Florals & details", words: /\b(bouquet|floral|flowers|centerpiece|centrepiece|tablescape|candelabra|foliage)\b/i },
  { category: "Celebrations", words: /\b(birthday|anniversary|celebration|reception|ballroom|party|stage)\b/i },
  { category: "Proposals", words: /\b(proposal|engagement)\b/i },
];
export function imageIdentity(src: string) {
  return photographKey(src);
}

// Captioning and JEPA are separate: JEPA only scores metadata. Visual suggestions
// are prepared by the dedicated browser captioner and remain editable drafts.
export function organizeGalleryUpload(library: GalleryLibrary, photos: GalleryEntry[], options: { destinationId?: string; source?: "upload" | "gardenia"; score?: Similarity } = {}) {
  if (options.destinationId && !library.albums.some(album => album.id === options.destinationId)) throw new Error("The destination gallery was removed while preparing this upload. Your prepared photos are retained; choose an existing gallery before retrying.");
  const albums = [...library.albums];
  const identities = new Set(library.entries.map(photo => imageIdentity(photo.image)));
  const id = crypto.randomUUID();
  const added: GalleryEntry[] = [];
  const titles = new Set(library.entries.map(photo => photo.title.toLowerCase()));
  for (const photo of photos) {
    const identity = imageIdentity(photo.image);
    if (identities.has(identity)) continue;
    identities.add(identity);
    const originalName = photo.automation?.originalName || photo.title;
    const metadata = `${originalName} ${photo.alt} ${photo.note}`.trim();
    let album = albums.find(value => value.id === options.destinationId);
    let basis: GalleryAutomationMeta["basis"] = photo.automation?.basis === "vision" ? "vision" : album ? "owner" : "review";
    let category = "To review";
    if (options.source === "gardenia") {
      category = "Gardenia portfolio"; basis = "source";
      const matches = rules.filter(rule => rule.words.test(metadata));
      if (matches.length === 1) { category = matches[0].category; basis = "filename"; }
    }
    else if (!album && photo.automation?.detailsState && photo.automation.detailsState !== "context") {
      category = photo.category;
      basis = photo.automation.basis;
    }
    else if (!album) {
      const matches = rules.filter(rule => rule.words.test(metadata));
      if (matches.length === 1) { category = matches[0].category; basis = "filename"; }
      else if (matches.length > 1) {
        // Use the more specific owner-supplied filename only if unambiguous.
        category = "To review";
      } else if (options.score && metadata.split(/\s+/).length >= 4) {
        const ranked = albums.filter(value => value.category !== "To review").map(value => ({ album: value, score: options.score!(metadata, `${value.category} ${value.title} ${value.description}`) ?? -1 })).sort((a, b) => b.score - a.score);
        if (ranked[0]?.score >= 0.8 && ranked[0].score - (ranked[1]?.score ?? -1) >= 0.2) { album = ranked[0].album; basis = "metadata"; }
      }
    }
    if (!album) album = albums.find(value => value.category === category);
    if (!album) {
      album = { id: crypto.randomUUID(), title: category === "To review" ? "Unsorted photographs" : category === "Gardenia portfolio" ? "From the Gardenia gallery" : category, category, description: category === "To review" ? "Photographs awaiting a collection and image description." : category === "Gardenia portfolio" ? "Photography from Gardenia’s original online gallery." : `A collection of ${category.toLowerCase()} from the Gardenia portfolio.`, coverId: photo.id, published: options.source === "gardenia" };
      albums.push(album);
    }
    if (!album.description.trim() || (!album.coverId && (!album.published || photo.published))) {
      album = { ...album, description: album.description.trim() || `A collection of ${album.category.toLowerCase()} from the Gardenia portfolio.`, coverId: album.coverId || ((!album.published || photo.published) ? photo.id : "") };
      albums[albums.findIndex(value => value.id === album!.id)] = album;
    }
    const title = uniquePhotoTitle(photo.title, titles);
    const generatedCopy = photo.automation?.generatedCopy;
    added.push({ ...photo, title, category: album.category, galleryId: album.id, published: options.source === "gardenia" ? true : photo.published && !!photo.alt.trim() && basis !== "review", automation: { ...photo.automation, originalName, basis, batchId: id, generatedCopy: generatedCopy ? { ...generatedCopy, title: generatedCopy.title === photo.title ? title : generatedCopy.title } : undefined } });
  }
  const job: GalleryAutomationJob = { id, createdAt: new Date().toISOString(), entryIds: added.map(photo => photo.id), albumIds: [...new Set(added.map(photo => photo.galleryId!))], state: "pending", postIds: [], source: options.source || "upload" };
  return {
    library: { ...library, albums, entries: [...library.entries, ...added], automationJobs: added.length ? [...(library.automationJobs || []), job] : library.automationJobs },
    added, duplicates: photos.length - added.length, job,
  };
}

const paragraph = (text: string) => ({ type: "paragraph", content: [{ type: "text", text }] });
export function writeGalleryStories(job: GalleryAutomationJob, albums: GalleryAlbum[], entries: GalleryEntry[]): JournalPost[] {
  return job.albumIds.flatMap(galleryId => {
    const album = albums.find(value => value.id === galleryId);
    const photos = entries.filter(photo => photo.galleryId === galleryId && job.entryIds.includes(photo.id));
    if (!album || !photos.length) return [];
    const cover = photos.find(photo => photo.id === album.coverId) || photos[0];
    const title = `Inside the collection: ${album.title}`;
    const excerpt = album.category === "To review" ? "A new selection of Gardenia photographs, ready for an editorial eye." : `Explore ${album.title.toLowerCase()} through a new selection from the Gardenia portfolio.`;
    const captions = photos.filter(photo => photo.note.trim()).slice(0, 6);
    const id = `gallery-auto-${job.id}-${galleryId}`;
    return [{
      id, title, slug: `${slugify(title)}-${job.id.slice(0, 8)}`, excerpt,
      content: { type: "doc", content: [
        paragraph(excerpt),
        ...(album.description.trim() ? [paragraph(album.description)] : []),
        { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "A closer look at the details" }] },
        ...(captions.length ? captions.map(photo => paragraph(photo.note)) : [paragraph("Begin with the photographs: notice the details you are drawn to and save the ideas you would like to discuss with the studio. This selection is a starting point for your own celebration, not a list of rental items.")]),
        { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "Make the inspiration your own" }] },
        paragraph("Choose a few references rather than trying to recreate every detail. Consider your setting, the atmosphere you want to create, and the moments that matter to you. Share your favorites with Gardenia through Your Compass to begin a conversation about flowers, styling, and considered rentals."),
        paragraph("Portfolio photographs are inspiration. The studio will confirm rental availability, design suitability, and pricing separately for your event."),
      ] },
      cover: cover.image, coverAlt: cover.alt, category: album.category === "Florals & details" ? "Flowers & foliage" : "Design notes",
      tags: [`source-gallery:${galleryId}`, `automation-batch:${job.id}`, "prepared-draft", "review-required"],
      author: "Gardenia Studio", seoTitle: title, seoDescription: excerpt, status: "draft", createdAt: job.createdAt, updatedAt: job.createdAt,
      publishedAt: "", scheduledAt: "", published: null, revisions: [],
    } satisfies JournalPost];
  });
}
