import { useState } from "react";
import { Info, Link2, Plus } from "lucide-react";
import { ImageUpload } from "../ImageUpload";
import type { Product } from "../../lib/rental-store";

// Local framing only: no segmentation, color adjustment, external image fetch or generation.
function studioFrameGeometry(width: number, height: number) {
  if (!Number.isSafeInteger(width) || !Number.isSafeInteger(height) || width < 1 || height < 1 || Math.max(width, height) > 1100) throw new Error("Use a photo prepared by the local uploader.");
  const side = Math.min(1100, Math.ceil(Math.max(width, height) / 0.88));
  const scale = Math.min(1, side * 0.88 / Math.max(width, height));
  const drawWidth = Math.max(1, Math.round(width * scale));
  const drawHeight = Math.max(1, Math.round(height * scale));
  return { side, drawWidth, drawHeight, x: Math.floor((side - drawWidth) / 2), y: Math.floor((side - drawHeight) / 2) };
}

async function prepareStudioFrame(source: string) {
  if (!source.startsWith("data:image/jpeg;base64,") || source.length > 2_000_000) throw new Error("Upload the actual item using Browse images before preparing a local preview.");
  const image = new Image();
  image.src = source;
  await image.decode();
  const frame = studioFrameGeometry(image.naturalWidth, image.naturalHeight);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = frame.side;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("This browser cannot prepare a studio preview.");
  context.fillStyle = "#fbf8f2";
  context.fillRect(0, 0, frame.side, frame.side);
  context.drawImage(image, frame.x, frame.y, frame.drawWidth, frame.drawHeight);
  const result = canvas.toDataURL("image/jpeg", 0.68);
  if (!result.startsWith("data:image/jpeg;base64,") || result.length > 500_000) throw new Error("The preview is too large. Keep the original photo or try a smaller upload.");
  return result;
}

