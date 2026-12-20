import { ArrowUpRight, CircleAlert, Layers3, Package, CalendarDays } from "lucide-react";
import { displayDate, type Product } from "../../lib/rental-store";

export function ProductOverview({ products, date, availability, onActive, onAttention, attentionCount }: { products: Product[]; date: string; availability: (id: string) => number; onActive: () => void; onAttention: () => void; attentionCount?: number }) {
  const active = products.filter(product => product.active);
  const units = active.reduce((sum, product) => sum + product.stock, 0);
  const free = active.reduce((sum, product) => sum + availability(product.id), 0);
  const attention = attentionCount ?? active.filter(product => !product.image.trim() || product.stock === 0).length;

  return <section aria-label="Local catalog overview" className="catalog-overview grid grid-cols-2 border border-border bg-card lg:grid-cols-4">
    <button type="button" onClick={onActive} className="group min-w-0 border-b border-r border-border p-ds-md text-left hover:bg-muted/40 lg:border-b-0 lg:p-ds-lg">
      <span className="flex items-center justify-between gap-ds-sm"><span className="type-label text-muted-foreground">Active products</span><Package size={17} strokeWidth={1.5} className="text-muted-foreground" aria-hidden="true" /></span>
      <span className="mt-ds-sm flex items-baseline gap-ds-sm"><span className="owner-metric tabular-nums">{active.length.toLocaleString()}</span><span className="type-caption text-muted-foreground">{`/ ${products.length} total`}</span></span>
      <span className="type-caption mt-ds-sm flex items-center justify-between gap-ds-sm text-muted-foreground"><span>{`${products.length - active.length} archived`}</span><ArrowUpRight size={14} aria-hidden="true" /></span>
    </button>
    <div className="min-w-0 border-b border-border p-ds-md lg:border-b-0 lg:border-r lg:p-ds-lg">
      <div className="flex items-center justify-between gap-ds-sm"><h2 className="type-label text-muted-foreground">Recorded inventory</h2><Layers3 size={17} strokeWidth={1.5} className="text-muted-foreground" aria-hidden="true" /></div>
      <p className="owner-metric mt-ds-sm tabular-nums">{units.toLocaleString()}</p>
      <p className="type-caption mt-ds-sm text-muted-foreground">Listed units · not verified stock</p>
    </div>
    <div className="min-w-0 border-r border-border p-ds-md lg:p-ds-lg">
      <div className="flex items-center justify-between gap-ds-sm"><h2 className="type-label text-muted-foreground">Unallocated units</h2><CalendarDays size={17} strokeWidth={1.5} className="text-muted-foreground" aria-hidden="true" /></div>
      <p className="owner-metric mt-ds-sm tabular-nums">{free.toLocaleString()}</p>
      <p className="type-caption mt-ds-sm text-muted-foreground">{`${displayDate(date)} · local records`}</p>
    </div>
    <button type="button" onClick={onAttention} className="group min-w-0 bg-secondary/60 p-ds-md text-left hover:bg-secondary lg:p-ds-lg">
      <span className="flex items-center justify-between gap-ds-sm"><span className="type-label text-secondary-foreground">Needs attention</span><CircleAlert size={17} strokeWidth={1.5} className="text-secondary-foreground" aria-hidden="true" /></span>
      <span className="owner-metric mt-ds-sm block tabular-nums">{attention.toLocaleString()}</span>
      <span className="type-caption mt-ds-sm flex items-center justify-between gap-ds-sm text-secondary-foreground"><span>Review listing issues</span><ArrowUpRight size={14} aria-hidden="true" /></span>
    </button>
  </section>;
}
