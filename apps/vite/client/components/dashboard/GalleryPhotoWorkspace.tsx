import { useEffect, useRef, useState } from "react";
import { cn } from "@vibe/ui";
import { ArrowDown, ArrowUp, Check, Image, Pencil, Search } from "lucide-react";
import { GalleryUpload } from "./GalleryUpload";
import { GalleryItemEditor } from "./GalleryItemEditor";
import { GalleryMetadataTools } from "./GalleryMetadataTools";
import { StudioPagination } from "./StudioPagination";
import { galleryPhotos, useGallery, type GalleryAlbum, type GalleryEntry } from "../../lib/gallery-store";
import { useGalleryAutomation } from "../../lib/gallery-automation-context";
import { galleryVisibilityImpact, mergePhotoEdit, photoEditFields, visibleGalleryPhotoCount } from "../../lib/gallery-editing";
import { MIN_GALLERY_LIBRARY_PHOTOS, photographKey, photographSource } from "../../lib/photograph-key";
import { confirmAction } from "../ConfirmDialog";

type Props = { album: GalleryAlbum; disabled: boolean; onDirtyChange: (dirty: boolean) => void };

export function GalleryPhotoWorkspace({ album, disabled, onDirtyChange }: Props) {
  const { entries, albums, categories, commit, commitLibrary } = useGallery();
  const automation = useGalleryAutomation();
  const photos = galleryPhotos(album, entries);
  const visibleCount = visibleGalleryPhotoCount(album.id, entries);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [uploadDirty, setUploadDirty] = useState(false);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(24);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const anchor = useRef<HTMLDivElement>(null);
  const selectedSnapshot = useRef<GalleryEntry | undefined>();
  const selected = photos.find(item => item.id === selectedId) || (selectedSnapshot.current?.id === selectedId ? selectedSnapshot.current : undefined);
  if (selected) selectedSnapshot.current = selected;
  const filtered = photos.filter(item => `${item.title} ${item.note} ${item.alt} ${item.automation?.tags?.join(" ") || ""}`.toLowerCase().includes(query.toLowerCase().trim()) && (status === "all" || item.published === (status === "visible")));
  const currentPage = Math.min(page, Math.max(1, Math.ceil(filtered.length / pageSize)));
  const visiblePhotos = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  useEffect(() => { setPage(1); }, [query, status, pageSize]);
  const reorderEnabled = !disabled && !query.trim() && status === "all";
  useEffect(() => { onDirtyChange(dirty || uploadDirty); return () => onDirtyChange(false); }, [dirty, uploadDirty, onDirtyChange]);
  const select = async (id: string | null) => {
    if (disabled || (dirty && !(await confirmAction({ title: "Discard photograph changes?", message: "Discard unsaved photograph changes?", confirmLabel: "Discard changes", cancelLabel: "Keep editing", destructive: true })))) return;
    setDirty(false); setSelectedId(id);
    if (id) requestAnimationFrame(() => { anchor.current?.focus({ preventScroll: true }); if (window.matchMedia("(max-width: 1279px)").matches) anchor.current?.scrollIntoView({ block: "start" }); });
  };
  const upload = async (items: GalleryEntry[], onProgress?: (message: string) => void) => {
    const result = await automation.ingest(items, { destinationId: album.id, onProgress });
    setNotice(`${result.added} photos saved with automatic details in “${album.title}” · ${result.duplicates} duplicates skipped. ${result.needsReview ? `${result.needsReview} used filename or collection suggestions because visual descriptions were unavailable; review or retry below. ` : ""}${result.added ? "A caption-led blog draft is queued; photos remain hidden until you show them." : "Your existing photos and blog drafts are unchanged."}`);
    setQuery(""); setStatus("all");
  };
  const save = async (item: GalleryEntry, baseline: GalleryEntry) => {
    const impacted = galleryVisibilityImpact(albums, entries, entries.map(photo => photo.id === item.id ? item : photo));
    if (impacted.length && !(await confirmAction({ title: "Hide gallery from preview?", message: `This change leaves “${impacted.map(value => value.title).join("”, “")}” below ten gallery photos plus its separate cover. It will no longer appear in the public gallery preview until enough photos are visible. Continue?`, confirmLabel: "Continue saving" }))) throw new Error("Change not saved. Your photo edits are retained.");
    let saved = item;
    await commitLibrary(current => {
      const latest = current.entries.find(photo => photo.id === item.id);
      if (!latest) throw new Error("This photo was removed. Reload the gallery before trying again.");
      saved = mergePhotoEdit(latest, item, baseline);
      if (!current.albums.some(value => value.id === saved.galleryId)) throw new Error("The destination gallery no longer exists. Choose another gallery; your edits are retained.");
      if (saved.published && !saved.alt.trim()) throw new Error("Add an image description before showing this photograph.");
      if (current.entries.some(photo => photo.id !== saved.id && photographKey(photo.image) === photographKey(saved.image))) throw new Error("This image already belongs to another photo in your library. Choose a different image so photographs stay unique.");
      const nextEntries = current.entries.map(photo => photo.id === item.id ? saved : photo);
      if (galleryVisibilityImpact(current.albums, current.entries, nextEntries).some(value => !impacted.some(approved => approved.id === value.id))) throw new Error("Gallery photo counts changed. Review the latest visibility before saving again.");
      return { ...current, entries: nextEntries, albums: current.albums.map(value => value.coverId === item.id && (saved.galleryId !== value.id || !saved.published) ? { ...value, coverId: "" } : value) };
    });
    if (saved.galleryId !== album.id) { setSelectedId(null); setDirty(false); setNotice("Photograph moved to its new gallery in this browser. Publish a new website release to share the change."); }
    return saved;
  };
  const remove = async (item: GalleryEntry) => {
    const impacted = galleryVisibilityImpact(albums, entries, entries.filter(photo => photo.id !== item.id));
    if (!(await confirmAction({ title: "Remove photograph?", message: `Permanently remove “${item.title}” from this gallery? This cannot be undone.${impacted.length ? " This leaves the gallery below ten photographs plus a separate cover, so it will disappear from the public preview until more photos are visible." : ""}`, confirmLabel: "Remove photo", destructive: true }))) return;
    await commitLibrary(current => {
      const latest = current.entries.find(photo => photo.id === item.id);
      if (!latest || photoEditFields.some(key => latest[key] !== item[key])) throw new Error("This photograph changed or moved. Review its saved version before deleting; nothing was removed.");
      const nextEntries = current.entries.filter(photo => photo.id !== item.id);
      if (galleryVisibilityImpact(current.albums, current.entries, nextEntries).some(value => !impacted.some(approved => approved.id === value.id))) throw new Error("Gallery photo counts changed. Review the latest gallery before deleting.");
      return { ...current, entries: nextEntries, albums: current.albums.map(value => value.coverId === item.id ? { ...value, coverId: "" } : value) };
    });
    setSelectedId(null); setDirty(false); setNotice("Photo removed. The gallery and its other photos are unchanged.");
  };
  const action = async (operation: () => Promise<void>, message: string) => {
    setError(""); setNotice("");
    try { await operation(); setNotice(message); }
    catch (failure) { setError(failure instanceof Error ? failure.message : "This change could not be saved. Try again."); }
  };
  const setCover = (photo: GalleryEntry) => {
    void action(() => commitLibrary(current => {
      const latestAlbum = current.albums.find(value => value.id === album.id);
      const latestPhoto = current.entries.find(value => value.id === photo.id && value.galleryId === album.id);
      if (!latestAlbum || !latestPhoto || (latestAlbum.published && !latestPhoto.published)) throw new Error("This gallery or photo changed. Choose a visible photo still in this gallery.");
      if (latestAlbum.coverId !== album.coverId && latestAlbum.coverId !== photo.id) throw new Error("The cover was changed elsewhere. Review it before choosing another.");
      return { ...current, albums: current.albums.map(value => value.id === album.id ? { ...value, coverId: photo.id } : value) };
    }), "Gallery cover saved for this browser’s preview. Publish a website release to share the change.");
  };
  const reorder = (id: string, direction: number) => {
    const index = photos.findIndex(photo => photo.id === id); const target = photos[index + direction];
    if (!target || !reorderEnabled) return;
    void action(() => commit(current => {
      const next = [...current]; const from = next.findIndex(photo => photo.id === id); const to = next.findIndex(photo => photo.id === target.id);
      if (from < 0 || to < 0 || next[from].galleryId !== album.id || next[to].galleryId !== album.id) throw new Error("The photo order changed. Reload and try again.");
      [next[from], next[to]] = [next[to], next[from]]; return next;
    }), "Photo order saved within this gallery.");
  };
  const showReady = () => {
    if (dirty) { setError("Save or close the photograph editor before changing visibility in bulk."); return; }
    const ready = photos.filter(item => !item.published && item.alt.trim() && item.automation?.detailsState !== "context");
    if (!ready.length) { setError("Generate or review the image descriptions first. Collection-only fallback descriptions need editing before bulk visibility can be enabled."); return; }
    const ids = new Set(ready.map(item => item.id));
    void action(() => commit(current => {
      if (ready.some(photo => { const latest = current.find(value => value.id === photo.id); return !latest || photoEditFields.some(key => latest[key] !== photo[key]); })) throw new Error("Some photographs changed while you were reviewing. Check the updated list before changing visibility in bulk.");
      return current.map(item => ids.has(item.id) ? { ...item, published: true } : item);
    }), `${ready.length} described photos are now marked visible in this browser. Photos needing descriptions remain hidden. The gallery also needs ten distinct photographs and a separate cover; publish a website release to share changes.`);
  };
  return <section aria-labelledby="gallery-photos-heading" className="flex min-w-0 flex-col gap-ds-xl">
    <GalleryUpload galleryTitle={album.title} initialCategory={album.category} categories={categories} disabled={disabled || automation.processing} onUpload={upload} onDirtyChange={setUploadDirty} />
    <GalleryMetadataTools galleryId={album.id} disabled={disabled || dirty} />
    {album.published && visibleCount < MIN_GALLERY_LIBRARY_PHOTOS && <aside className="border border-border bg-warning p-ds-lg"><p role="status" className="type-body text-warning-foreground">{`This gallery is not listed in the public preview yet. Add or show ${MIN_GALLERY_LIBRARY_PHOTOS - visibleCount} more distinct photographs to provide ten gallery photos plus a separate directory cover. The visibility switch alone does not publish a website release.`}</p></aside>}
    <div className="flex flex-wrap items-end justify-between gap-ds-md"><div><h2 id="gallery-photos-heading" tabIndex={-1} className="type-body scroll-mt-ds-xl font-semibold focus-visible:outline-2 focus-visible:outline-ring">Photos in this gallery</h2><p className="type-caption mt-ds-xs text-muted-foreground">Use the arrows to arrange photos. Each gallery keeps its own photo order.</p></div><p className="type-caption text-muted-foreground">{`${photos.length} photos · ${photos.filter(photo => photo.published).length} marked visible`}</p></div>
    {notice && <p role="status" className="type-body border border-border bg-success p-ds-md text-success-foreground">{notice}</p>}
    {error && <p role="alert" className="type-body border border-destructive p-ds-md text-destructive">{error}</p>}
    <div className="grid min-w-0 items-start gap-ds-xl xl:grid-cols-12">
      <div className="min-w-0 xl:col-span-8">
        <div className="mb-ds-lg grid gap-ds-md border border-border bg-card p-ds-md sm:grid-cols-2">
          <div className="ds-field"><label htmlFor="gallery-photo-search" className="ds-field-label">Search photos</label><div className="relative"><Search size={16} className="pointer-events-none absolute left-ds-md top-1/2 -translate-y-1/2 text-muted-foreground" aria-hidden="true" /><input id="gallery-photo-search" type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search titles or captions" className="ds-input min-h-12 pl-ds-2xl" /></div></div>
          <div className="ds-field"><label htmlFor="gallery-photo-status" className="ds-field-label">Photo visibility</label><select id="gallery-photo-status" className="ds-input min-h-12" value={status} onChange={event => setStatus(event.target.value)}><option value="all">All photos</option><option value="visible">Visible photos</option><option value="hidden">Hidden photos</option></select></div>
          <button type="button" disabled={disabled} onClick={showReady} className="ds-button ds-button-secondary min-h-11 sm:col-span-2">Show all photos with descriptions</button>
        </div>
        {!filtered.length && <div className="border border-dashed border-border bg-card p-ds-2xl text-center"><Image size={28} strokeWidth={1} className="mx-auto text-muted-foreground" aria-hidden="true" /><h3 className="type-body mt-ds-lg font-semibold">{photos.length ? "No photos match these filters" : "Your gallery is ready for its first photos"}</h3><p className="type-body mt-ds-sm text-muted-foreground">{photos.length ? "Try another search or switch back to all photos." : "Choose images above to upload a whole set into this gallery."}</p>{!!photos.length && <button type="button" onClick={() => { setQuery(""); setStatus("all"); }} className="ds-button ds-button-secondary mt-ds-lg min-h-11">Clear photo filters</button>}</div>}
        <div className="grid gap-ds-lg sm:grid-cols-2 2xl:grid-cols-3">
          {visiblePhotos.map((photo, index) => <article key={photo.id} data-selected={selectedId === photo.id} className={cn("min-w-0 overflow-hidden border border-border bg-card data-[selected=true]:border-primary", photo.className)}>
            <button type="button" disabled={disabled} onClick={() => select(photo.id)} className="block aspect-[4/3] w-full overflow-hidden bg-muted focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2" aria-label={`Edit ${photo.title}`}><img key={photo.image} src={photographSource(photo.image)} alt={photo.alt || photo.title} loading="lazy" className="h-full w-full object-cover" onError={event => { event.currentTarget.hidden = true; }} /></button>
            <div className="p-ds-md"><div className="mb-ds-sm flex flex-wrap items-center justify-between gap-ds-xs"><span data-visible={photo.published} className="type-caption bg-secondary px-ds-sm py-ds-xs text-secondary-foreground data-[visible=true]:bg-success data-[visible=true]:text-success-foreground">{photo.published ? "Visible photo" : "Hidden photo"}</span>{album.coverId === photo.id && <span className="type-caption inline-flex items-center gap-ds-xs text-muted-foreground"><Check size={12} aria-hidden="true" />Cover</span>}</div><h3 className="type-label break-words">{photo.title}</h3>{photo.note && <p className="type-caption mt-ds-sm line-clamp-3 text-muted-foreground">{photo.note}</p>}{photo.automation && <p className="type-caption mt-ds-sm text-muted-foreground">{photo.automation.detailsIssue ? "Context-based suggestion · visual description needs review or retry." : photo.automation.detailsState === "vision" ? "Auto-written from the photograph · review before publishing." : photo.automation.basis === "review" ? "Automatic details need review." : photo.automation.basis === "owner" ? "Placed in your chosen collection." : photo.automation.basis === "filename" ? "Suggested from its filename · review before publishing." : photo.automation.basis === "metadata" ? "Suggested from its description · review before publishing." : "Imported from your original gallery."}</p>}{!photo.alt.trim() && <p className="type-caption mt-ds-sm text-muted-foreground">Needs an image description</p>}
              <div className="mt-ds-md flex flex-wrap gap-ds-sm"><button type="button" disabled={disabled} onClick={() => select(photo.id)} className="ds-button ds-button-secondary min-h-11 gap-ds-sm px-ds-sm"><Pencil size={14} aria-hidden="true" />Edit</button><button type="button" disabled={disabled || album.coverId === photo.id || (album.published && !photo.published)} onClick={() => setCover(photo)} className="ds-button ds-button-secondary min-h-11 px-ds-sm" title={album.published && !photo.published ? "Make this photo visible before using it as a public cover" : undefined}>Set as cover</button></div>
              <div className="mt-ds-md flex items-center justify-between gap-ds-sm border-t border-border pt-ds-sm"><span className="type-caption text-muted-foreground">{`Photo ${photos.findIndex(item => item.id === photo.id) + 1}`}</span><div className="flex gap-ds-xs"><button type="button" disabled={!reorderEnabled || (currentPage - 1) * pageSize + index === 0} onClick={() => reorder(photo.id, -1)} aria-label={`Move ${photo.title} earlier`} className="ds-button ds-button-secondary size-11 p-0"><ArrowUp size={15} aria-hidden="true" /></button><button type="button" disabled={!reorderEnabled || (currentPage - 1) * pageSize + index === filtered.length - 1} onClick={() => reorder(photo.id, 1)} aria-label={`Move ${photo.title} later`} className="ds-button ds-button-secondary size-11 p-0"><ArrowDown size={15} aria-hidden="true" /></button></div></div>
            </div>
          </article>)}
        </div>
        {filtered.length > 0 && <div className="mt-ds-lg border border-border"><StudioPagination label="Gallery photograph pages" noun="photos" total={filtered.length} page={currentPage} pageSize={pageSize} sizes={[24, 48, 96]} onPage={setPage} onPageSize={setPageSize} focusTarget="gallery-photos-heading" /></div>}
      </div>
      <div ref={anchor} tabIndex={-1} className="min-w-0 scroll-mt-ds-xl outline-none xl:col-span-4">
        {selected ? <GalleryItemEditor key={selected.id} entry={selected} categories={categories} albums={albums} disabled={disabled || automation.metadataRunning} onSave={save} onDelete={remove} onClose={() => select(null)} onDirtyChange={setDirty} /> : <aside className="border border-dashed border-border bg-card p-ds-xl"><h3 className="type-label">Photo details</h3><p className="type-body mt-ds-sm text-muted-foreground">Choose a photo to review its automatic title, image description, caption and search tags, change visibility, replace its image or move it to another gallery.</p></aside>}
      </div>
    </div>
  </section>;
}
