import type { Product } from "../../lib/rental-store";

export function ProductPriceConfirmation({ draft, onChange }: { draft: Product; onChange: (value: Product) => void }) {
  return <section aria-labelledby="price-confirmation-title" className="mb-ds-lg border border-border bg-secondary p-ds-lg">
    <h3 id="price-confirmation-title" className="type-label">Rate confirmation</h3>
    <label className="type-body mt-ds-sm flex min-h-12 cursor-pointer items-start gap-ds-md"><input type="checkbox" checked={draft.priceOnRequest === true} onChange={event => onChange({ ...draft, priceOnRequest: event.target.checked })} className="mt-ds-xs size-5 shrink-0 accent-primary" /><span>Price on request · Keep this piece out of calculated quote totals.</span></label>
    <p className="type-caption mt-ds-sm text-muted-foreground">Clear only after confirming the rate and inclusions below. A missing price is never a free rental.</p>
  </section>;
}

export function ProductStockConfirmation({ draft, onChange }: { draft: Product; onChange: (value: Product) => void }) {
  return <section aria-labelledby="stock-confirmation-title" className="mb-ds-lg border border-border bg-secondary p-ds-lg">
    <h3 id="stock-confirmation-title" className="type-label">Availability safeguards</h3>
    <label className="type-body mt-ds-md flex min-h-12 cursor-pointer items-start gap-ds-md"><input type="checkbox" checked={draft.stockUnconfirmed === true} onChange={event => onChange({ ...draft, stockUnconfirmed: event.target.checked })} className="mt-ds-xs size-5 shrink-0 accent-primary" /><span>Stock unconfirmed · Inquiry only</span></label>
    <label className="type-body flex min-h-12 cursor-pointer items-start gap-ds-md"><input type="checkbox" checked={draft.availabilityOnRequest === true} onChange={event => onChange({ ...draft, availabilityOnRequest: event.target.checked })} className="mt-ds-xs size-5 shrink-0 accent-primary" /><span>Studio allocation required · Inquiry only</span></label>
    <p className="type-caption mt-ds-sm text-muted-foreground">Keep allocation enabled for shared finishes or incomplete packages. Count complete rentable units; finishes do not multiply stock.</p>
    <div className="ds-field mt-ds-lg"><label htmlFor="edit-availability-note" className="ds-field-label">Public availability / allocation note</label><textarea id="edit-availability-note" rows={2} maxLength={600} value={draft.availabilityNote ?? ""} onChange={event => onChange({ ...draft, availabilityNote: event.target.value })} className="ds-input w-full" /><p className="type-caption text-muted-foreground">Explain what needs confirmation, without promising live availability.</p></div>
  </section>;
}
