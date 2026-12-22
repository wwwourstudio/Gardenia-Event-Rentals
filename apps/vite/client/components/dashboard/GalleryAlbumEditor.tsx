import { useEffect, useRef, useState, type FormEvent } from "react";
import { Check, Image, LoaderCircle } from "lucide-react";
import { galleryCover, galleryPhotos, type GalleryAlbum, type GalleryEntry } from "../../lib/gallery-store";
import { MIN_GALLERY_LIBRARY_PHOTOS, photographKey, photographSource } from "../../lib/photograph-key";
import { albumEditFields } from "../../lib/gallery-editing";
import { confirmAction } from "../ConfirmDialog";

type Props = {
  album: GalleryAlbum;
  entries: GalleryEntry[];
  categories: string[];
  disabled: boolean;
  creating?: boolean;
  onSave: (album: GalleryAlbum, baseline: GalleryAlbum) => Promise<GalleryAlbum>;
  onDirtyChange: (dirty: boolean) => void;
};

export function GalleryAlbumEditor({ album, entries, categories, disabled, creating = false, onSave, onDirtyChange }: Props) {
  const [form, setForm] = useState(album);
  const [baseline, setBaseline] = useState(album);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState("");
  const [invalid, setInvalid] = useState("");
  const [notice, setNotice] = useState("");
  const lock = useRef(false);
  const errorRef = useRef<HTMLParagraphElement>(null);
  const dirty = albumEditFields.some(key => form[key] !== baseline[key]);
  const updatedElsewhere = albumEditFields.some(key => album[key] !== baseline[key]);
  const photos = galleryPhotos(album, entries);
  const selectedCover = galleryCover(form, entries);
  const cover = selectedCover ? { ...selectedCover, image: photographSource(selectedCover.image) } : undefined;
  useEffect(() => { onDirtyChange(dirty); return () => onDirtyChange(false); }, [dirty, onDirtyChange]);
  useEffect(() => {
    if (!dirty && updatedElsewhere) { setForm(album); setBaseline(album); }
  }, [album, dirty, updatedElsewhere]);
  const set = <K extends keyof GalleryAlbum>(key: K, value: GalleryAlbum[K]) => {
    setForm(current => ({ ...current, [key]: value })); setError(""); setInvalid(""); setNotice("");
  };
  const fail = (message: string, field = "") => {
    setError(message); setInvalid(field);
    requestAnimationFrame(() => (field ? document.getElementById(field) : errorRef.current)?.focus());
  };
  const save = async (event: FormEvent) => {
    event.preventDefault(); if (disabled || lock.current) return;
    const next = { ...form, title: form.title.trim(), category: form.category.trim(), description: form.description.trim() };
    if (!next.title || next.title.length > 100) return fail("Give this gallery a name between 1 and 100 characters.", "album-name");
    if (!next.category || next.category.length > 60) return fail("Choose or enter a category between 1 and 60 characters.", "album-category");
    if (next.description.length > 1000) return fail("Keep the gallery description within 1,000 characters.", "album-description");
    const publicPhotos = photos.filter(photo => photo.published);
    const uniquePhotos = new Set(publicPhotos.filter(photo => photo.image.trim()).map(photo => photographKey(photo.image))).size;
    if (next.published && uniquePhotos < MIN_GALLERY_LIBRARY_PHOTOS) return fail(`This collection needs ${MIN_GALLERY_LIBRARY_PHOTOS - uniquePhotos} more distinct visible photographs: ten inside the gallery and a separate directory cover. Add photos, or save it as a draft.`, "album-visibility");
    if (next.published && publicPhotos.some(photo => !photo.alt.trim())) return fail("Add image descriptions to the visible photos before showing this gallery.");
    if (next.published && next.coverId && !publicPhotos.some(photo => photo.id === next.coverId)) return fail("Your cover photo is hidden or no longer in this gallery. Choose a visible photo or use the automatic cover.", "album-cover");
    lock.current = true; setWorking(true); setError("");
    try { const saved = await onSave(next, baseline); setForm(saved); setBaseline(saved); setNotice(saved.published ? "Gallery saved for this browser’s preview. Publish a website release to share it with all visitors." : "Draft gallery saved. It is hidden from the public gallery page."); }
    catch (failure) { fail(failure instanceof Error ? failure.message : "Your gallery could not be saved. Your edits are still here; try again."); }
    finally { lock.current = false; setWorking(false); }
  };
  return <section aria-labelledby="album-settings-title" className="border border-border bg-card">
    <div className="border-b border-border px-ds-lg py-ds-md"><h2 id="album-settings-title" className="type-label">{creating ? "Create a gallery" : "Gallery details & cover"}</h2></div>
    <form noValidate onSubmit={save} aria-busy={working} className="p-ds-lg lg:p-ds-xl">
      {dirty && updatedElsewhere && <aside className="mb-ds-lg border border-border bg-warning p-ds-md"><p className="type-body text-warning-foreground">The saved gallery changed while you were editing. Your edits are kept; saving merges only non-conflicting changes.</p><button type="button" disabled={disabled || working} onClick={() => { void confirmAction("Discard your unsaved gallery edits and load the saved version?").then(confirmed => { if (confirmed) { setForm(album); setBaseline(album); setError(""); setNotice(""); } }); }} className="type-label mt-ds-sm min-h-11 underline underline-offset-4">Reload saved version</button></aside>}
      <fieldset disabled={disabled || working} className="grid min-w-0 gap-ds-xl lg:grid-cols-12">
        <legend className="sr-only">Gallery settings</legend>
        <div className="flex min-w-0 flex-col gap-ds-lg lg:col-span-8">
          <div className="grid gap-ds-lg md:grid-cols-2">
            <div className="ds-field"><label htmlFor="album-name" className="ds-field-label">Gallery name *</label><input autoFocus={creating} id="album-name" required maxLength={100} value={form.title} onChange={event => set("title", event.target.value)} placeholder="e.g. A candlelit celebration" className="ds-input min-h-12" aria-invalid={invalid === "album-name"} aria-describedby={invalid === "album-name" ? "album-error" : undefined} /></div>
            <div className="ds-field"><label htmlFor="album-category" className="ds-field-label">Category *</label><input id="album-category" required maxLength={60} list="album-categories" value={form.category} onChange={event => set("category", event.target.value)} className="ds-input min-h-12" aria-invalid={invalid === "album-category"} aria-describedby={invalid === "album-category" ? "album-error" : undefined} /><datalist id="album-categories">{categories.map((category, index) => <option key={category} value={category} />)}</datalist></div>
          </div>
          <div className="ds-field"><label htmlFor="album-description" className="ds-field-label">Gallery description</label><textarea id="album-description" rows={3} maxLength={1000} value={form.description} onChange={event => set("description", event.target.value)} placeholder="A little context about this occasion, setting or collection…" className="ds-input min-h-24 resize-y" aria-invalid={invalid === "album-description"} aria-describedby={invalid === "album-description" ? "album-error" : undefined} /></div>
          <label className="flex min-h-12 items-start gap-ds-md border border-border bg-muted/30 p-ds-md"><input id="album-visibility" type="checkbox" checked={form.published} onChange={event => set("published", event.target.checked)} className="mt-ds-xs size-5 shrink-0 accent-primary" aria-invalid={invalid === "album-visibility"} aria-describedby="album-visibility-help" /><span><span className="type-label block">Show this gallery on the public page</span><span id="album-visibility-help" className="type-caption mt-ds-xs block text-muted-foreground">Include at least ten distinct gallery photos plus a separate directory cover. Smaller collections stay off the public page. Hidden photos remain private to this browser’s workspace.</span></span></label>
        </div>
        <div className="min-w-0 lg:col-span-4">
          <div className="flex aspect-[16/9] items-center justify-center overflow-hidden bg-muted">{cover ? <img key={cover.image} src={cover.image} alt={cover.alt || "Gallery cover preview"} className="h-full w-full object-cover" onError={event => { event.currentTarget.hidden = true; }} /> : <Image size={32} strokeWidth={1} className="text-muted-foreground" aria-hidden="true" />}</div>
          <div className="ds-field mt-ds-md"><label htmlFor="album-cover" className="ds-field-label">Cover thumbnail</label><select id="album-cover" className="ds-input min-h-12" value={form.coverId} onChange={event => set("coverId", event.target.value)} aria-invalid={invalid === "album-cover"} aria-describedby={invalid === "album-cover" ? "album-error" : "album-cover-help"}><option value="">Automatic · first visible photo</option>{photos.map((photo, index) => <option key={photo.id} value={photo.id}>{`${photo.title}${photo.published ? "" : " (hidden)"}`}</option>)}</select><p id="album-cover-help" className="type-caption mt-ds-xs text-muted-foreground">{creating ? "Create the gallery, upload photos, then choose its cover." : "This photo represents the gallery. Set it here or use “Set as cover” on a photo below."}</p></div>
        </div>
      </fieldset>
      {error && <p ref={errorRef} id="album-error" role="alert" tabIndex={-1} className="type-body mt-ds-lg border border-destructive p-ds-md text-destructive">{error}</p>}
      {notice && <p role="status" className="type-caption mt-ds-lg text-success-foreground">{notice}</p>}
      <div className="mt-ds-xl flex flex-wrap items-center justify-between gap-ds-md border-t border-border pt-ds-lg"><p className="type-caption text-muted-foreground">{working ? "Saving gallery…" : dirty ? "Unsaved gallery changes" : "Gallery details up to date"}</p><button type="submit" disabled={disabled || working || (!creating && !dirty)} className="ds-button ds-button-primary min-h-12 gap-ds-sm">{working ? <LoaderCircle size={16} className="motion-safe:animate-spin" aria-hidden="true" /> : <Check size={16} aria-hidden="true" />}<span>{creating ? "Create gallery & add photos" : "Save gallery"}</span></button></div>
    </form>
  </section>;
}
