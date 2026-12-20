import type { GalleryAlbum, GalleryEntry } from "./gallery-store";
import { MIN_GALLERY_LIBRARY_PHOTOS, photographKey } from "./photograph-key";

export const albumEditFields = ["title", "description", "category", "coverId", "published"] as const;
export const photoEditFields = ["title", "category", "alt", "note", "image", "published", "galleryId"] as const;

// Only apply fields actually edited by this form. Read/compare/write happens
// inside the gallery's IndexedDB transaction, not against a stale React list.
function mergeEdit<T>(latest: T, draft: T, baseline: T, fields: readonly (keyof T)[]): T {
  const next = { ...latest };
  for (const key of fields) {
    if (draft[key] === baseline[key]) continue;
    if (latest[key] !== baseline[key] && latest[key] !== draft[key]) {
      throw new Error("This record was changed in another tab or by photo automation. Your edits are retained. Reload the saved version and review before saving again.");
    }
    next[key] = draft[key];
  }
  return next;
}

export function mergeAlbumEdit(latest: GalleryAlbum, draft: GalleryAlbum, baseline: GalleryAlbum) {
  return mergeEdit(latest, draft, baseline, albumEditFields);
}

export function mergePhotoEdit(latest: GalleryEntry, draft: GalleryEntry, baseline: GalleryEntry) {
  if (latest.image !== baseline.image && photoEditFields.some(key => draft[key] !== baseline[key])) throw new Error("The saved image was replaced while you were editing. Your edits are retained. Reload the saved version so its description matches the correct image.");
  const next = mergeEdit(latest, draft, baseline, photoEditFields);
  if (draft.image !== baseline.image) {
    // A replacement must not inherit machine-generated claims about the old image.
    next.automation = { originalName: draft.automation?.originalName || "", batchId: latest.automation?.batchId || "", basis: "owner", detailsState: "metadata", detailsIssue: "" };
  } else if (draft.alt !== baseline.alt && next.automation) {
    next.automation = { ...next.automation, basis: "owner", detailsState: "metadata", detailsIssue: "" };
  }
  return next;
}

export function visibleGalleryPhotoCount(albumId: string, entries: GalleryEntry[]) {
  return new Set(entries.filter(photo => photo.galleryId === albumId && photo.published && photo.image.trim()).map(photo => photographKey(photo.image))).size;
}

export function validateAlbumPublication(album: GalleryAlbum, entries: GalleryEntry[]) {
  if (!album.published) return;
  const count = visibleGalleryPhotoCount(album.id, entries);
  if (count < MIN_GALLERY_LIBRARY_PHOTOS) throw new Error(`This gallery needs ${MIN_GALLERY_LIBRARY_PHOTOS - count} more distinct visible photographs: ten inside the gallery and a separate directory cover. Add photos or save it as a draft.`);
  const photos = entries.filter(photo => photo.galleryId === album.id && photo.published);
  if (photos.some(photo => !photo.alt.trim())) throw new Error("Add image descriptions to every visible photo before showing this gallery.");
  if (album.coverId && !photos.some(photo => photo.id === album.coverId)) throw new Error("The cover is hidden, moved or removed. Choose a visible photo or use the automatic cover.");
}

export function galleryVisibilityImpact(albums: GalleryAlbum[], before: GalleryEntry[], after: GalleryEntry[]) {
  return albums.filter(album => album.published && visibleGalleryPhotoCount(album.id, before) >= MIN_GALLERY_LIBRARY_PHOTOS && visibleGalleryPhotoCount(album.id, after) < MIN_GALLERY_LIBRARY_PHOTOS);
}
