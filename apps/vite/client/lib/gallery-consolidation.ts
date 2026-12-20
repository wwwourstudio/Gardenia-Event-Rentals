import type { GalleryAlbum, GalleryLibrary } from "./gallery-store";

const batch = "gardenia-consolidated-collections-v1";
const collections = [
  {
    id: "weddings-in-bloom", category: "Weddings", title: "Vows & Reverie",
    description: "Ceremony aisles, floral frames and moments between two people. Explore wedding inspiration across different settings, seasons and celebrations—not a single event story.",
    preferredCover: "owner-vintage-car-newlyweds", className: "gallery-collection-weddings",
  },
  {
    id: "flowers-and-finishing-touches", category: "Florals & details", title: "Petals & Poise",
    description: "Bouquets, sculptural centerpieces, candlelight and carefully considered place settings. A closer look at the color, texture and small details that bring a celebration together.",
    preferredCover: "owner-amber-floral-table-runner", className: "gallery-collection-details",
  },
  {
    id: "rooms-for-celebration", category: "Celebrations", title: "The Art of Gathering",
    description: "From intimate sweetheart settings to sweeping ballroom receptions: a collection of tables, backdrops and rooms dressed for company. Separate design references, connected by atmosphere.",
    preferredCover: "owner-timber-chapel-poinsettias", className: "gallery-collection-celebrations",
  },
];

// One non-destructive migration shared by Studio, browser storage and released
// content. Keep every photo ID, caption and visibility flag; old URLs are aliases.
export function consolidateGalleryLibrary(library: GalleryLibrary): GalleryLibrary {
  if (library.appliedPhotoBatches?.includes(batch)) return library;
  // Releases already containing the merged collections must not re-merge new
  // galleries the owner has deliberately created after this migration.
  if (library.albums.some(album => collections.some(collection => collection.id === album.id) && Array.isArray(album.legacyIds))) {
    return { ...library, appliedPhotoBatches: [...(library.appliedPhotoBatches || []), batch] };
  }
  const destinations = new Map<string, string>();
  const merged: GalleryAlbum[] = [];
  for (const collection of collections) {
    const sources = library.albums.filter(album => album.published && album.category === collection.category);
    if (!sources.length) continue;
    const existing = sources.find(album => album.id === collection.id);
    const sourceIds = new Set(sources.map(album => album.id));
    const photos = library.entries.filter(photo => photo.published && sourceIds.has(photo.galleryId || ""));
    for (const source of sources) destinations.set(source.id, collection.id);
    merged.push({
      id: collection.id, category: collection.category, title: existing?.title || collection.title,
      description: existing?.description || collection.description,
      coverId: existing?.coverId || photos.find(photo => photo.id === collection.preferredCover)?.id || photos[0]?.id || "",
      published: true, className: existing?.className || collection.className,
      legacyIds: [...new Set(sources.flatMap(source => [source.id, ...(source.legacyIds || [])]))].filter(id => id !== collection.id),
    });
  }
  return {
    ...library,
    albums: [...merged, ...library.albums.filter(album => !destinations.has(album.id))],
    entries: library.entries.map(photo => destinations.has(photo.galleryId || "") ? { ...photo, galleryId: destinations.get(photo.galleryId!)! } : photo),
    automationJobs: library.automationJobs?.map(job => ({ ...job, albumIds: [...new Set(job.albumIds.map(id => destinations.get(id) || id))] })),
    appliedPhotoBatches: [...(library.appliedPhotoBatches || []), batch],
  };
}