export function ProductPhotography({ draft, onChange, onBusyChange }: { draft: Product; onChange: (images: string[]) => void; onBusyChange: (busy: boolean) => void }) {
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [briefStatus, setBriefStatus] = useState("");
  const [framing, setFraming] = useState(false);
  const [frameError, setFrameError] = useState("");
  const [framePreview, setFramePreview] = useState<{ source: string; result: string } | null>(null);
  const images = Array.from(new Set([draft.image, ...(draft.images ?? [])].filter(Boolean)));
  const localCover = images[0]?.startsWith("data:image/jpeg;base64,");
  const validPreview = framePreview && images[0] === framePreview.source ? framePreview : null;
  const previewFrame = async () => {
    if (busy || framing || !localCover) return;
    const source = images[0];
    setFrameError(""); setFramePreview(null); setFraming(true); onBusyChange(true);
    try { setFramePreview({ source, result: await prepareStudioFrame(source) }); }
    catch (failure) { setFrameError(failure instanceof Error ? failure.message : "Could not prepare this photo."); }
    finally { setFraming(false); onBusyChange(false); }
  };
  const copyBrief = async () => {
    try {
      await navigator.clipboard.writeText(`Product: ${draft.name || "Unnamed rental"}. ${draft.description}\n${draft.dimensions}\nPhotograph the exact item using authorized references. Very light gray background, soft studio lighting, consistent scale. Capture front, left, right and back. Preserve shape, material, finish and proportions; do not invent unseen details or add accessories. Verify all views against the real item before use.`);
      setBriefStatus("Photography brief copied. No images were generated.");
    } catch { setBriefStatus("Could not copy. Use the capture instructions below; no images were generated."); }
  };
  const addUrl = () => {
    if (busy || framing) return;
    setError("");
    let valid = false;
    try { valid = new URL(url.trim()).protocol === "https:"; } catch { /* Inline validation below. */ }
    if (!valid) { setError("Enter a complete, public HTTPS image URL."); return; }
    if (images.includes(url.trim())) { setError("This image is already in the gallery."); return; }
    if (images.length >= 4) { setError("Remove an image before adding another. A product can have up to four photos."); return; }
    onChange([...images, url.trim()]); setUrl("");
  };
  return <div className="space-y-ds-xl">
    <section className="border border-border bg-secondary p-ds-lg lg:p-ds-xl" aria-labelledby="source-photo-brief">
      <div className="flex flex-wrap items-center justify-between gap-ds-md"><h3 id="source-photo-brief" className="type-label text-xl">Four-view photography brief</h3><span className="type-caption border border-border bg-background px-ds-sm py-ds-xs">Generation · Not connected</span></div>
      <p className="type-body mt-ds-sm text-muted-foreground">Use the exact item on a very light gray background, with soft studio lighting and consistent scale. These are requested views, not verified image labels.</p>
      <ol className="mt-ds-lg grid grid-cols-2 gap-ds-md sm:grid-cols-4" aria-label="Requested photograph order">
        <li className="type-label border-t border-border pt-ds-md">01 · Front</li>
        <li className="type-label border-t border-border pt-ds-md">02 · Left</li>
        <li className="type-label border-t border-border pt-ds-md">03 · Right</li>
        <li className="type-label border-t border-border pt-ds-md">04 · Back</li>
      </ol>
      <div className="mt-ds-lg flex flex-wrap items-center gap-ds-md"><button type="button" onClick={() => { void copyBrief(); }} className="ds-button ds-button-secondary">Copy photography brief</button><p className="type-caption max-w-prose text-muted-foreground">JEPA prototype guidance only. Uploads are optimized, not regenerated. Review the actual item, each view and usage rights.</p></div>
      {briefStatus && <p role="status" className="type-caption mt-ds-md">{briefStatus}</p>}
    </section>
    <section className="border border-border bg-card p-ds-lg lg:p-ds-xl" aria-labelledby="product-photos-title">
      <div className="mb-ds-lg flex flex-wrap items-start justify-between gap-ds-md"><div><h3 id="product-photos-title" className="type-label text-xl">Cover & gallery</h3><p className="type-body mt-ds-xs text-muted-foreground">The first image is the cover shown on rental cards.</p></div><span className="type-caption border border-border px-ds-sm py-ds-xs text-muted-foreground">{`${images.length} / 4 supplied`}</span></div>
      <ImageUpload id="product-photo-upload" label="Drop your product photography here" images={images} onChange={next => { setFramePreview(null); setFrameError(""); onChange(next); }} disabled={framing} onBusyChange={value => { setBusy(value); onBusyChange(value); }} />
      <p className="type-caption mt-ds-md text-muted-foreground">The first photo is your cover. Use the arrows to reorder images; additional views appear in the product gallery.</p>
      <div className="mt-ds-lg border-t border-border pt-ds-lg">
        <h4 className="type-label">Ivory studio frame</h4>
        <p className="type-caption mt-ds-xs text-muted-foreground">Local canvas preview: adds an ivory border around the uploaded cover without removing its background, altering the item or generating a new view.</p>
        <button type="button" disabled={busy || framing || !localCover} onClick={() => { void previewFrame(); }} className="ds-button ds-button-secondary mt-ds-md">{framing ? "Preparing preview…" : "Match catalog style"}</button>
        {!localCover && <p className="type-caption mt-ds-sm text-muted-foreground">Upload the actual product photo first. Hosted photos are not fetched for this preview.</p>}
        {frameError && <p role="alert" className="type-caption mt-ds-sm text-destructive">{frameError}</p>}
        {validPreview && <div className="mt-ds-md">
          <div className="grid grid-cols-2 gap-ds-md">
            <figure><img src={validPreview.source} alt="Original product photograph" className="aspect-square w-full bg-secondary object-contain" /><figcaption className="type-caption mt-ds-xs">Original</figcaption></figure>
            <figure><img src={validPreview.result} alt="Product photograph with ivory studio framing" className="aspect-square w-full object-contain" /><figcaption className="type-caption mt-ds-xs">Local preview</figcaption></figure>
          </div>
          <p className="type-caption mt-ds-sm text-muted-foreground">Review this against the actual item. Adding it to the draft preserves the original; nothing is saved or published by this preview.</p>
          <div className="mt-ds-md flex flex-wrap gap-ds-sm">
            <button type="button" disabled={busy || framing || images.length >= 4 || images.includes(validPreview.result)} className="ds-button ds-button-primary" onClick={() => { if (images.length < 4 && !images.includes(validPreview.result) && images[0] === validPreview.source) { onChange([...images, validPreview.result]); setFramePreview(null); } }}>Add framed copy to draft</button>
            <button type="button" className="ds-button ds-button-secondary" onClick={() => { setFramePreview(null); }}>Discard preview</button>
          </div>
          {images.length >= 4 && <p className="type-caption mt-ds-sm text-muted-foreground">Four photos already supplied. Remove a photo before creating another draft copy.</p>}
        </div>}
      </div>
    </section>
    <section className="border border-border bg-card p-ds-lg lg:p-ds-xl">
      <h3 className="type-label flex items-center gap-ds-sm text-foreground"><Link2 size={16} aria-hidden="true" />Already have a hosted image?</h3>
      <div className="ds-field mt-ds-md"><label htmlFor="product-hosted-photo" className="ds-field-label">Public image URL</label><div className="flex flex-col gap-ds-sm sm:flex-row"><input id="product-hosted-photo" type="url" disabled={busy || framing} value={url} onChange={event => setUrl(event.target.value)} onKeyDown={event => { if (event.key === "Enter") { event.preventDefault(); addUrl(); } }} className="ds-input min-h-12 min-w-0 flex-1" placeholder="https://…" aria-describedby={error ? "product-photo-url-error" : undefined} aria-invalid={!!error} /><button type="button" onClick={addUrl} disabled={busy || framing || !url.trim()} className="ds-button ds-button-secondary min-h-12 gap-ds-sm"><Plus size={16} aria-hidden="true" />Add image</button></div></div>
      {error && <p id="product-photo-url-error" role="alert" className="type-caption mt-ds-sm text-destructive">{error}</p>}
    </section>
    <div className="flex items-start gap-ds-md border border-border bg-secondary p-ds-lg"><Info size={18} className="mt-ds-xs shrink-0 text-muted-foreground" aria-hidden="true" /><p className="type-caption text-muted-foreground">Only use photography you own or are authorized to use. Uploads are optimized and stored in this browser, not a shared image library.</p></div>
  </div>;
}
