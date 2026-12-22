import { useEffect, useRef, useState, type DragEvent } from "react";
import { ImagePlus, LoaderCircle, Upload } from "lucide-react";
import { createGalleryEntry, galleryImageAccept } from "../../lib/gallery-upload";
import type { GalleryEntry } from "../../lib/gallery-store";
import { confirmAction } from "../ConfirmDialog";

type Props = { categories: string[]; disabled: boolean; onUpload: (items: GalleryEntry[], onProgress?: (message: string) => void) => Promise<void>; galleryTitle?: string; initialCategory?: string; automatic?: boolean; onDirtyChange?: (dirty: boolean) => void };

export function GalleryUpload({ disabled, onUpload, galleryTitle, initialCategory, automatic = false, onDirtyChange }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const working = useRef(false);
  const dragDepth = useRef(0);
  const [dragging, setDragging] = useState(false);
  const [progress, setProgress] = useState("");
  const [issues, setIssues] = useState<string[]>([]);
  const [notice, setNotice] = useState("");
  const [unsaved, setUnsaved] = useState<GalleryEntry[]>([]);

  useEffect(() => {
    onDirtyChange?.(!!progress || unsaved.length > 0);
    return () => onDirtyChange?.(false);
  }, [progress, unsaved.length, onDirtyChange]);

  useEffect(() => {
    if (!unsaved.length && !progress) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ""; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [unsaved.length, progress]);

  const retrySave = async () => {
    if (working.current || disabled || !unsaved.length) return;
    working.current = true; setProgress("Retrying this batch…"); setIssues([]);
    try { await onUpload(unsaved, setProgress); setUnsaved([]); setNotice("Batch processed. Review the upload summary for saved photographs and skipped duplicates. Newly added photographs remain hidden until you review their visibility."); }
    catch (failure) { setIssues([failure instanceof Error ? failure.message : "Saving failed. The prepared batch is retained here; retry when storage is available."]); }
    finally { working.current = false; setProgress(""); }
  };

  const upload = async (files: File[]) => {
    if (working.current || disabled || !files.length) return;
    if (unsaved.length && !(await confirmAction("Replace the unsaved batch with these files? Your previous files have not been saved."))) return;
    if (files.length > 20) { setIssues(["Choose up to 20 images at a time. No files were added."]); return; }
    working.current = true; setIssues([]); setNotice(""); setUnsaved([]);
    const items: GalleryEntry[] = []; const errors: string[] = [];
    try {
      for (let index = 0; index < files.length; index++) {
        setProgress(`Preparing image ${index + 1} of ${files.length}…`);
        try { items.push(await createGalleryEntry(files[index], initialCategory || "Portfolio details")); }
        catch (error) { errors.push(`${files[index].name}: ${error instanceof Error ? error.message : "Could not read this image."}`); }
      }
      if (items.length) {
        setProgress("Writing photo titles, captions and image descriptions…");
        setUnsaved(items);
        await onUpload(items, setProgress);
        setUnsaved([]);
        setNotice("Batch processed. Review the upload summary for saved photographs and skipped duplicates. Newly added photographs remain hidden until you review their visibility.");
      }
    } catch (error) { errors.push(error instanceof Error ? error.message : "The images could not be saved. Please try again."); }
    finally { setIssues(errors); setProgress(""); working.current = false; if (input.current) input.current.value = ""; }
  };
  const isFileDrag = (event: DragEvent) => event.dataTransfer.types.includes("Files");

  return <section aria-labelledby="gallery-upload-title" className="grid border border-border bg-card xl:grid-cols-12">
    <div className="border-b border-border p-ds-lg lg:p-ds-xl xl:col-span-4 xl:border-b-0 xl:border-r">
      <p className="type-caption mb-ds-sm text-muted-foreground">{automatic ? "UPLOAD ONCE / WE’LL PREPARE THE REST" : "ADD PHOTOS TO THIS GALLERY"}</p>
      {automatic ? <h3 id="gallery-upload-title" className="type-body font-bold">Upload photos. We’ll write the details.</h3> : <h2 id="gallery-upload-title" className="type-body font-bold">{galleryTitle || "A new moment, beautifully kept."}</h2>}
      <p className="type-body mt-ds-sm text-muted-foreground">{automatic ? "Drop in your photographs—even files with camera names. Image descriptions help us prepare a readable title, caption, category and search tags for each, then queue a caption-led blog draft." : "Add a whole selection. We’ll write the photo details and prepare a caption-led blog draft. Photos stay hidden until you review and show them."}</p>
      {automatic ? <ol className="type-caption mt-ds-lg list-inside list-decimal space-y-ds-sm text-muted-foreground"><li>Describe photographs and write their details</li><li>Suggest collections and prepare blog drafts</li><li>You review and choose what becomes visible</li></ol> : <div className="mt-ds-lg border-t border-border pt-ds-md">
        <p className="type-label">No details to enter.</p>
        <p className="type-caption mt-ds-xs text-muted-foreground">Uploads stay in this gallery. Titles, captions and descriptions are automatic, and everything stays editable.</p>
      </div>}
    </div>
    <div className="p-ds-md lg:p-ds-lg xl:col-span-8">
      <div data-dragging={dragging} aria-busy={!!progress} className="flex h-full min-h-60 flex-col items-center justify-center border border-dashed border-input bg-muted/30 p-ds-xl text-center transition-colors data-[dragging=true]:border-primary data-[dragging=true]:bg-accent"
        onDragEnter={event => { if (isFileDrag(event)) { event.preventDefault(); dragDepth.current++; setDragging(true); } }}
        onDragOver={event => { if (isFileDrag(event)) { event.preventDefault(); event.dataTransfer.dropEffect = disabled || progress ? "none" : "copy"; } }}
        onDragLeave={event => { if (isFileDrag(event)) { dragDepth.current--; if (dragDepth.current <= 0) setDragging(false); } }}
        onDrop={event => { event.preventDefault(); dragDepth.current = 0; setDragging(false); if (isFileDrag(event)) void upload(Array.from(event.dataTransfer.files)); }}>
        {progress ? <LoaderCircle size={28} strokeWidth={1.4} className="motion-safe:animate-spin text-muted-foreground" aria-hidden="true" /> : <ImagePlus size={30} strokeWidth={1.2} className="text-muted-foreground" aria-hidden="true" />}
        <p className="type-body mt-ds-md font-bold" role="status">{progress || (dragging ? "Drop your photographs here" : "Drag & drop your images here")}</p>
        <p className="type-caption mt-ds-xs text-muted-foreground">JPG, PNG or WebP · Up to 15 MB each · 20 images per upload</p>
        <input ref={input} type="file" multiple accept={galleryImageAccept} className="sr-only" tabIndex={-1} aria-label="Upload gallery images" disabled={disabled || !!progress} onChange={event => { void upload(Array.from(event.target.files || [])); }} />
        <button type="button" className="ds-button ds-button-primary mt-ds-lg min-h-12 gap-ds-sm" disabled={disabled || !!progress} onClick={() => input.current?.click()}><Upload size={16} aria-hidden="true" />{automatic ? "Upload & organize" : "Choose images"}</button>
        <p className="type-caption mt-ds-md text-muted-foreground">Optimized to a maximum of 2,200px. Keep your original files.</p>
        <p className="type-caption mt-ds-sm max-w-xl text-muted-foreground">First use downloads an image-description model to your device. Uploads and edits are saved in this browser; nothing is published automatically.</p>
      </div>
    </div>
    {(issues.length > 0 || notice) && <div className="border-t border-border px-ds-lg py-ds-md xl:col-span-12">
      {notice && <p role="status" className="type-caption text-success-foreground">{notice}</p>}
      {issues.length > 0 && <ul role="alert" className="type-caption mt-ds-sm list-inside list-disc text-destructive">{issues.map((issue, index) => <li key={index}>{issue}</li>)}</ul>}
      {unsaved.length > 0 && !progress && <div className="mt-ds-md flex flex-wrap items-center justify-between gap-ds-md"><p className="type-body text-muted-foreground">{`${unsaved.length} prepared images are retained in this tab. Retry before leaving the page.`}</p><button type="button" disabled={disabled} onClick={() => { void retrySave(); }} className="ds-button ds-button-secondary min-h-11">Retry saving this batch</button></div>}
    </div>}
  </section>;
}
