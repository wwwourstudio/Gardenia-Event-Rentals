import { ArrowUpRight, Check, CircleAlert, Eye, ImageIcon } from "lucide-react";
import { money, useRentals, type Product } from "../../lib/rental-store";
import { rentalPriceLabel } from "../../lib/rental-pricing";
import { productReadiness } from "../../lib/product-readiness";
import type { ProductEditorSection } from "../ProductEditor";

export function ProductEditorPreview({ draft, onSection }: { draft: Product; onSection: (section: ProductEditorSection) => void }) {
  const { settings } = useRentals();
  const ready = productReadiness(draft);
  const rule = draft.paymentRule ?? settings.categoryPayments?.[draft.category] ?? { type: settings.depositType, value: settings.depositValue };
  const paymentSource = draft.paymentRule ? "Product minimum" : settings.categoryPayments?.[draft.category] ? "Category minimum" : "Studio minimum";
  return <aside className="min-w-0 space-y-ds-lg" aria-label="Product preview and listing checks">
    <section className="border border-border bg-card">
      <div className="flex items-center justify-between gap-ds-sm border-b border-border px-ds-lg py-ds-md"><h3 className="type-label flex items-center gap-ds-sm"><Eye size={16} aria-hidden="true" />Storefront preview</h3><span className="type-caption text-muted-foreground">Draft</span></div>
      <div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden bg-muted">
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-ds-sm p-ds-lg"><ImageIcon size={28} strokeWidth={1} className="text-muted-foreground" aria-hidden="true" /><p className="type-caption text-muted-foreground">Photo pending</p></div>
        {draft.image && <img key={draft.image} src={draft.image} alt={draft.name || "Product photography preview"} onError={event => { event.currentTarget.hidden = true; }} className="relative h-full w-full object-contain" />}
      </div>
      <div className="p-ds-lg">
        <p className="type-caption text-muted-foreground">{draft.category || "Category not selected"}</p>
        <h4 className="type-label mt-ds-sm break-words text-lg">{draft.name.trim() || "Your product name"}</h4>
        <p className="type-body mt-ds-sm font-semibold tabular-nums">{rentalPriceLabel(draft)}</p>
        {ready.rate && <p className="type-caption text-muted-foreground">{`Per ${draft.unitLabel || "piece"} / event day`}</p>}
        <p className="type-body mt-ds-md line-clamp-2 text-muted-foreground">{draft.description.trim() || "Add a clear description and inclusions."}</p>
        <p data-inquiry={ready.inquiry} className="type-label mt-ds-md border-t border-border pt-ds-md text-muted-foreground data-[inquiry=true]:text-warning-foreground">{ready.inquiry ? "Inquiry · Studio confirmation" : "Select dates & request a quote"}</p>
      </div>
    </section>
    <section className="border border-border bg-card p-ds-lg" aria-labelledby="editor-checklist-heading">
      <h3 id="editor-checklist-heading" className="type-label">Listing checks</h3>
      <p className="type-caption mt-ds-xs text-muted-foreground">Supplied data, not independent verification.</p>
      <ul className="mt-ds-md divide-y divide-border">
        <li><button type="button" onClick={() => onSection("details")} className="type-caption flex min-h-12 w-full items-center gap-ds-sm text-left hover:bg-muted">{ready.essentials ? <Check size={16} className="shrink-0 text-success-foreground" aria-label="Supplied" /> : <CircleAlert size={16} className="shrink-0 text-warning-foreground" aria-label="Missing" />}Name, copy & category<ArrowUpRight size={14} className="ml-auto shrink-0" aria-hidden="true" /></button></li>
        <li><button type="button" onClick={() => onSection("images")} className="type-caption flex min-h-12 w-full items-center gap-ds-sm text-left hover:bg-muted">{ready.photos.length ? <Check size={16} className="shrink-0 text-success-foreground" aria-label="Supplied" /> : <CircleAlert size={16} className="shrink-0 text-warning-foreground" aria-label="Missing" />}<span>{`${ready.photos.length} / 4 images supplied`}</span><ArrowUpRight size={14} className="ml-auto shrink-0" aria-hidden="true" /></button></li>
        <li><button type="button" onClick={() => onSection("pricing")} className="type-caption flex min-h-12 w-full items-center gap-ds-sm text-left hover:bg-muted">{ready.rate ? <Check size={16} className="shrink-0 text-success-foreground" aria-label="Supplied" /> : <CircleAlert size={16} className="shrink-0 text-warning-foreground" aria-label="Inquiry" />}<span>{ready.rate ? "Rental rate supplied" : "Price on request / review"}</span><ArrowUpRight size={14} className="ml-auto shrink-0" aria-hidden="true" /></button></li>
        <li><button type="button" onClick={() => onSection("inventory")} className="type-caption flex min-h-12 w-full items-center gap-ds-sm text-left hover:bg-muted">{ready.stock ? <Check size={16} className="shrink-0 text-success-foreground" aria-label="Supplied" /> : <CircleAlert size={16} className="shrink-0 text-warning-foreground" aria-label="Unconfirmed" />}<span>{ready.stock ? `${draft.stock} rentable units` : "Stock unconfirmed"}</span><ArrowUpRight size={14} className="ml-auto shrink-0" aria-hidden="true" /></button></li>
        <li><button type="button" onClick={() => onSection("publishing")} className="type-caption flex min-h-12 w-full items-center gap-ds-sm text-left hover:bg-muted"><Eye size={16} className="shrink-0" aria-hidden="true" /><span>{draft.active ? "Active in preview after save" : "Archived after save"}</span><ArrowUpRight size={14} className="ml-auto shrink-0" aria-hidden="true" /></button></li>
      </ul>
      <dl className="mt-ds-md border-t border-border pt-ds-md"><dt className="type-caption text-muted-foreground">{paymentSource}</dt><dd className="type-body mt-ds-xs">{rule.value > 0 ? rule.type === "percent" ? `${rule.value}% of applicable rental lines` : `${money(rule.value)} per line` : "Not configured"}</dd></dl>
      <p className="type-caption mt-ds-sm text-muted-foreground">Final fees and minimums are calculated in the quote. This preview is not a checkout total.</p>
    </section>
  </aside>;
}
