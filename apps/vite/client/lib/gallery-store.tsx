import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { galleryMoments, refreshGalleryMomentCopy, type GalleryMoment } from "./gallery-portfolio";
import { uploadedGalleryPhotoBatch, uploadedGalleryPhotos } from "./gallery-uploaded-photos";
import { includePortfolioPhotos } from "./portfolio-photo-release";
import { includeAdditionalPortfolioPhotos } from "./portfolio-photo-additions";
import { includeGatheringPhotos } from "./portfolio-gathering-photos";
import { includeBotanicalPhotos } from "./portfolio-botanical-photos";
import { includeCeremonyPhotos } from "./portfolio-ceremony-photos";
import { includeFramesPhotos } from "./portfolio-frames-photos";
import { includeTablesidePhotos } from "./portfolio-tableside-photos";
import { includeOrchidPhotos } from "./portfolio-orchid-photos";
import { includeAtmospherePhotos } from "./portfolio-atmosphere-photos";
import { includeExpressionPhotos } from "./portfolio-expression-photos";
import { includeReveriePhotos } from "./portfolio-reverie-photos";
import { includeContrastPhotos } from "./portfolio-contrast-photos";
import { includePassagePhotos } from "./portfolio-passage-photos";
import { includeKeepsakePhotos } from "./portfolio-keepsake-photos";
import type { GalleryAutomationJob, GalleryAutomationMeta } from "./gallery-automation";
import { usePublicWebsite } from "./public-website";
import { consolidateGalleryLibrary } from "./gallery-consolidation";
import { MIN_GALLERY_LIBRARY_PHOTOS, photographKey } from "./photograph-key";

export type GalleryEntry = GalleryMoment & { published: boolean; galleryId?: string; className?: string; automation?: GalleryAutomationMeta };
export type GalleryAlbum = {
  id: string;
  title: string;
  description: string;
  category: string;
  coverId: string;
  published: boolean;
  className?: string;
  legacyIds?: string[];
};
export type GalleryLibrary = { version: 2; albums: GalleryAlbum[]; entries: GalleryEntry[]; automationJobs?: GalleryAutomationJob[]; appliedPhotoBatches?: string[] };
export const galleryCategories = ["Weddings", "Florals & details", "Celebrations"];
const descriptions: Record<string, string> = {
  Weddings: "From the aisle to the last embrace, flowers frame the moments that make a wedding yours.",
  "Florals & details": "A study in movement and texture: vivid bouquets, sculptural candlelight, and tables composed one detail at a time.",
  Celebrations: "Chandelier light, abundant blooms, and rooms poised for company. Settings made for evenings that linger.",
};
const collectionTitles: Record<string, string> = {
  Weddings: "Vows & Reverie",
  "Florals & details": "Petals & Poise",
  Celebrations: "After the First Toast",
};
const previousDescriptions: Record<string, string> = {
  Weddings: "Wedding flowers, reception settings, and moments worth keeping.",
  "Florals & details": "A closer look at flowers, texture, and finishing touches.",
  Celebrations: "Candlelit tables, expressive backdrops, and rooms ready to gather.",
};
const sourceAlbumCategories: Record<string, string> = {
  "collection-1": "Celebrations",
  "collection-2": "Florals & details",
  "collection-3": "Weddings",
};

function includeUploadedPhotos(library: GalleryLibrary): GalleryLibrary {
  // Merge the source release into existing browser libraries once. Keep all
  // owner edits and remember the batch so later removals stay removed.
  if (library.appliedPhotoBatches?.includes(uploadedGalleryPhotoBatch)) return library;
  const albums = [...library.albums];
  const additions: GalleryEntry[] = [];
  for (const photo of uploadedGalleryPhotos) {
    if (library.entries.some(entry => entry.id === photo.id || entry.image === photo.image)) continue;
    let album = albums.find(item => item.category === photo.category && item.published);
    if (!album) {
      const id = `owner-photo-collection-${photo.category === "Weddings" ? "weddings" : photo.category === "Celebrations" ? "celebrations" : "details"}`;
      // Do not change the visibility of any existing hidden collection.
      album = {
        id: albums.some(item => item.id === id) ? `${id}-${uploadedGalleryPhotoBatch}` : id,
        title: collectionTitles[photo.category] || photo.category,
        description: descriptions[photo.category] || "Original Gardenia event photography.",
        category: photo.category,
        coverId: photo.id,
        published: true,
      };
      albums.push(album);
    }
    additions.push({ ...photo, published: true, galleryId: album.id });
  }
  return {
    ...library,
    albums,
    entries: [...additions, ...library.entries],
    appliedPhotoBatches: [...(library.appliedPhotoBatches || []), uploadedGalleryPhotoBatch],
  };
}

