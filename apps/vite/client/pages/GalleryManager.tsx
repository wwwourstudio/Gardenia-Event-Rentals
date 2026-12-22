import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { cn } from "@vibe/ui";
import { ArrowDown, ArrowLeft, ArrowUp, ArrowUpRight, FolderOpen, HardDrive, Images, Plus, Search, Trash2, X } from "lucide-react";
import { GalleryAlbumEditor } from "../components/dashboard/GalleryAlbumEditor";
import { GalleryPhotoWorkspace } from "../components/dashboard/GalleryPhotoWorkspace";
import { GalleryAutomationPanel } from "../components/dashboard/GalleryAutomationPanel";
import { StudioPagination } from "../components/dashboard/StudioPagination";
import { galleryCover, galleryPhotos, useGallery, type GalleryAlbum } from "../lib/gallery-store";
import { mergeAlbumEdit, validateAlbumPublication, visibleGalleryPhotoCount } from "../lib/gallery-editing";
import { photographSource } from "../lib/photograph-key";
import { confirmAction } from "../components/ConfirmDialog";

export default function GalleryManager() {
  const { albums, entries, publicAlbums, categories, loading, saving, error, commitLibrary } = useGallery();
  const [params, setParams] = useSearchParams();
  const activeSnapshot = useRef<GalleryAlbum | undefined>();
  const savedActive = albums.find(album => album.id === params.get("gallery") || album.legacyIds?.includes(params.get("gallery") || ""));
  if (savedActive) activeSnapshot.current = savedActive;
  const active = savedActive || (activeSnapshot.current && (activeSnapshot.current.id === params.get("gallery") || activeSnapshot.current.legacyIds?.includes(params.get("gallery") || "")) ? activeSnapshot.current : undefined);
  const [creating, setCreating] = useState<GalleryAlbum | null>(null);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(9);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [metadataDirty, setMetadataDirty] = useState(false);
  const [photoDirty, setPhotoDirty] = useState(false);
  const [uploadDirty, setUploadDirty] = useState(false);
  const [notice, setNotice] = useState("");
  const [actionError, setActionError] = useState("");
  const dirty = metadataDirty || photoDirty || uploadDirty;
  const blocked = loading || saving || !!error;
  const filtered = albums.filter(album => (!category || album.category === category) && (status === "all" || publicAlbums.some(value => value.id === album.id) === (status === "visible")) && `${album.title} ${album.category} ${album.description}`.toLowerCase().includes(query.toLowerCase().trim()));
  const filteredMode = !!query.trim() || !!category || status !== "all";
  const currentPage = Math.min(page, Math.max(1, Math.ceil(filtered.length / pageSize)));
  const visibleAlbums = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  useEffect(() => { setPage(1); }, [query, category, status, pageSize]);
  const showUpload = () => {
    setUploadOpen(true);
    requestAnimationFrame(() => {
      const summary = document.getElementById("gallery-upload-summary");
      summary?.scrollIntoView({ block: "start" });
      summary?.focus({ preventScroll: true });
    });
  };

  useEffect(() => {
    if (!dirty) return;
    let bypassed = false;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ""; };
    const guard = (event: MouseEvent) => {
      if (bypassed || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const anchor = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[href]") : null;
      if (!anchor || anchor.target === "_blank" || anchor.hasAttribute("download")) return;
      const target = new URL(anchor.href);
      if (target.pathname === location.pathname && target.search === location.search) return;
      event.preventDefault(); event.stopImmediatePropagation();
      void confirmAction({ title: "Discard unsaved changes?", message: "Discard unsaved gallery or photograph changes?", confirmLabel: "Discard changes", cancelLabel: "Stay here", destructive: true }).then((ok) => {
        if (!ok) return;
        bypassed = true;
        if (target.origin === location.origin) {
          window.history.pushState({}, "", `${target.pathname}${target.search}${target.hash}`);
          window.dispatchEvent(new PopStateEvent("popstate"));
        } else {
          window.location.assign(target.href);
        }
        window.setTimeout(() => { bypassed = false; }, 0);
      });
    };
    window.addEventListener("beforeunload", warn); document.addEventListener("click", guard, true);
    return () => { window.removeEventListener("beforeunload", warn); document.removeEventListener("click", guard, true); };
  }, [dirty]);
  const canLeave = () => !dirty ? Promise.resolve(true) : confirmAction({ title: "Discard unsaved changes?", message: "Discard unsaved gallery or photograph changes?", confirmLabel: "Discard changes", cancelLabel: "Stay here", destructive: true });
  const open = async (id?: string) => {
    if (blocked || !(await canLeave())) return;
    setMetadataDirty(false); setPhotoDirty(false); setUploadDirty(false); setUploadOpen(false); setCreating(null); setActionError(""); setNotice("");
    setParams(previous => { const next = new URLSearchParams(previous); if (id) next.set("gallery", id); else next.delete("gallery"); return next; });
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  };
  const create = async () => {
    if (blocked || !(await canLeave())) return;
    setMetadataDirty(false); setPhotoDirty(false); setUploadDirty(false); setUploadOpen(false); setActionError(""); setNotice("");
    setCreating({ id: crypto.randomUUID(), title: "", category: "Weddings", description: "", coverId: "", published: false });
  };
  const saveAlbum = async (album: GalleryAlbum, baseline: GalleryAlbum) => {
    let saved = album;
    await commitLibrary(current => {
      const latest = current.albums.find(value => value.id === album.id);
      if (creating && latest) throw new Error("This gallery already exists. Return to the library before creating another.");
      if (!creating && !latest) throw new Error("This gallery no longer exists. Return to all galleries and reload.");
      saved = latest ? mergeAlbumEdit(latest, album, baseline) : album;
      if (current.albums.some(value => value.id !== saved.id && value.title.trim().toLowerCase() === saved.title.toLowerCase())) throw new Error("Another gallery already uses that name. Choose a distinct name so visitors can tell them apart.");
      validateAlbumPublication(saved, current.entries);
      return { ...current, albums: creating ? [...current.albums, saved] : current.albums.map(value => value.id === saved.id ? saved : value) };
    });
    setMetadataDirty(false);
    if (creating) { setCreating(null); setParams({ gallery: album.id }); setNotice("Gallery created. Upload its photos below, choose a cover, then make it visible when you’re ready."); }
    return saved;
  };
  const reorder = async (id: string, direction: number) => {
    if (blocked || filteredMode) return;
    setActionError("");
    try {
      await commitLibrary(current => {
        const next = [...current.albums]; const index = next.findIndex(value => value.id === id); const to = index + direction;
        if (index < 0 || to < 0 || to >= next.length) return current;
        [next[index], next[to]] = [next[to], next[index]];
        return { ...current, albums: next };
      });
      setNotice("Gallery order saved. The public page follows this order.");
    } catch (failure) { setActionError(failure instanceof Error ? failure.message : "Gallery order could not be saved."); }
  };
  const removeAlbum = async () => {
    if (!active || blocked) return;
    const count = galleryPhotos(active, entries).length;
    if (!(await confirmAction({ title: "Delete gallery?", message: `Permanently delete “${active.title}” and all ${count} of its photos from this browser? This cannot be undone.${dirty ? " Unsaved edits or prepared uploads will also be discarded." : ""}`, confirmLabel: "Delete gallery", destructive: true }))) return;
    setActionError("");
    try {
      await commitLibrary(current => {
        const latest = current.albums.find(album => album.id === active.id);
        const previousPhotos = galleryPhotos(active, entries);
        const latestPhotos = current.entries.filter(photo => photo.galleryId === active.id);
        if (!latest || JSON.stringify(latest) !== JSON.stringify(active) || JSON.stringify(latestPhotos) !== JSON.stringify(previousPhotos)) throw new Error("This gallery changed after you opened it. Review the updated gallery before deleting; nothing was removed.");
        return { ...current, albums: current.albums.filter(album => album.id !== active.id), entries: current.entries.filter(photo => photo.galleryId !== active.id) };
      });
      setMetadataDirty(false); setPhotoDirty(false); setParams({}); setNotice("Gallery and its photos deleted. Your other galleries are unchanged.");
    } catch (failure) { setActionError(failure instanceof Error ? failure.message : "This gallery could not be deleted. Nothing was removed."); }
  };
  const reset = () => { setQuery(""); setCategory(""); setStatus("all"); };

  return <main id="owner-main" className="owner-page min-h-screen bg-muted/30 px-ds-md py-ds-xl font-body text-foreground sm:px-ds-lg lg:p-ds-2xl">
    <div className="flex w-full min-w-0 flex-col gap-ds-xl">
      {(active || creating) && <button type="button" disabled={blocked} onClick={() => { void open(); }} className="type-label inline-flex min-h-11 self-start items-center gap-ds-sm text-muted-foreground hover:text-foreground"><ArrowLeft size={16} aria-hidden="true" />All galleries</button>}
      <header className="owner-page-header flex flex-wrap items-end justify-between gap-ds-lg">
        <div className="min-w-0"><p className="type-caption mb-ds-md flex items-center gap-ds-sm text-muted-foreground"><Images size={16} strokeWidth={1.4} aria-hidden="true" />COLLECTION & CONTENT / GALLERIES</p><h1 className="owner-page-title break-words">{creating ? "New gallery" : active ? active.title : "Galleries"}</h1><p className="type-body mt-ds-sm max-w-3xl text-muted-foreground">{active ? "Manage this gallery’s cover, description and photos. Preview your changes before sharing." : "Organize your portfolio by occasion or collection. Manage covers, photos and visibility in one place."}</p></div>
        <div className="owner-actions flex flex-wrap gap-ds-sm"><Link to="/dashboard/website" className="ds-button ds-button-secondary min-h-12 bg-card">Website & publishing</Link><Link to={active ? `/gallery/${active.id}?preview=1&studioPreview=1` : "/gallery?studioPreview=1"} target="_blank" rel="noopener noreferrer" className="ds-button ds-button-secondary min-h-12 gap-ds-sm bg-card">{active ? "Preview gallery" : "Preview saved galleries"}<ArrowUpRight size={16} aria-hidden="true" /></Link>{!active && !creating && <><button type="button" disabled={blocked} onClick={() => { void create(); }} className="ds-button ds-button-secondary min-h-12 gap-ds-sm"><Plus size={17} aria-hidden="true" />New gallery</button><button type="button" disabled={blocked} onClick={showUpload} aria-expanded={uploadOpen} aria-controls="gallery-upload-tools" className="ds-button ds-button-primary min-h-12 gap-ds-sm"><Images size={17} aria-hidden="true" />Upload photographs</button></>}</div>
      </header>
      <aside className="flex items-start gap-ds-md border border-border bg-secondary p-ds-lg" aria-label="Gallery storage information"><HardDrive size={20} strokeWidth={1.4} className="shrink-0 text-muted-foreground" aria-hidden="true" /><div><p className="type-label">Saved here. Connected to your website preview.</p><p className="type-caption mt-ds-xs max-w-5xl text-muted-foreground">Saved covers, descriptions, order and visibility update open Studio previews on this device. Use Website & publishing to prepare a public release for all visitors. Hidden collections and photos are excluded. Clearing site data removes browser-only edits.</p></div></aside>
      {error && <p role="alert" className="type-body border border-destructive bg-card p-ds-lg text-destructive">{error}</p>}
      {actionError && <p role="alert" className="type-body border border-destructive bg-card p-ds-lg text-destructive">{actionError}</p>}
      {!loading && !error && params.get("gallery") && !active && !creating && <section aria-label="Gallery link unavailable" className="flex flex-wrap items-center justify-between gap-ds-md border border-border bg-warning p-ds-lg"><p role="status" className="type-body max-w-2xl text-warning-foreground">This gallery link is not in this browser’s library. Your other galleries are listed below.</p><button type="button" onClick={() => { void open(); }} disabled={blocked} className="ds-button ds-button-secondary">Return to all galleries</button></section>}
      {active && !savedActive && <p role="alert" className="type-body border border-destructive bg-card p-ds-lg text-destructive">This gallery was removed in another tab. Edits in the open forms are retained here, but can’t be saved to a deleted gallery. Copy any text you need before returning to the library.</p>}
      {notice && <p role="status" className="type-body border border-border bg-success p-ds-lg text-success-foreground">{notice}</p>}
      {loading ? <p role="status" className="type-body py-ds-xl text-muted-foreground">Loading your galleries…</p> : creating ? <GalleryAlbumEditor key={creating.id} album={creating} entries={[]} categories={categories} disabled={blocked} creating onSave={saveAlbum} onDirtyChange={setMetadataDirty} /> : active ? <>
        <GalleryAlbumEditor key={active.id} album={active} entries={entries} categories={categories} disabled={blocked} onSave={saveAlbum} onDirtyChange={setMetadataDirty} />
        <GalleryPhotoWorkspace key={active.id} album={active} disabled={blocked} onDirtyChange={setPhotoDirty} />
        <div className="flex flex-wrap items-center justify-between gap-ds-md border-t border-border pt-ds-xl"><p className="type-caption max-w-xl text-muted-foreground">Deleting a gallery also deletes all of its photos. Move any photos you want to keep into another gallery first.</p><button type="button" disabled={blocked} onClick={() => { void removeAlbum(); }} className="ds-button ds-button-secondary min-h-11 gap-ds-sm border-destructive text-destructive"><Trash2 size={15} aria-hidden="true" />Delete this gallery</button></div>
      </> : <>
        <dl className="owner-gallery-metrics grid grid-cols-3 divide-x divide-border border-y border-border bg-card">
          <div className="p-ds-md sm:p-ds-lg"><dt className="type-caption text-muted-foreground">Total galleries</dt><dd className="owner-metric mt-ds-sm tabular-nums">{String(albums.length).padStart(2, "0")}</dd></div>
          <div className="p-ds-md sm:p-ds-lg"><dt className="type-caption text-muted-foreground">Visible in saved preview</dt><dd className="owner-metric mt-ds-sm tabular-nums">{String(publicAlbums.length).padStart(2, "0")}</dd></div>
          <div className="p-ds-md sm:p-ds-lg"><dt className="type-caption text-muted-foreground">Photos across galleries</dt><dd className="owner-metric mt-ds-sm tabular-nums">{String(entries.length).padStart(2, "0")}</dd></div>
        </dl>
        <details id="gallery-upload-tools" open={uploadOpen} onToggle={event => setUploadOpen(event.currentTarget.open)} className="border border-border bg-card">
          <summary id="gallery-upload-summary" className="type-label min-h-12 cursor-pointer p-ds-lg">Upload photographs & automatic details</summary>
          <div className="border-t border-border p-ds-md sm:p-ds-lg"><GalleryAutomationPanel disabled={blocked} onDirtyChange={setUploadDirty} /></div>
        </details>
        <section aria-label="Find a gallery" className="owner-gallery-filters grid gap-ds-lg border border-border bg-card p-ds-lg lg:grid-cols-12">
          <div className="ds-field lg:col-span-6"><label htmlFor="owner-gallery-search" className="ds-field-label">Search galleries</label><div className="relative"><Search size={17} className="pointer-events-none absolute left-ds-md top-1/2 -translate-y-1/2 text-muted-foreground" aria-hidden="true" /><input id="owner-gallery-search" type="search" className="ds-input min-h-12 w-full pl-ds-2xl" placeholder="Search gallery names, categories or descriptions" value={query} onChange={event => setQuery(event.target.value)} /></div></div>
          <div className="ds-field lg:col-span-3"><label htmlFor="owner-gallery-category" className="ds-field-label">Category</label><select id="owner-gallery-category" className="ds-input min-h-12" value={category} onChange={event => setCategory(event.target.value)}><option value="">All categories</option>{categories.map((name, index) => <option key={name} value={name}>{name}</option>)}</select></div>
          <div className="ds-field lg:col-span-3"><label htmlFor="owner-gallery-visibility" className="ds-field-label">Visibility</label><select id="owner-gallery-visibility" className="ds-input min-h-12" value={status} onChange={event => setStatus(event.target.value)}><option value="all">All galleries</option><option value="visible">Visible galleries</option><option value="hidden">Draft / empty galleries</option></select></div>
        </section>
        <div className="flex flex-wrap items-center justify-between gap-ds-md"><div><h2 id="gallery-library-heading" tabIndex={-1} className="type-label text-xl focus-visible:outline-2 focus-visible:outline-ring">Gallery library</h2><p role="status" className="type-caption mt-ds-xs text-muted-foreground">{`${filtered.length} of ${albums.length} galleries · Open a gallery to manage its photos`}</p></div>{filteredMode && <button type="button" onClick={reset} className="type-label inline-flex min-h-11 items-center gap-ds-sm"><X size={15} aria-hidden="true" />Clear filters</button>}</div>
        {!filtered.length && <section className="border border-dashed border-border bg-card p-ds-2xl text-center"><FolderOpen size={32} strokeWidth={1} className="mx-auto text-muted-foreground" aria-hidden="true" /><h2 className="type-body mt-ds-lg font-semibold">{albums.length ? "No matching galleries" : "A new home for your occasions"}</h2><p className="type-body mt-ds-sm text-muted-foreground">{albums.length ? "Try a different name, category or visibility filter." : "Create your first gallery, then add its cover and photos."}</p><button type="button" disabled={blocked} onClick={albums.length ? reset : () => { void create(); }} className="ds-button ds-button-primary mt-ds-lg min-h-12">{albums.length ? "Clear filters" : "Create your first gallery"}</button></section>}
        <section aria-label="Your galleries" className="owner-gallery-library grid gap-ds-xl md:grid-cols-2 2xl:grid-cols-3">
          {visibleAlbums.map((album, index) => {
            const photos = galleryPhotos(album, entries).map(photo => ({ ...photo, image: photographSource(photo.image) })); const cover = galleryCover(album, photos); const shown = publicAlbums.some(item => item.id === album.id); const previews = photos.filter(item => item.id !== cover?.id).slice(0, 3);
            const visibilityLabel = shown ? "Visible in preview" : album.published ? "Needs more photos" : "Draft gallery";
            const visibleCount = visibleGalleryPhotoCount(album.id, entries);
            const position = albums.findIndex(item => item.id === album.id);
            return <article key={album.id} className={cn("min-w-0 overflow-hidden border border-border bg-card", album.className)}>
              <button type="button" disabled={blocked} onClick={() => { void open(album.id); }} className="flex aspect-[16/10] w-full items-center justify-center overflow-hidden bg-muted focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2" aria-label={`Manage ${album.title}`}>{cover ? <img key={cover.image} src={cover.image} alt={cover.alt || album.title} loading="lazy" className="h-full w-full object-cover" onError={event => { event.currentTarget.hidden = true; }} /> : <FolderOpen size={36} strokeWidth={1} className="text-muted-foreground" aria-hidden="true" />}</button>
              <div className="grid grid-cols-3 gap-ds-xs border-b border-border bg-background p-ds-xs" aria-hidden="true">{previews.length ? previews.map((photo, photoIndex) => <div key={photo.id} className="aspect-[3/1] overflow-hidden bg-muted"><img src={photo.image} alt="" loading="lazy" className="h-full w-full object-cover" onError={event => { event.currentTarget.hidden = true; }} /></div>) : <p className="type-caption col-span-3 px-ds-sm py-ds-sm text-muted-foreground">Add photos inside this gallery</p>}</div>
              <div className="p-ds-lg">
                <div className="flex flex-wrap items-center justify-between gap-ds-sm"><span className="type-caption text-muted-foreground">{album.category}</span><span data-visible={shown} className="type-caption bg-secondary px-ds-sm py-ds-xs text-secondary-foreground data-[visible=true]:bg-success data-[visible=true]:text-success-foreground">{visibilityLabel}</span></div>
                <h3 className="type-body mt-ds-md break-words font-semibold">{album.title}</h3>
                <p className="type-caption mt-ds-sm text-muted-foreground">{`${photos.length} photos · ${visibleCount} distinct photos marked visible`}</p>
                {album.published && !shown && <p className="type-body mt-ds-sm text-muted-foreground">Add or show more photographs: the public preview needs ten gallery images plus a separate cover.</p>}
                <p className="type-body mt-ds-md line-clamp-2 text-muted-foreground">{album.description || "Add a description to introduce this gallery."}</p>
                <div className="mt-ds-xl flex flex-wrap items-center justify-between gap-ds-sm border-t border-border pt-ds-lg"><button type="button" disabled={blocked} onClick={() => { void open(album.id); }} className="ds-button ds-button-primary min-h-12 gap-ds-sm">Manage gallery<ArrowUpRight size={15} aria-hidden="true" /></button><div className="flex gap-ds-xs"><button type="button" disabled={blocked || filteredMode || position === 0} onClick={() => { void reorder(album.id, -1); }} className="ds-button ds-button-secondary size-11 p-0" aria-label={`Move ${album.title} earlier`} title="Move gallery earlier"><ArrowUp size={15} aria-hidden="true" /></button><button type="button" disabled={blocked || filteredMode || position === albums.length - 1} onClick={() => { void reorder(album.id, 1); }} className="ds-button ds-button-secondary size-11 p-0" aria-label={`Move ${album.title} later`} title="Move gallery later"><ArrowDown size={15} aria-hidden="true" /></button></div></div>
              </div>
            </article>;
          })}
        </section>
        {filtered.length > 0 && <div className="border border-border"><StudioPagination label="Gallery library pages" noun="galleries" total={filtered.length} page={currentPage} pageSize={pageSize} sizes={[9, 18, 36]} onPage={setPage} onPageSize={setPageSize} focusTarget="gallery-library-heading" /></div>}
      </>}
    </div>
  </main>;
}
