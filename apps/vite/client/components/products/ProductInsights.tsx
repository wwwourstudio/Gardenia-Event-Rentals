import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight, CalendarDays, Image, Layers3, Settings2, Tags } from "lucide-react";
import { type Product } from "../../lib/rental-store";

type Props = { products: Product[]; categories: string[]; category: string; onCategory: (value: string) => void; onReview: (filter: "missing-photo" | "zero-stock") => void };

export function ProductInsights({ products, categories, category, onCategory, onReview }: Props) {
  const active = products.filter(product => product.active);
  const missing = active.filter(product => !product.image.trim()).length;
  const zeroStock = active.filter(product => product.stock === 0).length;
  const withPhotos = active.length - missing;

  return <aside aria-label="Catalog checks and related tools" className="owner-product-insights grid min-w-0 content-start gap-ds-lg">
    <section className="border border-border bg-card p-ds-lg">
      <div className="flex flex-wrap items-center justify-between gap-ds-sm"><h2 className="type-label text-body">Listing checks</h2><p className="type-caption tabular-nums text-muted-foreground">{`${withPhotos} / ${active.length} cover photos`}</p></div>
      <div className="mt-ds-md h-1.5 overflow-hidden rounded-full bg-muted" role="progressbar" aria-label="Active listings with cover photos" aria-valuemin={0} aria-valuemax={Math.max(1, active.length)} aria-valuenow={withPhotos}><div className="h-full bg-primary" style={{ width: `${active.length ? withPhotos / active.length * 100 : 0}%` }} /></div>
      <div className="mt-ds-md divide-y divide-border">
        <button type="button" disabled={!missing} onClick={() => onReview("missing-photo")} className="flex min-h-12 w-full items-center gap-ds-sm py-ds-sm text-left hover:bg-muted/40 disabled:cursor-default disabled:opacity-60"><Image size={16} strokeWidth={1.5} className="shrink-0 text-muted-foreground" aria-hidden="true" /><span className="type-caption flex-1">Missing photos</span><span className="type-label tabular-nums">{missing}</span><ArrowRight size={14} aria-hidden="true" /></button>
        <button type="button" disabled={!zeroStock} onClick={() => onReview("zero-stock")} className="flex min-h-12 w-full items-center gap-ds-sm py-ds-sm text-left hover:bg-muted/40 disabled:cursor-default disabled:opacity-60"><Layers3 size={16} strokeWidth={1.5} className="shrink-0 text-muted-foreground" aria-hidden="true" /><span className="type-caption flex-1">No inventory set</span><span className="type-label tabular-nums">{zeroStock}</span><ArrowRight size={14} aria-hidden="true" /></button>
      </div>
      <p className="type-caption mt-ds-sm text-muted-foreground">Photo coverage is not a pricing or availability check.</p>
    </section>
    <section className="border border-border bg-card p-ds-lg">
      <h2 className="type-label text-body">Collection tools</h2>
      <nav aria-label="Related catalog workspaces" className="mt-ds-md divide-y divide-border">
        <Link to="/dashboard/categories" className="flex min-h-12 items-center gap-ds-sm text-muted-foreground hover:text-foreground"><Tags size={17} strokeWidth={1.5} aria-hidden="true" /><span className="type-caption flex-1">{`Manage categories (${categories.length})`}</span><ArrowUpRight size={15} aria-hidden="true" /></Link>
        <Link to="/dashboard/calendar" className="flex min-h-12 items-center gap-ds-sm text-muted-foreground hover:text-foreground"><CalendarDays size={17} strokeWidth={1.5} aria-hidden="true" /><span className="type-caption flex-1">Inventory calendar &amp; date blocks</span><ArrowUpRight size={15} aria-hidden="true" /></Link>
        <Link to="/dashboard/settings" className="flex min-h-12 items-center gap-ds-sm text-muted-foreground hover:text-foreground"><Settings2 size={17} strokeWidth={1.5} aria-hidden="true" /><span className="type-caption flex-1">Pricing &amp; payment settings</span><ArrowUpRight size={15} aria-hidden="true" /></Link>
      </nav>
      {category !== "all" && <button type="button" onClick={() => onCategory("all")} className="type-caption mt-ds-sm min-h-11 text-muted-foreground underline underline-offset-4">Clear category filter</button>}
    </section>
  </aside>;
}
