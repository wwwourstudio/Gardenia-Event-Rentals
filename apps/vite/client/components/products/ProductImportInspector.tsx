import { useState } from "react";
import { ArrowDownToLine, ArrowRight, Camera, Check, CircleAlert, X } from "lucide-react";
import { rentalPriceLabel } from "../../lib/rental-pricing";
import { importReadiness } from "../../lib/product-import-review";
import type { ImportField, ImportRow } from "../../lib/rental-import";
import { ImageUpload } from "../ImageUpload";

type Section = "details" | "pricing" | "images" | "listing";
type Props = {
  row: ImportRow; index: number; categories: string[]; suggestion?: string;
  selected: boolean; disabled: boolean; hasNext: boolean;
  valueFor: (index: number, field: ImportField) => string;
  onField: (index: number, field: ImportField, value: string) => void;
  onCategory: (index: number, value: string) => void;
  onPhotos: (index: number, images: string[]) => void;
  onPhotoBusy: (index: number, busy: boolean) => void;
  onStageNext: () => void; onNext: () => void; onClose: () => void; onBrief: () => void;
};

export function ProductImportInspector({ row, index, categories, suggestion, selected, disabled, hasNext, valueFor, onField, onCategory, onPhotos, onPhotoBusy, onStageNext, onNext, onClose, onBrief }: Props) {
  const ready = importReadiness(row, categories);
  const [section, setSection] = useState<Section>(ready.categoryReview || !ready.details || row.errors.length ? "details" : !ready.rate || !ready.stock ? "pricing" : !ready.photos.length ? "images" : "listing");
  return <aside aria-labelledby="import-inspector-title" className="min-w-0 self-start border border-input bg-card">
    <header className="border-b border-border p-ds-lg">
      <div className="flex items-center justify-between gap-ds-sm"><p className="type-caption text-muted-foreground">LISTING REVIEW / CHANGES NOT SAVED</p><button type="button" disabled={disabled} onClick={onClose} aria-label="Close listing review" className="flex size-11 shrink-0 items-center justify-center border border-border"><X size={18} aria-hidden="true" /></button></div>
      <h4 id="import-inspector-title" tabIndex={-1} className="type-label mt-ds-sm break-words text-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">{row.product?.name || "Unnamed product"}</h4>
      <p className="type-caption mt-ds-xs break-all text-muted-foreground">{`Line ${row.row} · ${row.id || "Missing SKU"} · ${row.action}`}</p>
      <p data-ready={ready.complete} data-blocked={!!row.errors.length} className="type-label mt-ds-md inline-flex items-center gap-ds-sm bg-secondary px-ds-sm py-ds-xs text-secondary-foreground data-[ready=true]:bg-success data-[ready=true]:text-success-foreground data-[blocked=true]:bg-warning data-[blocked=true]:text-warning-foreground">{ready.complete ? <Check size={15} aria-hidden="true" /> : <CircleAlert size={15} aria-hidden="true" />}<span>{ready.label}</span></p>
      {row.errors.length > 0 && <ul aria-label="Blocking errors" className="mt-ds-md space-y-ds-sm border-l-2 border-destructive pl-ds-md">{row.errors.map((error, errorIndex) => <li key={errorIndex} className="type-body text-destructive">{error}</li>)}</ul>}
    </header>
    <nav aria-label="Listing review sections" className="import-inspector-navigation grid gap-ds-xs border-b border-border p-ds-sm">
      <button type="button" disabled={disabled} aria-pressed={section === "details"} onClick={() => setSection("details")} className="ds-button ds-button-secondary min-w-0 aria-pressed:bg-primary aria-pressed:text-primary-foreground">Details</button>
      <button type="button" disabled={disabled} aria-pressed={section === "pricing"} onClick={() => setSection("pricing")} className="ds-button ds-button-secondary min-w-0 aria-pressed:bg-primary aria-pressed:text-primary-foreground">Rate & stock</button>
      <button type="button" disabled={disabled} aria-pressed={section === "images"} onClick={() => setSection("images")} className="ds-button ds-button-secondary min-w-0 aria-pressed:bg-primary aria-pressed:text-primary-foreground">Photos</button>
      <button type="button" disabled={disabled} aria-pressed={section === "listing"} onClick={() => setSection("listing")} className="ds-button ds-button-secondary min-w-0 aria-pressed:bg-primary aria-pressed:text-primary-foreground">Readiness</button>
    </nav>
    <fieldset disabled={disabled} className="min-w-0 p-ds-lg">
      <legend className="sr-only">{`Review ${row.product?.name || "product"}`}</legend>
      <div hidden={section !== "details"} className="space-y-ds-md">
        <h5 className="type-label text-lg">Details & category</h5>
        <label className="ds-field min-w-0"><span className="ds-field-label">Category</span><select value={row.product?.category ?? ""} onChange={event => onCategory(index, event.target.value)} className="ds-input w-full"><option value="">Choose category</option>{row.product?.category && !categories.includes(row.product.category) && <option value={row.product.category}>{row.product.category}</option>}{categories.map((category, categoryIndex) => <option key={`${categoryIndex}-${category}`} value={category}>{category}</option>)}</select><span className="type-caption text-muted-foreground">{ready.categoryReview ? "New or fallback category. Match to an existing category, or retain it intentionally." : "Matches an existing rental category."}</span></label>
        {suggestion && suggestion !== row.product?.category && <button type="button" onClick={() => onCategory(index, suggestion)} className="ds-button ds-button-secondary w-full gap-ds-sm whitespace-normal"><Check size={16} className="shrink-0" aria-hidden="true" /><span>{`Use suggested category: ${suggestion}`}</span></button>}
        {row.product?.category !== valueFor(index, "category") && <button type="button" onClick={() => onCategory(index, valueFor(index, "category"))} className="type-label min-h-11 text-left underline underline-offset-4">Restore prepared category</button>}
        <label className="ds-field"><span className="ds-field-label">Product name</span><input value={valueFor(index, "name")} onChange={event => onField(index, "name", event.target.value)} className="ds-input w-full" maxLength={180} /></label>
        <label className="ds-field"><span className="ds-field-label">Description & inclusions</span><textarea value={valueFor(index, "description")} onChange={event => onField(index, "description", event.target.value)} rows={5} className="ds-input w-full resize-y" /></label>
        <label className="ds-field"><span className="ds-field-label">Source measurements & rental notes</span><textarea value={valueFor(index, "dimensions")} onChange={event => onField(index, "dimensions", event.target.value)} rows={3} className="ds-input w-full resize-y" /></label>
        <label className="ds-field"><span className="ds-field-label">SKU / product ID</span><input readOnly={!!row.previous} value={valueFor(index, "id")} onChange={event => onField(index, "id", event.target.value)} maxLength={80} className="ds-input w-full" /><span className="type-caption text-muted-foreground">{row.previous ? "Existing SKU retained to preserve bookings." : "Keep this SKU for future imports."}</span></label>
      </div>
      <div hidden={section !== "pricing"} className="space-y-ds-md">
        <h5 className="type-label text-lg">Verified facts only</h5>
        <p className="type-body text-muted-foreground">Unknown rates or stock stay inquiry-only. Importing does not confirm availability for event dates.</p>
        <label className="ds-field"><span className="ds-field-label">Confirmed daily rate (USD)</span><input type="number" min="0.01" step="0.01" value={valueFor(index, "price")} onChange={event => onField(index, "price", event.target.value)} placeholder="Leave blank if unknown" className="ds-input w-full" /></label>
        <label className="ds-field"><span className="ds-field-label">Confirmed rental-unit stock</span><input type="number" min="0" max="1000000" step="1" value={valueFor(index, "stock")} onChange={event => onField(index, "stock", event.target.value)} placeholder="Leave blank if unknown" className="ds-input w-full" /></label>
        <label className="ds-field"><span className="ds-field-label">Rental unit</span><input value={valueFor(index, "unitLabel")} onChange={event => onField(index, "unitLabel", event.target.value)} placeholder="piece, set of 3…" className="ds-input w-full" /></label>
        {ready.inquiry && <p className="type-body border border-border bg-secondary p-ds-md">{[!ready.rate ? "Rate needs confirmation." : "", !ready.stock ? "Rental-unit quantity needs confirmation." : "", row.product?.availabilityOnRequest ? "Studio allocation is required for this configuration." : "", "Inquiry safeguards remain in place."].filter(Boolean).join(" ")}</p>}
        {row.previous && (row.previous.priceOnRequest || row.previous.stockUnconfirmed || row.previous.availabilityOnRequest) && <p className="type-body text-muted-foreground">Saved safeguards cannot be cleared by CSV. Review them explicitly in the product editor after saving.</p>}
      </div>
      <div hidden={section !== "images"} className="space-y-ds-md">
        <div className="flex flex-wrap items-center justify-between gap-ds-sm"><h5 className="type-label flex items-center gap-ds-sm text-lg"><Camera size={18} aria-hidden="true" />Exact-item photography</h5><span className="type-caption bg-secondary px-ds-sm py-ds-xs">Generation · Not connected</span></div>
        <p className="type-body text-muted-foreground">Upload authorized originals or edited results. Aim for front, left, right and back on a light gray studio background. Supplied images do not verify the views.</p>
        <dl className="grid grid-cols-2 gap-ds-sm border-y border-border py-ds-md sm:grid-cols-4">
          <div><dt className="type-label">01 · Front</dt><dd className="type-caption mt-ds-xs text-muted-foreground">{ready.photos[0] ? "Supplied · verify" : "Not supplied"}</dd></div>
          <div><dt className="type-label">02 · Left</dt><dd className="type-caption mt-ds-xs text-muted-foreground">{ready.photos[1] ? "Supplied · verify" : "Not supplied"}</dd></div>
          <div><dt className="type-label">03 · Right</dt><dd className="type-caption mt-ds-xs text-muted-foreground">{ready.photos[2] ? "Supplied · verify" : "Not supplied"}</dd></div>
          <div><dt className="type-label">04 · Back</dt><dd className="type-caption mt-ds-xs text-muted-foreground">{ready.photos[3] ? "Supplied · verify" : "Not supplied"}</dd></div>
        </dl>
        <button type="button" onClick={onBrief} className="ds-button ds-button-secondary gap-ds-sm"><ArrowDownToLine size={16} aria-hidden="true" />Export editing brief</button>
        <p className="type-caption text-muted-foreground">Manual handoff, not a generation request. The brief includes source details and reference links; uploaded files must be supplied separately. Never invent unseen sides.</p>
        <ImageUpload id={`import-photos-${index}`} label="Upload product photos" disabled={disabled} images={ready.photos} onChange={images => onPhotos(index, images)} onBusyChange={busy => onPhotoBusy(index, busy)} />
        <details><summary className="type-label min-h-11 cursor-pointer py-ds-sm underline underline-offset-4">Use authorized photo URLs</summary><div className="mt-ds-md space-y-ds-md">
          <label className="ds-field"><span className="ds-field-label">Front / cover URL</span><input type="url" value={valueFor(index, "image").startsWith("data:") ? "" : valueFor(index, "image")} onChange={event => onField(index, "image", event.target.value)} placeholder="https://…" className="ds-input w-full" /></label>
          <label className="ds-field"><span className="ds-field-label">Left URL</span><input type="url" value={valueFor(index, "imageLeft").startsWith("data:") ? "" : valueFor(index, "imageLeft")} onChange={event => onField(index, "imageLeft", event.target.value)} placeholder="https://…" className="ds-input w-full" /></label>
          <label className="ds-field"><span className="ds-field-label">Right URL</span><input type="url" value={valueFor(index, "imageRight").startsWith("data:") ? "" : valueFor(index, "imageRight")} onChange={event => onField(index, "imageRight", event.target.value)} placeholder="https://…" className="ds-input w-full" /></label>
          <label className="ds-field"><span className="ds-field-label">Back URL</span><input type="url" value={valueFor(index, "imageBack").startsWith("data:") ? "" : valueFor(index, "imageBack")} onChange={event => onField(index, "imageBack", event.target.value)} placeholder="https://…" className="ds-input w-full" /></label>
        </div></details>
      </div>
      <div hidden={section !== "listing"} className="space-y-ds-md">
        <h5 className="type-label text-lg">Listing readiness</h5>
        <ul className="divide-y divide-border border-y border-border">
          <li className="type-body flex justify-between gap-ds-md py-ds-sm"><span>Import validation</span><span>{row.errors.length ? `${row.errors.length} blockers` : "Passed"}</span></li>
          <li className="type-body flex justify-between gap-ds-md py-ds-sm"><span>Name & description</span><span>{ready.details ? "Present · review copy" : "Missing details"}</span></li>
          <li className="type-body flex justify-between gap-ds-md py-ds-sm"><span>Category</span><span>{ready.categoryReview ? "Review placement" : "Existing category"}</span></li>
          <li className="type-body flex justify-between gap-ds-md py-ds-sm"><span>Rate & quantity</span><span>{ready.inquiry ? "Inquiry safeguards" : "Provided · verify facts"}</span></li>
          <li className="type-body flex justify-between gap-ds-md py-ds-sm"><span>Product photos</span><span>{`${ready.photos.length} supplied · verify item`}</span></li>
        </ul>
        <label className="ds-field"><span className="ds-field-label">Visibility on save</span><select value={row.product?.active ? "true" : "false"} onChange={event => onField(index, "active", event.target.value)} className="ds-input w-full"><option value="true">Active · Local Rentals preview</option><option value="false">Archived · Keep hidden</option></select></label>
        <div className="border border-border bg-muted/30 p-ds-lg"><p className="type-caption text-muted-foreground">CUSTOMER-FACING SUMMARY</p><p className="type-label mt-ds-sm">{row.product?.name || "Product name missing"}</p><p className="type-body mt-ds-sm">{row.product ? rentalPriceLabel(row.product) : "Price on request"}</p><p className="type-body mt-ds-sm text-muted-foreground">{row.product?.active ? ready.inquiry ? "Inquiry required · Studio confirmation before quoting" : "Quote request · Select event dates to check stock" : "Archived · Not shown in Rentals"}</p></div>
        <p className="type-body text-muted-foreground">Saving updates this browser only. A separate website release is needed for other visitors. Missing photos and unknown facts are never treated as verified.</p>
      </div>
      {row.previous && <details className="mt-ds-lg border-t border-border pt-ds-sm"><summary className="type-label min-h-11 cursor-pointer py-ds-sm">Compare with saved product</summary><dl className="space-y-ds-md py-ds-sm">
        <div><dt className="type-caption text-muted-foreground">Changed fields</dt><dd className="type-body">{row.changes.join(", ") || "None"}</dd></div>
        <div><dt className="type-caption text-muted-foreground">Daily rate · saved → prepared</dt><dd className="type-body">{`${rentalPriceLabel(row.previous)} → ${row.product ? rentalPriceLabel(row.product) : "To confirm"}`}</dd></div>
        <div><dt className="type-caption text-muted-foreground">Stock · saved → prepared</dt><dd className="type-body">{`${row.previous.stockUnconfirmed ? "Unconfirmed" : row.previous.stock} → ${row.product?.stockUnconfirmed ? "Unconfirmed" : row.product?.stock}`}</dd></div>
        <div><dt className="type-caption text-muted-foreground">Saved category / visibility</dt><dd className="type-body">{`${row.previous.category} · ${row.previous.active ? "Active" : "Archived"}`}</dd></div>
        <div><dt className="type-caption text-muted-foreground">Saved description</dt><dd className="type-body">{row.previous.description || "Not provided"}</dd></div>
        <div><dt className="type-caption text-muted-foreground">Saved measurements / terms</dt><dd className="type-body">{row.previous.dimensions || "Not provided"}</dd></div>
      </dl></details>}
      {row.warnings.length > 0 && <details className="mt-ds-sm"><summary className="type-label min-h-11 cursor-pointer py-ds-sm">{`Source & preparation notes (${row.warnings.length})`}</summary><ul className="list-inside list-disc space-y-ds-sm">{row.warnings.map((warning, warningIndex) => <li key={warningIndex} className="type-body text-muted-foreground">{warning}</li>)}</ul></details>}
    </fieldset>
    <footer className="border-t border-border bg-muted/30 p-ds-lg"><p className="type-caption mb-ds-md text-muted-foreground">{selected ? "Selected for final approval. Nothing saved yet." : "Not selected. Stage this row to include it in final approval."}</p><div className="flex flex-wrap gap-ds-sm"><button type="button" disabled={disabled || !ready.eligible} onClick={onStageNext} className="ds-button ds-button-primary gap-ds-sm"><Check size={16} aria-hidden="true" /><span>{hasNext ? "Stage & review next" : "Stage for save"}</span></button><button type="button" disabled={disabled || !hasNext} onClick={onNext} className="ds-button ds-button-secondary gap-ds-sm">Next row<ArrowRight size={16} aria-hidden="true" /></button></div></footer>
  </aside>;
}
