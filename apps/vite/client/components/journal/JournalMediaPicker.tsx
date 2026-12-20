import { useEffect, useRef, useState } from "react";
import { Check, ChevronLeft, ChevronRight, ImagePlus, Upload } from "lucide-react";
import { useJournal } from "../../lib/journal-store";
import { photographSource } from "../../lib/photograph-key";
import type { JournalMedia } from "../../lib/journal-types";
import { JournalDialog } from "./JournalDialog";

async function imageData(file: File): Promise<string> {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) throw new Error("Choose a JPG, PNG, or WebP image.");
  if (file.size > 10 * 1024 * 1024) throw new Error("Choose an image smaller than 10 MB.");
  const url = URL.createObjectURL(file);
  try {
    const image = new window.Image(); image.src = url; await image.decode();
    if (!image.width || !image.height) throw new Error("This image has no readable dimensions. Choose another file.");
    const scale = Math.min(1, 1600 / Math.max(image.width, image.height));
    const canvas = document.createElement("canvas"); canvas.width = Math.max(1, Math.round(image.width * scale)); canvas.height = Math.max(1, Math.round(image.height * scale));
    const context = canvas.getContext("2d"); if (!context) throw new Error("Image processing is unavailable in this browser.");
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/webp", 0.8);
  } finally { URL.revokeObjectURL(url); }
}

