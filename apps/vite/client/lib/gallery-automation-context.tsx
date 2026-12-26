import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import { readGalleryDraftPaused, mayDrainGalleryDrafts } from "./explicit-automation.mjs";
import { useGallery, type GalleryEntry } from "./gallery-store";
import { useJournal } from "./journal-store";
import { useBrowserJepa } from "./browser-jepa";
import { imageIdentity, organizeGalleryUpload, writeGalleryStories } from "./gallery-automation";
import { photoNeedsDetails, uniquePhotoTitle } from "./gallery-photo-metadata";

const PAUSE_KEY = "gardenia-gallery-automation-paused";
const readPaused = () => readGalleryDraftPaused(() => localStorage.getItem(PAUSE_KEY));

function useAutomationState() {
  const gallery = useGallery();
  const { saveGeneratedPosts, posts } = useJournal();
  const { active, scoreMetadata, recordEvent } = useBrowserJepa();
  const { pathname } = useLocation();
  const [error, setError] = useState("");
  const [drafting, setDrafting] = useState(false);
  const [metadataRunning, setMetadataRunning] = useState(false);
  const [repairing, setRepairing] = useState(false);
  const [detailsProgress, setDetailsProgress] = useState({ done: 0, total: 0, message: "" });
  const [detailsNotice, setDetailsNotice] = useState("");
  const [paused, setPaused] = useState(readPaused);
  const inFlight = useRef(false);
  const stopRequested = useRef(false);
  const pending = gallery.automationJobs.filter(job => job.state === "pending");
  const { commitLibrary } = gallery;

  useEffect(() => {
    if (!mayDrainGalleryDrafts({ route: pathname.startsWith("/dashboard"), paused, blocked: Boolean(error || gallery.loading || gallery.saving || gallery.error || inFlight.current) }) || readPaused()) return;
    const job = pending[0];
    if (!job) return;
    inFlight.current = true; setDrafting(true);
    const run = async () => {
      try {
        const drafts = writeGalleryStories(job, gallery.albums, gallery.entries);
        if (!saveGeneratedPosts(drafts)) throw new Error("Photos are saved, but the blog drafts could not be stored. Free browser storage or export existing writing, then retry. Your upload will not be duplicated.");
        await commitLibrary(current => ({ ...current, automationJobs: (current.automationJobs || []).map(value => value.id === job.id ? { ...value, state: "complete" as const, postIds: drafts.map(post => post.id) } : value) }));
        recordEvent("run", "Upload organized & blog drafts prepared", `${job.entryIds.length} photographs organized; ${drafts.length} caption-led draft(s) saved in this browser. Articles use a writing template, not a language model. Nothing was published for other visitors.`);
      } catch (failure) {
        const message = failure instanceof Error ? failure.message : "Automatic drafting stopped. Photos are retained; retry to continue.";
        setError(message); recordEvent("error", "Gallery automation needs attention", message);
      } finally { inFlight.current = false; setDrafting(false); }
    };
    void run();
  }, [pathname, paused, error, gallery.loading, gallery.saving, gallery.error, gallery.automationJobs, gallery.albums, gallery.entries, commitLibrary, saveGeneratedPosts, recordEvent, metadataRunning]);

  useEffect(() => {
    const sync = (event: StorageEvent) => {
      if (event.key !== PAUSE_KEY && event.key !== null) return;
      try { if (event.storageArea !== localStorage) return; } catch { return; }
      setPaused(readPaused());
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  const ingest = useCallback(async (photos: GalleryEntry[], options: { destinationId?: string; source?: "upload" | "gardenia"; onProgress?: (message: string) => void } = {}) => {
    if (inFlight.current) throw new Error("Finishing the previous batch. Please try again in a moment.");
    inFlight.current = true; setMetadataRunning(true); setDetailsNotice("");
    const summary = { added: 0, duplicates: 0, galleries: 0, needsReview: 0 };
    try {
      const identities = new Set(gallery.entries.map(photo => imageIdentity(photo.image)));
      const prepared: GalleryEntry[] = [];
      const [{ resetGalleryCaptioner }, { preparePhotoDetails }] = await Promise.all([
        import("./gallery-caption"),
        import("./gallery-photo-metadata"),
      ]);
      resetGalleryCaptioner();
      for (let index = 0; index < photos.length; index++) {
        const photo = photos[index];
        if (identities.has(imageIdentity(photo.image))) { prepared.push(photo); continue; }
        identities.add(imageIdentity(photo.image));
        const report = (message: string) => {
          const text = `Photo ${index + 1} of ${photos.length} · ${message}`;
          setDetailsProgress({ done: index, total: photos.length, message: text }); options.onProgress?.(text);
        };
        report("Preparing title, caption, description and tags…");
        prepared.push(photoNeedsDetails(photo) ? await preparePhotoDetails(photo, { album: gallery.albums.find(album => album.id === options.destinationId), onProgress: report }) : photo);
      }
      options.onProgress?.("Saving photographs and their automatic details…");
      await commitLibrary(current => {
        const result = organizeGalleryUpload(current, prepared, { ...options, score: active ? scoreMetadata : undefined });
        summary.added = result.added.length; summary.duplicates = result.duplicates;
        summary.galleries = result.job.albumIds.length;
        summary.needsReview = result.added.filter(photo => photo.automation?.detailsState === "context" || photo.automation?.detailsIssue).length;
        return result.library;
      });
      setDetailsProgress({ done: photos.length, total: photos.length, message: "Photo details saved." });
      return summary;
    } finally { inFlight.current = false; setMetadataRunning(false); }
  }, [commitLibrary, active, scoreMetadata, gallery.entries, gallery.albums]);

  const completeDetails = async (galleryId?: string) => {
    if (inFlight.current || gallery.loading || gallery.saving || gallery.error) return;
    const candidates = gallery.entries.filter(photo => (!galleryId || photo.galleryId === galleryId) && photoNeedsDetails(photo));
    if (!candidates.length) { setDetailsNotice("All photographs already have titles, captions and image descriptions."); return; }
    inFlight.current = true; stopRequested.current = false; setMetadataRunning(true); setRepairing(true); setDetailsNotice(""); setError("");
    const [{ resetGalleryCaptioner }, { preparePhotoDetails }] = await Promise.all([
      import("./gallery-caption"),
      import("./gallery-photo-metadata"),
    ]);
    resetGalleryCaptioner();
    let saved = 0; let fallback = 0; let skipped = 0;
    try {
      for (let index = 0; index < candidates.length && !stopRequested.current; index++) {
        const original = candidates[index];
        const report = (message: string) => setDetailsProgress({ done: index, total: candidates.length, message: `Photo ${index + 1} of ${candidates.length} · ${message}` });
        report("Writing missing photo details…");
        const prepared = await preparePhotoDetails(original, { album: gallery.albums.find(album => album.id === original.galleryId), onProgress: report });
        let changed = false;
        await commitLibrary(current => {
          const latest = current.entries.find(photo => photo.id === original.id);
          // Never overwrite a concurrent manual edit or bring back a removed image.
          if (!latest || (["image", "title", "alt", "note", "galleryId", "category"] as const).some(key => latest[key] !== original[key])) return current;
          const used = new Set(current.entries.filter(photo => photo.id !== original.id).map(photo => photo.title.toLowerCase()));
          const next = { ...latest, ...prepared, title: uniquePhotoTitle(prepared.title, used), published: latest.published };
          if (next.automation?.generatedCopy?.title === prepared.title) next.automation = { ...next.automation, generatedCopy: { ...next.automation.generatedCopy, title: next.title } };
          let albums = current.albums;
          const parent = albums.find(album => album.id === latest.galleryId);
          if (parent?.category === "To review" && prepared.automation?.detailsState !== "context") {
            let destination = albums.find(album => album.category === next.category && album.id !== parent.id);
            if (!destination) {
              destination = { id: crypto.randomUUID(), title: next.category, category: next.category, description: `A collection of ${next.category.toLowerCase()} from the Gardenia portfolio.`, coverId: next.id, published: false };
              albums = [...albums, destination];
            }
            next.galleryId = destination.id;
          }
          albums = albums.map(album => album.id === next.galleryId && !album.description.trim() ? { ...album, description: `A collection of ${next.category.toLowerCase()} from the Gardenia portfolio.` } : album);
          changed = true;
          return { ...current, albums, entries: current.entries.map(photo => photo.id === next.id ? next : photo) };
        });
        if (changed) { saved++; if (prepared.automation?.detailsIssue) fallback++; } else skipped++;
        setDetailsProgress({ done: index + 1, total: candidates.length, message: `Saved details for ${saved} photographs.` });
      }
      setDetailsNotice(`${saved} photographs updated in this browser.${fallback ? ` ${fallback} used filename or collection context because visual descriptions were unavailable; review these suggestions or retry.` : " Review generated descriptions before publishing."}${skipped ? ` ${skipped} changed elsewhere and were left untouched.` : ""}${stopRequested.current ? " Stopped; completed changes are saved." : ""} Visibility and existing writing were preserved.`);
    } catch (failure) {
      setError(`${failure instanceof Error ? failure.message : "Photo details could not be saved."} ${saved} completed photographs are saved. Remaining photographs can be retried.`);
    } finally { inFlight.current = false; setMetadataRunning(false); setRepairing(false); }
  };
  const togglePaused = () => {
    const next = !paused;
    try { localStorage.setItem(PAUSE_KEY, String(next)); setPaused(next); }
    catch { setError("The automation setting could not be saved. Allow browser storage and try again; the previous setting is unchanged."); }
  };
  return { ingest, completeDetails, metadataRunning, repairing, detailsProgress, detailsNotice, stopDetails: () => { stopRequested.current = true; }, pending, jobs: gallery.automationJobs, processing: drafting || metadataRunning, paused, togglePaused, error, retry: () => setError(""), generatedPosts: posts.filter(post => post.tags.some(tag => tag.startsWith("automation-batch:"))) };
}
const AutomationContext = createContext<ReturnType<typeof useAutomationState> | null>(null);
export function GalleryAutomationProvider({ children }: { children: ReactNode }) {
  return <AutomationContext.Provider value={useAutomationState()}>{children}</AutomationContext.Provider>;
}
export function useGalleryAutomation() {
  const value = useContext(AutomationContext);
  if (!value) throw new Error("GalleryAutomationProvider is required");
  return value;
}
