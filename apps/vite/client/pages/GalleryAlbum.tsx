import { useEffect, useState } from "react";
import { Link, Navigate, useLocation, useParams, useSearchParams } from "react-router-dom";
import { GalleryAlbumStory } from "../components/GalleryAlbumStory";
import { GalleryLightbox } from "../components/GalleryLightbox";
import { GalleryNextChapter } from "../components/GalleryNextChapter";
import { PublicPageState } from "../components/PublicPageState";
import { galleryCover, galleryPhotos, useGallery } from "../lib/gallery-store";
import { useWebsitePhotography } from "../lib/website-photography";
import { photographSource } from "../lib/photograph-key";
import { useQueryOverlay } from "../lib/use-query-overlay";
import "../components/gallery-editorial.css";

export default function GalleryAlbum() {
  const { galleryId } = useParams();
  const [params] = useSearchParams();
  const location = useLocation();
  const preview = params.get("preview") === "1";
  const { albums, publicAlbums, entries, loading, error } = useGallery();
  const { albumEntries, locationFor, reportUnavailable, unavailableCounts } = useWebsitePhotography();
  const album = (preview ? albums : publicAlbums).find(item => item.id === galleryId || item.legacyIds?.includes(galleryId || ""));
  const photos = album ? galleryPhotos(album, preview ? entries : albumEntries, !preview).map(photo => ({ ...photo, image: photographSource(photo.image) })) : [];
  const cover = album ? galleryCover(album, photos, !preview) : undefined;
  const references = album && !preview ? galleryPhotos(album, entries, true).filter(photo => !photos.some(item => item.id === photo.id) && locationFor(photo.image)) : [];
  const [viewerId, setViewerId] = useQueryOverlay("photo");
  const [savedIds, setSavedIds] = useState<string[]>(() => {
    try { const value: unknown = JSON.parse(localStorage.getItem("gardenia-gallery-favorites-v1") || "[]"); return Array.isArray(value) ? value.filter((id): id is string => typeof id === "string") : []; }
    catch { return []; }
  });
  const [saveNotice, setSaveNotice] = useState("");
  useEffect(() => {
    const syncSavedPhotos = (event: StorageEvent) => {
      if (event.key !== null && event.key !== "gardenia-gallery-favorites-v1") return;
      try { const value: unknown = JSON.parse(localStorage.getItem("gardenia-gallery-favorites-v1") || "[]"); if (Array.isArray(value)) setSavedIds(value.filter((id): id is string => typeof id === "string")); } catch { /* Keep this tab’s saved-photo state if browser storage is unavailable. */ }
    };
    window.addEventListener("storage", syncSavedPhotos);
    return () => window.removeEventListener("storage", syncSavedPhotos);
  }, []);
  const changeViewerPhoto = (id: string) => {
    setSaveNotice("");
    setViewerId(id);
  };
  const clearPhotoLink = () => setViewerId(null, { replace: true });
  const openViewer = (id: string) => {
    setSaveNotice("");
    setViewerId(id);
  };
  const closeViewer = () => setViewerId(null);
  const toggleSave = (id: string) => {
    let latest = savedIds;
    try { const value: unknown = JSON.parse(localStorage.getItem("gardenia-gallery-favorites-v1") || "[]"); if (Array.isArray(value)) latest = value.filter((item): item is string => typeof item === "string"); } catch { /* Retain this tab’s current selection if stored data cannot be read. */ }
    const next = latest.includes(id) ? latest.filter(value => value !== id) : [...latest, id];
    try { localStorage.setItem("gardenia-gallery-favorites-v1", JSON.stringify(next)); setSavedIds(next); setSaveNotice(next.includes(id) ? "Photograph saved to your inspiration in this browser." : "Photograph removed from your saved inspiration."); }
    catch { setSaveNotice("Your inspiration couldn’t be saved. Browser storage is unavailable; keep the photograph title for your inquiry."); }
  };
  if (loading) return <main className="min-h-screen bg-background text-foreground"><PublicPageState loading eyebrow="THE GARDENIA GALLERIES" title="Within the frame." description="Opening the gallery…" /></main>;
  if (album && album.id !== galleryId) return <Navigate replace to={`/gallery/${encodeURIComponent(album.id)}${location.search}${location.hash}`} state={location.state} />;
  if (!album) return <main className="min-h-screen bg-background text-foreground"><PublicPageState eyebrow="THE GARDENIA GALLERIES" title="This story isn’t on view." description="This gallery may be a draft, empty or no longer available. There are more collections to explore."><Link to="/gallery" className="ds-button ds-button-primary">Explore all galleries</Link><Link to="/contact" className="type-label inline-flex min-h-12 items-center underline underline-offset-4">Ask the studio</Link></PublicPageState></main>;
  return <main className="gallery-editorial min-h-screen bg-background text-foreground">
    {preview && <aside className="border-b border-border bg-secondary px-ds-lg py-ds-md"><p className="type-body text-secondary-foreground">Browser-only preview. Hidden photos are included here; this does not publish the gallery for other visitors.</p><Link to={`/dashboard/gallery?gallery=${album.id}`} className="type-label mt-ds-sm inline-flex min-h-11 items-center border-b border-foreground">Back to gallery workspace</Link></aside>}
    {error && <aside className="border-b border-border bg-secondary"><p role="status" className="type-body editorial-shell py-ds-md text-muted-foreground">Saved updates couldn’t be loaded. Showing the collection currently available in this browser.</p></aside>}
    {!preview && !!unavailableCounts.get(album.id) && <aside className="editorial-shell py-ds-lg"><p role="status" className="type-body text-muted-foreground">Some photographs couldn’t be loaded and have been left out of this view. The rest of the collection is still available.</p><button type="button" onClick={() => window.location.reload()} className="type-label mt-ds-sm min-h-11 underline underline-offset-4">Retry collection images</button></aside>}
    {viewerId && !photos.some(photo => photo.id === viewerId) && <aside className="editorial-shell py-ds-lg"><p role="status" className="type-body text-muted-foreground">That photograph is hidden, moved or no longer available in this collection.</p><button type="button" onClick={clearPhotoLink} className="type-label mt-ds-sm min-h-11 underline underline-offset-4">Continue browsing this collection</button></aside>}
    {/* The story and lightbox are siblings. Distinct namespaces prevent duplicate-key reconciliation when the viewer opens. */}
    <GalleryAlbumStory key={`story:${album.id}`} album={album} photos={photos} cover={cover} preview={preview} onOpen={openViewer} onImageError={preview ? undefined : reportUnavailable} />
    {references.length > 0 && <details className="editorial-shell mb-ds-2xl border-t border-border pt-ds-lg"><summary className="type-label min-h-12 cursor-pointer">More from this collection, elsewhere on the site</summary><p className="type-body mt-ds-md max-w-prose text-muted-foreground">Each photograph appears in one place only. Follow a title to find the rest of this collection.</p><ul className="mt-ds-lg grid gap-x-ds-xl gap-y-ds-sm md:grid-cols-2">{references.map((photo, index) => <li key={photo.id}><Link to={locationFor(photo.image) || "/gallery"} className="type-label inline-flex min-h-11 items-center underline underline-offset-4">{photo.title}</Link></li>)}</ul></details>}
    <GalleryNextChapter />
    {viewerId && photos.some(photo => photo.id === viewerId) && <GalleryLightbox key={`lightbox:${album.id}`} initialId={viewerId} items={photos} savedIds={savedIds} onToggleSave={toggleSave} feedback={saveNotice} onClose={closeViewer} onPhotoChange={changeViewerPhoto} />}
  </main>;
}