export function JournalMediaPicker({ onClose, onSelect }: { onClose: () => void; onSelect: (media: JournalMedia, caption: string) => void }) {
  const { media, addMedia, removeMedia } = useJournal();
  const [selected, setSelected] = useState<JournalMedia | null>(null);
  const [alt, setAlt] = useState(""); const [caption, setCaption] = useState("");
  const [query, setQuery] = useState(""); const [busy, setBusy] = useState(false); const [error, setError] = useState("");
  const [removing, setRemoving] = useState(false);
  const [unavailable, setUnavailable] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const input = useRef<HTMLInputElement>(null);
  const uploading = useRef(false);
  const mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  const matches = media.filter(item => `${item.name} ${item.alt}`.toLowerCase().includes(query.trim().toLowerCase()));
  const pageCount = Math.max(1, Math.ceil(matches.length / 24));
  const currentPage = Math.min(page, pageCount);
  const visible = matches.slice((currentPage - 1) * 24, currentPage * 24);
  const selectedAvailable = !!selected && media.some(item => item.id === selected.id) && !unavailable.includes(selected.src);
  const choose = (item: JournalMedia) => { setSelected(item); setAlt(item.alt); setCaption(""); setError(""); setRemoving(false); };
  const upload = async (file?: File) => {
    if (!file || uploading.current) return;
    uploading.current = true; setBusy(true); setError("");
    try {
      const src = await imageData(file);
      if (!mounted.current) return;
      const item = { id: crypto.randomUUID(), src, name: file.name, alt: "" };
      if (!addMedia(item)) throw new Error("Not enough browser storage. Export your posts or choose an existing image.");
      setQuery(""); setPage(1); choose(item);
    } catch (failure) {
      if (mounted.current) setError(failure instanceof Error ? failure.message : "This image could not be opened.");
    } finally { uploading.current = false; if (mounted.current) setBusy(false); }
  };
  const fail = (src: string) => setUnavailable(previous => previous.includes(src) ? previous : [...previous, src]);
  const insert = () => {
    if (!selected || !selectedAvailable || uploading.current) return;
    if (!alt.trim()) { setError("Add alternative text before inserting this image."); document.getElementById("journal-media-alt")?.focus(); return; }
    const item = { ...selected, src: photographSource(selected.src), alt: alt.trim() };
    if (!addMedia(item)) { setError("Image details could not be saved. Your selection and description are kept here; free browser storage and retry."); return; }
    onSelect(item, caption.trim());
  };

  return <JournalDialog title="Media library" onClose={onClose} wide actions={<>
    <button type="button" onClick={onClose} className="ds-button ds-button-secondary min-h-12">Cancel</button>
    <button type="button" disabled={!selectedAvailable || busy} onClick={insert} className="ds-button ds-button-primary min-h-12">Use this image</button>
  </>}>
    <div className="grid gap-ds-xl p-ds-lg lg:grid-cols-[minmax(0,1fr)_280px] lg:p-ds-xl">
      <div className="min-w-0">
        <div className="mb-ds-lg flex flex-wrap items-end justify-between gap-ds-md">
          <label className="ds-field min-w-0 flex-1"><span className="ds-field-label">Search media</span><input type="search" className="ds-input min-h-12 w-full" placeholder="Name or description" value={query} onChange={event => { setQuery(event.target.value); setPage(1); }} /></label>
          <button type="button" disabled={busy} aria-busy={busy} onClick={() => input.current?.click()} className="ds-button ds-button-secondary min-h-12"><Upload size={16} aria-hidden="true" /><span>{busy ? "Processing…" : "Upload image"}</span></button>
          <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" aria-label="Upload a journal photograph" disabled={busy} onChange={event => { void upload(event.target.files?.[0]); event.target.value = ""; }} />
        </div>
        <p className="type-caption mb-ds-md text-muted-foreground">JPG, PNG, WebP · Up to 10 MB. Uploads are optimized and stored in this browser.</p>
        <div className="grid grid-cols-2 gap-ds-md sm:grid-cols-3">
          {visible.map((item, index) => <button key={item.id} data-media-id={item.id} type="button" aria-pressed={selected?.id === item.id} disabled={busy || unavailable.includes(item.src)} onClick={() => choose(item)} className="group relative min-w-0 border-2 border-transparent bg-secondary p-ds-xs text-left aria-pressed:border-primary disabled:cursor-not-allowed">
            <div className="relative aspect-square overflow-hidden bg-secondary">
              <ImagePlus size={24} aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-muted-foreground" />
              <img src={photographSource(item.src)} alt={item.alt || item.name} loading="lazy" className="relative h-full w-full bg-secondary object-cover" onError={event => { event.currentTarget.hidden = true; fail(item.src); }} />
            </div>
            <span className="type-caption mt-ds-sm block truncate">{item.name}</span>
            {unavailable.includes(item.src) && <span className="type-caption block text-destructive">Image unavailable</span>}
            <Check className="pointer-events-none absolute right-ds-sm top-ds-sm bg-background text-foreground opacity-0 group-aria-pressed:opacity-100" size={22} aria-hidden="true" />
          </button>)}
        </div>
        {!matches.length && <p className="type-body py-ds-xl text-muted-foreground">{media.length ? "No images match your search. Try another name or clear the search." : "Your library is empty. Upload a photograph to begin."}</p>}
        <div className="mt-ds-lg flex flex-wrap items-center justify-between gap-ds-sm border-t border-border pt-ds-md">
          <p role="status" className="type-caption text-muted-foreground">{matches.length ? `${(currentPage - 1) * 24 + 1}–${Math.min(currentPage * 24, matches.length)} of ${matches.length} images` : "0 images"}</p>
          {pageCount > 1 && <nav aria-label="Media library pages" className="flex items-center gap-ds-sm">
            <button type="button" disabled={currentPage === 1 || busy} onClick={() => setPage(currentPage - 1)} aria-label="Previous media page" className="ds-button ds-button-secondary min-h-12 min-w-12 p-ds-sm"><ChevronLeft size={18} aria-hidden="true" /></button>
            <span className="type-caption tabular-nums">{`${currentPage} / ${pageCount}`}</span>
            <button type="button" disabled={currentPage === pageCount || busy} onClick={() => setPage(currentPage + 1)} aria-label="Next media page" className="ds-button ds-button-secondary min-h-12 min-w-12 p-ds-sm"><ChevronRight size={18} aria-hidden="true" /></button>
          </nav>}
        </div>
      </div>
      <div className="min-w-0 space-y-ds-lg border-t border-border pt-ds-lg lg:border-l lg:border-t-0 lg:pl-ds-xl lg:pt-0">
        <h3 className="type-label">Image details</h3>
        <div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden bg-secondary">
          <ImagePlus size={28} strokeWidth={1} aria-hidden="true" className="pointer-events-none absolute" />
          {selected && <img key={selected.src} src={photographSource(selected.src)} alt={alt} className="relative h-full w-full bg-secondary object-cover" onError={event => { event.currentTarget.hidden = true; fail(selected.src); }} />}
        </div>
        {selected && !selectedAvailable && <p role="status" className="type-caption text-destructive">This image is unavailable or was removed from the library. Choose another image or upload a replacement.</p>}
        <label className="ds-field"><span className="ds-field-label">Alternative text</span><textarea id="journal-media-alt" className="ds-input min-h-24 w-full" value={alt} onChange={event => { setAlt(event.target.value); setError(""); }} placeholder="Describe what is in the image" /></label>
        <label className="ds-field"><span className="ds-field-label">Caption (optional)</span><input className="ds-input min-h-12 w-full" value={caption} onChange={event => setCaption(event.target.value)} /></label>
        <p className="type-caption text-muted-foreground">Use only photography you own or have permission to publish.</p>
        {selected && <div>
          <button type="button" disabled={busy} onClick={() => {
            if (!removing) { setRemoving(true); return; }
            if (removeMedia(selected.id)) { setSelected(null); setAlt(""); setCaption(""); setRemoving(false); setError(""); }
            else setError("This image could not be removed. Browser storage may be unavailable.");
          }} className="type-caption min-h-12 text-destructive underline underline-offset-4">{removing ? "Confirm removal from library" : "Remove from library"}</button>
          {removing && <><p className="type-caption text-muted-foreground">Images already used in stories are kept there.</p><button type="button" onClick={() => setRemoving(false)} className="type-label min-h-12 underline underline-offset-4">Keep in library</button></>}
        </div>}
        {error && <p role="alert" className="type-body text-destructive">{error}</p>}
      </div>
    </div>
  </JournalDialog>;
}