function refreshLibraryCopy(savedLibrary: GalleryLibrary): GalleryLibrary {
  const priorReleases = includeCeremonyPhotos(includeBotanicalPhotos(includeGatheringPhotos(includeAdditionalPortfolioPhotos(includePortfolioPhotos(includeUploadedPhotos(savedLibrary))))));
  const previousLibrary = includeExpressionPhotos(includeAtmospherePhotos(includeOrchidPhotos(includeTablesidePhotos(includeFramesPhotos(priorReleases)))));
  const library = includeKeepsakePhotos(includePassagePhotos(includeContrastPhotos(includeReveriePhotos(previousLibrary))));
  return consolidateGalleryLibrary({
    ...library,
    entries: library.entries.map(refreshGalleryMomentCopy),
    albums: library.albums.map(album => {
      // Recognize auto-grouped source albums only; custom collections keep their copy.
      const sourceAlbum = sourceAlbumCategories[album.id] === album.category;
      if (!sourceAlbum) return album;
      return {
        ...album,
        title: album.title === album.category ? collectionTitles[album.category] : album.title,
        description: album.description === previousDescriptions[album.category] ? descriptions[album.category] : album.description,
      };
    }),
  });
}

// Upgrade the old flat library without discarding uploads, captions, ordering or visibility.
function migrate(entries: GalleryEntry[]): GalleryLibrary {
  const categories = [...new Set(entries.map(item => item.category))];
  const albums: GalleryAlbum[] = categories.map((category, index) => {
    const photos = entries.filter(item => item.category === category);
    return {
      id: `collection-${index + 1}`,
      title: collectionTitles[category] || category,
      category,
      description: descriptions[category] || "A collection of moments from the Gardenia portfolio.",
      coverId: (photos.find(item => item.published) || photos[0])?.id || "",
      published: photos.some(item => item.published),
    };
  });
  return { version: 2, albums, entries: entries.map(item => ({ ...item, galleryId: albums.find(album => album.category === item.category)?.id })) };
}
const initialLibrary = refreshLibraryCopy(migrate(galleryMoments.map(item => ({ ...item, published: true }))));
const channelName = "gardenia-gallery-library-v2";
const validEntries = (value: unknown): value is GalleryEntry[] => Array.isArray(value) && value.every(item => item && typeof item.id === "string" && typeof item.image === "string" && typeof item.title === "string" && typeof item.category === "string" && typeof item.alt === "string" && typeof item.note === "string" && typeof item.published === "boolean");
function validLibrary(value: unknown): value is GalleryLibrary {
  if (!value || typeof value !== "object") return false;
  const library = value as GalleryLibrary;
  if (library.appliedPhotoBatches !== undefined && (!Array.isArray(library.appliedPhotoBatches) || !library.appliedPhotoBatches.every(batch => typeof batch === "string"))) return false;
  if (library.automationJobs !== undefined && (!Array.isArray(library.automationJobs) || library.automationJobs.some(job => !job || typeof job.id !== "string" || !Number.isFinite(Date.parse(job.createdAt)) || !["pending", "complete"].includes(job.state) || !["upload", "gardenia"].includes(job.source) || ![job.entryIds, job.albumIds, job.postIds].every(ids => Array.isArray(ids) && ids.every(id => typeof id === "string"))))) return false;
  return library.version === 2 && validEntries(library.entries) && Array.isArray(library.albums) && library.albums.every(album => album && [album.id, album.title, album.description, album.category, album.coverId].every(field => typeof field === "string") && typeof album.published === "boolean") && library.entries.every(item => library.albums.some(album => album.id === item.galleryId));
}
function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("gardenia-gallery-library", 1);
    request.onupgradeneeded = () => { request.result.createObjectStore("library"); };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(new Error("Browser storage is unavailable. Enable site storage and reload to try again."));
    request.onblocked = () => reject(new Error("Close other Gardenia tabs, then reload to open your galleries."));
  });
}
async function readLibrary(): Promise<GalleryLibrary> {
  const db = await openDatabase();
  try {
    return await new Promise<GalleryLibrary>((resolve, reject) => {
      const store = db.transaction("library", "readonly").objectStore("library");
      const request = store.get("portfolio-v2");
      request.onsuccess = () => {
        if (request.result !== undefined) {
          if (validLibrary(request.result)) resolve(refreshLibraryCopy(request.result));
          else reject(new Error("Your saved galleries could not be read. Stored data has not been changed."));
          return;
        }
        const legacy = store.get("entries");
        legacy.onsuccess = () => {
          if (legacy.result === undefined) resolve(initialLibrary);
          else if (validEntries(legacy.result)) resolve(refreshLibraryCopy(migrate(legacy.result)));
          else reject(new Error("Your previous photo library could not be read. Stored data has not been changed."));
        };
        legacy.onerror = () => reject(new Error("Your previous photo library could not be loaded. Reload to try again."));
      };
      request.onerror = () => reject(new Error("Your galleries could not be loaded. Reload to try again."));
    });
  } finally { db.close(); }
}
async function writeLibrary(update: (value: GalleryLibrary) => GalleryLibrary, fallback: GalleryLibrary) {
  const db = await openDatabase();
  try {
    return await new Promise<GalleryLibrary>((resolve, reject) => {
      const transaction = db.transaction("library", "readwrite");
      const store = transaction.objectStore("library");
      const request = store.get("portfolio-v2");
      let next = fallback;
      let failure: unknown;
      request.onsuccess = () => {
        try {
          if (request.result !== undefined && !validLibrary(request.result)) throw new Error("The saved photo library is unreadable. Nothing was overwritten; reload before retrying.");
          // Read and update in the same transaction so another open Studio tab
          // cannot lose an upload or overwrite the entire library with old data.
          next = update(request.result === undefined ? fallback : refreshLibraryCopy(request.result));
          if (!validLibrary(next)) throw new Error("This change would leave a photograph without a gallery. Choose a destination and try again.");
          store.put(next, "portfolio-v2");
        } catch (error) { failure = error; transaction.abort(); }
      };
      transaction.oncomplete = () => resolve(next);
      transaction.onabort = transaction.onerror = () => reject(failure || new Error("Changes weren’t saved. Browser storage may be full or unavailable. Free up space and retry; your previous galleries are unchanged."));
    });
  } finally { db.close(); }
}

