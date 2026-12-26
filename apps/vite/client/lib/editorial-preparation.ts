import type { JSONContent } from "@tiptap/core";
import type { GalleryAlbum, GalleryEntry } from "./gallery-store";

export type EditorialAlbum = Pick<GalleryAlbum, "id" | "title" | "description" | "category" | "coverId" | "published">;
export type EditorialPhoto = Pick<GalleryEntry, "id" | "title" | "note" | "alt" | "image" | "galleryId" | "published">;
export type PreparationInput = { albums: EditorialAlbum[]; entries: EditorialPhoto[] };
export type PreparedStory = { galleryId: string; title: string; excerpt: string; cover: string; coverAlt: string; content: JSONContent; issues: string[]; photos: number; sources: { id: string; title: string; note: string; alt: string; image: string }[] };
const paragraph = (text: string): JSONContent => ({ type: "paragraph", content: [{ type: "text", text }] });
const heading = (text: string): JSONContent => ({ type: "heading", attrs: { level: 2 }, content: [{ type: "text", text }] });

// Metadata-only helpers: no model, private records, network request, or training.
export function prepareEditorial(input: PreparationInput): PreparedStory[] {
  if (input.albums.length + input.entries.length > 10000) throw new Error("This preparation run exceeds 10,000 public records. Narrow the source library before retrying.");
  return input.albums.filter(album => album.published).map(album => {
    const entries = input.entries.filter(photo => photo.published && photo.galleryId === album.id);
    const cover = entries.find(photo => photo.id === album.coverId && photo.image.trim()) || entries.find(photo => photo.image.trim());
    const issues: string[] = [];
    const missingAlt = entries.filter(photo => !photo.alt.trim()).length;
    const missingNote = entries.filter(photo => !photo.note.trim()).length;
    const imageRefs = entries.filter(photo => photo.image.trim()).map(photo => photo.image);
    const duplicates = imageRefs.length - new Set(imageRefs).size;
    if (!entries.length) issues.push("No published photographs. Add a cover before using this draft.");
    if (entries.length && !cover) issues.push("No usable cover image reference. Add an authorized photograph before saving a draft.");
    if (cover && cover.id !== album.coverId) issues.push("The saved cover is not a usable published photo. A fallback image was used; review the gallery cover.");
    if (missingAlt) issues.push(`${missingAlt} photograph(s) need a descriptive alt text.`);
    if (missingNote) issues.push(`${missingNote} photograph(s) have no editorial caption.`);
    if (duplicates) issues.push(`${duplicates} duplicate image reference(s) need review.`);
    if (!album.description.trim()) issues.push("The collection needs an introductory description.");
    const notes = entries.filter(photo => photo.note.trim()).slice(0, 6);
    return { galleryId: album.id, title: `Design inspiration from ${album.title}`, excerpt: album.description.trim() || `Explore the Gardenia gallery collection, ${album.title}, for event design inspiration.`, cover: cover?.image || "", coverAlt: cover?.alt || "", photos: entries.length, issues, sources: entries.map(photo => ({ id: photo.id, title: photo.title, note: photo.note, alt: photo.alt, image: photo.image })), content: { type: "doc", content: [paragraph(`Explore ${album.title}, a collection of photographs in the Gardenia gallery. Let the details provide a starting point for your own event design.`), ...(album.description.trim() ? [paragraph(album.description)] : []), ...notes.flatMap(photo => [heading(photo.title.trim() || "From the collection"), paragraph(photo.note)]), heading("Bring the feeling into your own celebration"), paragraph("Use this collection as a starting point for a conversation with the studio. Inspiration photography does not establish rental identity, availability, pricing, or venue suitability.")] } };
  });
}
