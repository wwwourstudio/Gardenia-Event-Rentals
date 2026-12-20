import { useState } from "react";
import { Info, Link2, Plus } from "lucide-react";
import { ImageUpload } from "../ImageUpload";
import type { Product } from "../../lib/rental-store";

export function ProductPhotography({ draft, onChange, onBusyChange }: { draft: Product; onChange: (images: string[]) => void; onBusyChange: (busy: boolean) => void }) {
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [briefStatus, setBriefStatus] = useState("");
  const images = Array.from(new Set([draft.image, ...(draft.images ?? [])].filter(Boolean)));
  const copyBrief = async () => {
    try {
      await navigator.clipboard.writeText(`Product: ${draft.name || "Unnamed rental"}. ${draft.description}\n${draft.dimensions}\nPhotograph the exact item using authorized references. Very light gray background, soft studio lighting, consistent scale. Capture front, left, right and back. Preserve shape, material, finish and proportions; do not invent unseen details or add accessories. Verify all views against the real item before use.`);
      setBriefStatus("Photography brief copied. No images were generated.");
    } catch { setBriefStatus("Could not copy. Use the capture instructions below; no images were generated."); }
  };
  const addUrl = () => {
    if (busy) return;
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
      <ImageUpload id="product-photo-upload" label="Drop your product photography here" images={images} onChange={onChange} onBusyChange={value => { setBusy(value); onBusyChange(value); }} />
      <p className="type-caption mt-ds-md text-muted-foreground">The first photo is your cover. Use the arrows to reorder images; additional views appear in the product gallery.</p>
    </section>
    <section className="border border-border bg-card p-ds-lg lg:p-ds-xl">
      <h3 className="type-label flex items-center gap-ds-sm text-foreground"><Link2 size={16} aria-hidden="true" />Already have a hosted image?</h3>
      <div className="ds-field mt-ds-md"><label htmlFor="product-hosted-photo" className="ds-field-label">Public image URL</label><div className="flex flex-col gap-ds-sm sm:flex-row"><input id="product-hosted-photo" type="url" disabled={busy} value={url} onChange={event => setUrl(event.target.value)} onKeyDown={event => { if (event.key === "Enter") { event.preventDefault(); addUrl(); } }} className="ds-input min-h-12 min-w-0 flex-1" placeholder="https://…" aria-describedby={error ? "product-photo-url-error" : undefined} aria-invalid={!!error} /><button type="button" onClick={addUrl} disabled={busy || !url.trim()} className="ds-button ds-button-secondary min-h-12 gap-ds-sm"><Plus size={16} aria-hidden="true" />Add image</button></div></div>
      {error && <p id="product-photo-url-error" role="alert" className="type-caption mt-ds-sm text-destructive">{error}</p>}
    </section>
    <div className="flex items-start gap-ds-md border border-border bg-secondary p-ds-lg"><Info size={18} className="mt-ds-xs shrink-0 text-muted-foreground" aria-hidden="true" /><p className="type-caption text-muted-foreground">Only use photography you own or are authorized to use. Uploads are optimized and stored in this browser, not a shared image library.</p></div>
  </div>;
}