export function galleryPhotos(album: GalleryAlbum, entries: GalleryEntry[], publicOnly = false) {
  return entries.filter(item => item.galleryId === album.id && (!publicOnly || item.published));
}
export function galleryCover(album: GalleryAlbum, entries: GalleryEntry[], publicOnly = false) {
  const photos = galleryPhotos(album, entries, publicOnly);
  return photos.find(item => item.id === album.coverId) || photos.find(item => item.published) || photos[0];
}
function useGalleryState() {
  const { content, useLocalContent } = usePublicWebsite();
  const [library, setLibrary] = useState(initialLibrary);
  const current = useRef(initialLibrary);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const ready = useRef(false);
  const busy = useRef(false);
  const channel = useRef<BroadcastChannel | null>(null);
  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const next = await readLibrary();
        if (active && !busy.current) { current.current = next; setLibrary(next); setError(""); ready.current = true; }
      } catch (failure) { if (active) { ready.current = false; setError(failure instanceof Error ? failure.message : "Your galleries could not be loaded."); } }
      finally { if (active) setLoading(false); }
    };
    const receive = (event: StorageEvent) => { if (event.key === channelName || event.key === null) void load(); };
    void load();
    try { channel.current = new BroadcastChannel(channelName); channel.current.onmessage = () => { void load(); }; } catch { /* Local saving remains available. */ }
    window.addEventListener("focus", load);
    window.addEventListener("storage", receive);
    return () => { active = false; channel.current?.close(); window.removeEventListener("focus", load); window.removeEventListener("storage", receive); };
  }, []);
  const commitLibrary = useCallback(async (update: (value: GalleryLibrary) => GalleryLibrary) => {
    if (!ready.current) throw new Error("Wait for your galleries to load, or reload if a storage error is shown.");
    if (busy.current) throw new Error("Please wait for the current gallery change to finish.");
    busy.current = true; setSaving(true);
    try {
      const next = await writeLibrary(update, current.current);
      current.current = next; setLibrary(next); channel.current?.postMessage("updated");
      try { localStorage.setItem(channelName, crypto.randomUUID()); } catch { /* BroadcastChannel and focus refresh remain available. */ }
    } finally { busy.current = false; setSaving(false); }
  }, []);
  const commit = useCallback((update: (items: GalleryEntry[]) => GalleryEntry[]) => commitLibrary(value => ({ ...value, entries: update(value.entries) })), [commitLibrary]);
  const releasedLibrary = useMemo(() => content?.gallery ? consolidateGalleryLibrary({ version: 2, ...content.gallery }) : initialLibrary, [content?.gallery]);
  const { entries, albums } = useLocalContent ? library : releasedLibrary;
  const publicAlbums = albums.filter(album => album.published && new Set(galleryPhotos(album, entries, true).filter(photo => photo.image.trim()).map(photo => photographKey(photo.image))).size >= MIN_GALLERY_LIBRARY_PHOTOS);
  const visible = entries.filter(item => item.published && publicAlbums.some(album => album.id === item.galleryId));
  const categories = [...new Set([...galleryCategories, ...albums.map(item => item.category), ...entries.map(item => item.category)])];
  return { entries, albums, publicAlbums, visible, categories, automationJobs: useLocalContent ? library.automationJobs || [] : [], loading: useLocalContent && loading, error: useLocalContent ? error : "", saving, commit, commitLibrary };
}
const GalleryContext = createContext<ReturnType<typeof useGalleryState> | null>(null);
export function GalleryProvider({ children }: { children: ReactNode }) {
  return <GalleryContext.Provider value={useGalleryState()}>{children}</GalleryContext.Provider>;
}
export function useGallery() {
  const value = useContext(GalleryContext);
  if (!value) throw new Error("GalleryProvider is required");
  return value;
}
