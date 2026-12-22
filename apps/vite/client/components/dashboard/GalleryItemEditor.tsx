import { useEffect, useRef, useState, type FormEvent } from "react";
import { Check, ImagePlus, LoaderCircle, Trash2, X } from "lucide-react";
import { galleryImageAccept, readGalleryImage } from "../../lib/gallery-upload";
import type { GalleryAlbum, GalleryEntry } from "../../lib/gallery-store";
import { photoEditFields } from "../../lib/gallery-editing";
import { photographSource } from "../../lib/photograph-key";
import { confirmAction } from "../ConfirmDialog";

type Props = {
  entry: GalleryEntry;
  categories: string[];
  albums?: GalleryAlbum[];
  disabled: boolean;
  onSave: (item: GalleryEntry, baseline: GalleryEntry) => Promise<GalleryEntry>;
  onDelete: (item: GalleryEntry) => Promise<void>;
  onClose: () => void;
  onDirtyChange: (dirty: boolean) => void;
};

export function GalleryItemEditor({ entry, categories, albums, disabled, onSave, onDelete, onClose, onDirtyChange }: Props) {
  const [form, setForm] = useState(entry);
  const [baseline, setBaseline] = useState(entry);
  const [imageFailed, setImageFailed] = useState(false);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [invalid, setInvalid] = useState("");
  const [operation, setOperation] = useState("Saving changes…");
  const lock = useRef(false);
  const errorRef = useRef<HTMLParagraphElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const dirty = photoEditFields.some(key => form[key] !== baseline[key]);
  const updatedElsewhere = photoEditFields.some(key => entry[key] !== baseline[key]);
  const set = <K extends keyof GalleryEntry>(key: K, value: GalleryEntry[K]) => { setForm(current => ({ ...current, [key]: value })); setNotice(""); setError(""); setInvalid(""); };
  const fail = (message: string, field = "") => { setError(message); setInvalid(field); requestAnimationFrame(() => (field ? document.getElementById(field) : errorRef.current)?.focus()); };

  useEffect(() => { onDirtyChange(dirty); return () => onDirtyChange(false); }, [dirty, onDirtyChange]);
  useEffect(() => { if (!dirty && updatedElsewhere) { setForm(entry); setBaseline(entry); } }, [entry, dirty, updatedElsewhere]);
  useEffect(() => { setImageFailed(false); }, [form.image]);
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ""; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const save = async (event: FormEvent) => {
    event.preventDefault(); if (lock.current || disabled || !dirty) return; setError(""); setNotice("");
    const next = { ...form, title: form.title.trim(), category: form.category.trim(), alt: form.alt.trim(), note: form.note.trim() };
    if (next.automation && next.alt && next.alt !== baseline.alt) next.automation = { ...next.automation, basis: "owner", detailsState: "metadata", detailsIssue: "" };
    if (!next.title || next.title.length > 100) { fail("Enter a photograph title between 1 and 100 characters.", "gallery-item-title"); return; }
    if (!next.category || next.category.length > 60) { fail("Enter a photo category between 1 and 60 characters.", "gallery-item-category"); return; }
    if (next.published && !next.alt) { fail("Add an image description before making this photograph visible.", "gallery-item-alt"); return; }
    if (next.alt.length > 300 || next.note.length > 500) { fail("Keep image descriptions within 300 characters and captions within 500.", next.alt.length > 300 ? "gallery-item-alt" : "gallery-item-caption"); return; }
    lock.current = true; setOperation("Saving changes…"); setWorking(true);
    try { const saved = await onSave(next, baseline); setForm(saved); setBaseline(saved); setNotice(saved.published ? "Saved for this browser’s preview. The gallery must also be visible; a website release shares it with visitors." : "Draft saved. This photograph is hidden from its public gallery."); }
    catch (failure) { fail(failure instanceof Error ? failure.message : "Changes could not be saved. Your draft is retained; please try again."); }
    finally { lock.current = false; setWorking(false); }
  };
  const replace = async (file?: File) => {
    if (!file || lock.current || disabled) return;
    lock.current = true; setOperation("Preparing image…"); setWorking(true); setError(""); setNotice("");
    try {
      const image = await readGalleryImage(file);
      setForm(current => ({ ...current, image, alt: "", note: "", published: false, automation: { originalName: file.name, basis: "owner", batchId: current.automation?.batchId || "", detailsState: "metadata" } }));
      setInvalid("");
      setNotice("Replacement prepared, not saved. Add a description of the new image, review its title and caption, then choose its visibility.");
    }
    catch (failure) { fail(failure instanceof Error ? failure.message : "This image could not be read. Your previous image is unchanged."); }
    finally { lock.current = false; setWorking(false); if (input.current) input.current.value = ""; }
  };

  return <aside aria-labelledby="gallery-editor-title" className="border border-border bg-card xl:sticky xl:top-ds-xl">
    <div className="flex items-start justify-between gap-ds-md border-b border-border p-ds-lg">
      <div><p className="type-caption mb-ds-xs text-muted-foreground">PHOTOGRAPH DETAILS</p><h2 id="gallery-editor-title" className="type-body font-bold">Make it your own.</h2></div>
      <button type="button" onClick={onClose} disabled={working || disabled} aria-label="Close photograph editor" className="ds-button ds-button-secondary size-11 shrink-0 border-transparent p-0"><X size={18} aria-hidden="true" /></button>
    </div>
    <form noValidate onSubmit={save} aria-busy={working} aria-describedby={error ? "gallery-edit-error" : undefined} className="flex flex-col gap-ds-lg p-ds-lg">
      {dirty && updatedElsewhere && <aside className="border border-border bg-warning p-ds-md"><p className="type-body text-warning-foreground">The saved photo changed while you were editing. Your edits are retained; conflicting changes will not be overwritten.</p><button type="button" disabled={disabled || working} onClick={() => { void confirmAction("Discard your unsaved photo edits and load the saved version?").then(confirmed => { if (confirmed) { setForm(entry); setBaseline(entry); setError(""); setNotice(""); } }); }} className="type-label mt-ds-sm min-h-11 underline underline-offset-4">Reload saved version</button></aside>}
      <fieldset disabled={working || disabled} className="flex min-w-0 flex-col gap-ds-lg">
        <legend className="sr-only">Edit gallery photograph</legend>
        {albums && <div className="ds-field"><label htmlFor="photo-parent-gallery" className="ds-field-label">Gallery</label><select id="photo-parent-gallery" className="ds-input min-h-11" value={form.galleryId || ""} onChange={event => set("galleryId", event.target.value)}>{albums.map((album, index) => <option key={album.id} value={album.id}>{album.title}</option>)}</select><p className="type-caption text-muted-foreground">Choose another gallery to move this photograph.</p></div>}
        <div className="aspect-[16/9] overflow-hidden bg-muted"><img key={form.image} src={photographSource(form.image)} alt={form.alt || "Selected photograph preview"} className="h-full w-full object-contain" onError={event => { event.currentTarget.hidden = true; setImageFailed(true); }} /></div>
        {imageFailed && <p role="status" className="type-body text-destructive">This image couldn’t be loaded. Replace the file below; its saved details are still available to edit.</p>}
        <input ref={input} type="file" accept={galleryImageAccept} tabIndex={-1} className="sr-only" aria-label="Choose replacement photograph" onChange={event => { void replace(event.target.files?.[0]); }} />
        <button type="button" className="ds-button ds-button-secondary min-h-11 gap-ds-sm" onClick={() => input.current?.click()}><ImagePlus size={16} aria-hidden="true" />Replace image</button>
        <div className="ds-field"><label htmlFor="gallery-item-title" className="ds-field-label">Title <span aria-hidden="true">*</span></label><input id="gallery-item-title" className="ds-input min-h-11" required maxLength={100} value={form.title} onChange={event => set("title", event.target.value)} aria-invalid={invalid === "gallery-item-title"} aria-describedby={invalid === "gallery-item-title" ? "gallery-edit-error" : undefined} /></div>
        <div className="ds-field"><label htmlFor="gallery-item-category" className="ds-field-label">Photo category <span aria-hidden="true">*</span></label><input id="gallery-item-category" className="ds-input min-h-11" list="gallery-category-suggestions" required maxLength={60} value={form.category} onChange={event => set("category", event.target.value)} aria-invalid={invalid === "gallery-item-category"} aria-describedby={invalid === "gallery-item-category" ? "gallery-category-help gallery-edit-error" : "gallery-category-help"} /><datalist id="gallery-category-suggestions">{categories.map((name, index) => <option key={name} value={name} />)}</datalist><p id="gallery-category-help" className="type-caption mt-ds-xs text-muted-foreground">Describes this photograph. Public gallery filters use the parent gallery’s category.</p></div>
        <div className="ds-field"><label htmlFor="gallery-item-alt" className="ds-field-label">Image description</label><textarea id="gallery-item-alt" required={form.published} className="ds-input min-h-24 resize-y" maxLength={300} rows={3} value={form.alt} onChange={event => set("alt", event.target.value)} aria-invalid={invalid === "gallery-item-alt"} aria-describedby={invalid === "gallery-item-alt" ? "gallery-alt-help gallery-edit-error" : "gallery-alt-help"} /><p id="gallery-alt-help" className="type-caption mt-ds-xs text-muted-foreground">Describe what’s in the photo for screen readers. Required before showing it in the gallery.</p></div>
        <div className="ds-field"><label htmlFor="gallery-item-caption" className="ds-field-label">Caption <span className="type-caption font-normal text-muted-foreground">(optional)</span></label><textarea id="gallery-item-caption" className="ds-input min-h-24 resize-y" maxLength={500} rows={3} value={form.note} onChange={event => set("note", event.target.value)} /></div>
        {!!form.automation?.tags?.length && <div><p className="type-label">Suggested search tags</p><ul className="mt-ds-sm flex flex-wrap gap-ds-sm">{form.automation.tags.map((tag, index) => <li key={tag} className="type-caption border border-border bg-secondary px-ds-sm py-ds-xs text-secondary-foreground">{tag}</li>)}</ul></div>}
        {form.automation?.generatedAt && <p className="type-caption text-muted-foreground">{form.automation.detailsIssue ? "Filename or collection suggestion. Visual descriptions could not be generated; review this copy or retry automatic details." : form.automation.detailsState === "vision" ? "Drafted from an on-device image description. Check the details before making this photo visible." : "Details prepared from existing copy or filename context. Review before publishing."}</p>}
        <label className="flex min-h-11 cursor-pointer items-start gap-ds-md border border-border bg-muted/30 p-ds-md"><input type="checkbox" className="mt-ds-xs size-5 shrink-0 accent-primary" checked={form.published} onChange={event => set("published", event.target.checked)} /><span><span className="type-label block">Show inside this gallery</span><span className="type-caption mt-ds-xs block text-muted-foreground">The gallery must also be visible. Off keeps this photograph hidden.</span></span></label>
      </fieldset>
      {error && <p ref={errorRef} id="gallery-edit-error" tabIndex={-1} role="alert" className="type-body border border-destructive p-ds-md text-destructive">{error}</p>}
      {notice && <p role="status" className="type-caption text-success-foreground">{notice}</p>}
      <div className="flex flex-wrap items-center justify-between gap-ds-sm border-t border-border pt-ds-lg">
        <p className="type-caption text-muted-foreground" role="status">{working ? operation : dirty ? "Unsaved changes" : "No unsaved changes"}</p>
        <button type="submit" disabled={working || disabled || !dirty} className="ds-button ds-button-primary min-h-11 gap-ds-sm">{working ? <LoaderCircle size={16} className="motion-safe:animate-spin" aria-hidden="true" /> : <Check size={16} aria-hidden="true" />}Save changes</button>
      </div>
      <button type="button" disabled={working || disabled} className="ds-button ds-button-secondary min-h-11 gap-ds-sm border-transparent text-destructive" onClick={async () => { if (lock.current || disabled) return; lock.current = true; setOperation("Deleting photograph…"); setWorking(true); setError(""); setNotice(""); try { await onDelete(entry); } catch (failure) { fail(failure instanceof Error ? failure.message : "Could not delete this photograph. Nothing was removed."); } finally { lock.current = false; setWorking(false); } }}><Trash2 size={15} aria-hidden="true" />Delete photograph</button>
    </form>
  </aside>;
}
