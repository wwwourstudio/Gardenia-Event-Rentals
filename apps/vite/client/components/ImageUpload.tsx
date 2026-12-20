import { useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ImagePlus, LoaderCircle, Trash2, Upload } from "lucide-react";

async function prepareImage(file: File): Promise<string> {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) throw new Error("Choose JPG, PNG or WebP images.");
  if (file.size > 8 * 1024 * 1024) throw new Error("Each image must be smaller than 8 MB.");
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const scale = Math.min(1, 1100 / Math.max(image.width, image.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("This browser cannot prepare images. Please try another browser.");
    context.fillStyle = "white"; context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.68);
  } finally { URL.revokeObjectURL(url); }
}

export function ImageUpload({ images, onChange, limit = 4, id = "image-upload", label = "Add inspiration images", onBusyChange, disabled = false }: { images: string[]; onChange: (images: string[]) => void; limit?: number; id?: string; label?: string; onBusyChange?: (busy: boolean) => void; disabled?: boolean }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const uploadLock = useRef(false);
  const reorder = (index: number, direction: number) => {
    const target = index + direction;
    if (busy || disabled || target < 0 || target >= images.length) return;
    const next = [...images];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  };
  const upload = async (files: FileList | File[]) => {
    if (disabled || uploadLock.current || !files.length) return;
    setError("");
    if (files.length + images.length > limit) { setError(`Choose up to ${limit} images in total. Remove one to add another. Your existing images have been kept.`); if (input.current) input.current.value = ""; return; }
    uploadLock.current = true; setBusy(true); onBusyChange?.(true);
    try { const prepared = await Promise.all(Array.from(files).map(prepareImage)); onChange([...images, ...prepared]); }
    catch (err) { setError(err instanceof DOMException ? "We couldn’t read one of those images. Try a different JPG, PNG or WebP file. Your existing images have been kept." : err instanceof Error ? err.message : "We couldn’t read that image. Please try a different file."); }
    finally { uploadLock.current = false; setBusy(false); onBusyChange?.(false); if (input.current) input.current.value = ""; }
  };
  return <div>
    <div onDragOver={event => { event.preventDefault(); if (!disabled && !busy) setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={event => { event.preventDefault(); setDragging(false); void upload(event.dataTransfer.files); }} data-dragging={dragging} className="border border-dashed border-input bg-secondary/40 p-ds-xl text-center data-[dragging=true]:bg-accent">
      <ImagePlus size={28} strokeWidth={1} className="mx-auto mb-ds-md" />
      <label htmlFor={id} className="type-label block">{label}</label>
      <p id={`${id}-help`} className="type-caption mt-ds-sm text-muted-foreground">{`Drop images here, or browse. JPG, PNG, WebP · 8 MB each · Up to ${limit} images.`}</p>
      <input ref={input} id={id} type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={disabled || busy || images.length >= limit} onChange={event => { if (event.target.files) void upload(event.target.files); }} aria-describedby={`${id}-help`} className="sr-only" />
      <button type="button" disabled={disabled || busy || images.length >= limit} onClick={() => input.current?.click()} className="ds-button ds-button-secondary mt-ds-lg min-h-11 gap-ds-sm">{busy ? <LoaderCircle size={16} className="animate-spin" /> : <Upload size={16} />}<span>{busy ? "Preparing images…" : "Browse images"}</span></button>
    </div>
    {images.length > 0 && <ul className="mt-ds-md grid grid-cols-2 gap-ds-md sm:grid-cols-4">{images.map((image, index) => <li key={image.slice(-60) + index} className="relative bg-secondary">
      <img src={image} alt={`Uploaded reference ${index + 1}`} className="aspect-square w-full object-cover" onError={event => { event.currentTarget.hidden = true; }} />
      <p className="type-caption px-ds-sm py-ds-xs">{index === 0 ? "01 / Lead image" : `0${index + 1} / Detail`}</p>
      <div className="flex flex-wrap justify-between gap-ds-xs border-t border-border bg-background"><button type="button" disabled={disabled || busy || index === 0} onClick={() => reorder(index, -1)} aria-label={`Move image ${index + 1} earlier`} className="flex size-11 items-center justify-center disabled:opacity-30"><ArrowLeft size={16} /></button><button type="button" disabled={disabled || busy} onClick={() => onChange(images.filter((_, current) => current !== index))} aria-label={`Remove image ${index + 1}`} className="flex size-11 items-center justify-center bg-background disabled:opacity-40"><Trash2 size={16} /></button><button type="button" disabled={disabled || busy || index === images.length - 1} onClick={() => reorder(index, 1)} aria-label={`Move image ${index + 1} later`} className="flex size-11 items-center justify-center disabled:opacity-30"><ArrowRight size={16} /></button></div>
    </li>)}</ul>}
    {busy && <p role="status" className="type-caption mt-ds-md text-muted-foreground">Preparing your images. Please wait before continuing.</p>}
    {error && <p id={`${id}-error`} role="alert" className="type-caption mt-ds-md text-destructive">{error}</p>}
  </div>;
}
