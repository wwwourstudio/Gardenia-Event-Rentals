import { useEffect, useRef } from "react";
import { Check, ChevronLeft, ChevronRight, Eye, Image, Pencil, Plus } from "lucide-react";
import { displayDate, useRentals, type Product } from "../../lib/rental-store";
import { inventoryUsage } from "../../lib/inventory-calendar";
import type { ProductVisibility } from "../../lib/product-workflow";
import type { ProductEditorSection } from "../ProductEditor";
import type { QuickEditField } from "./ProductQuickEdit";
import { ProductEmptyState } from "./ProductEmptyState";
import { ProductStockStatus } from "./ProductStockStatus";
import { TableScrollRegion } from "../dashboard/TableScrollRegion";
import { needsRentalInquiry, rentalPriceLabel } from "../../lib/rental-pricing";

type CatalogProps = {
  products: Product[]; total: number; hasProducts: boolean; view: "list" | "grid";
  selected: Set<string>; page: number; pageSize: number; date: string;
  onSelect: (id: string) => void; onSelectPage: () => void;
  onPage: (page: number) => void; onPageSize: (size: number) => void;
  onEdit: (product: Product | null, section?: ProductEditorSection) => void; onInspect: (product: Product) => void; onReset: () => void;
  onQuickEdit?: (product: Product, field: QuickEditField) => void;
  query?: string; category?: string; status?: ProductVisibility; additionalFilters?: boolean; outsideMatches?: number;
  onClearSearch?: () => void; onShowMatches?: () => void;
};

export function ProductCatalog({ products, total, hasProducts, view, selected, page, pageSize, date, onSelect, onSelectPage, onPage, onPageSize, onEdit, onInspect, onReset, onQuickEdit, query = "", category = "all", status = "all", additionalFilters = false, outsideMatches = 0, onClearSearch = onReset, onShowMatches = onReset }: CatalogProps) {
  const { orders, blocks } = useRentals();
  const checkbox = useRef<HTMLInputElement>(null);
  const allSelected = products.length > 0 && products.every(product => selected.has(product.id));
  const someSelected = products.some(product => selected.has(product.id));
  useEffect(() => { if (checkbox.current) checkbox.current.indeterminate = someSelected && !allSelected; }, [someSelected, allSelected]);
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const quickEdit = (product: Product, field: QuickEditField) => { if (needsRentalInquiry(product)) onEdit(product, "details"); else if (onQuickEdit) onQuickEdit(product, field); else onEdit(product, field === "stock" ? "inventory" : "pricing"); };

  if (!products.length) return <ProductEmptyState hasProducts={hasProducts} query={query} category={category} status={status} hasFilters={additionalFilters} outsideMatches={outsideMatches} onReset={onReset} onClearSearch={onClearSearch} onShowMatches={onShowMatches} onEdit={onEdit} />;

  return <>
    <div className="flex flex-wrap items-center justify-between gap-ds-sm border-b border-border px-ds-lg py-ds-xs">
      <label className="flex min-h-11 cursor-pointer items-center gap-ds-sm"><input ref={checkbox} type="checkbox" checked={allSelected} onChange={onSelectPage} className="size-4 cursor-pointer accent-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring" /><span className="type-caption">Select page</span></label>
      <p className="type-caption text-muted-foreground">{`${displayDate(date)} · Select a product name for full details`}</p>
    </div>
    {view === "list" && <TableScrollRegion label="Rental products" className="catalog-desktop-table">
      <table className="catalog-records w-full table-fixed border-collapse text-left">
        <caption className="sr-only">Rental product library. Local availability subtracts bookings and inventory holds on the selected date. Click the product name for full details, the rate to edit pricing, or inventory status to review commitments.</caption>
        <colgroup><col className="w-[4%]" /><col className="w-[33%]" /><col className="w-[15%]" /><col className="w-[23%]" /><col className="w-[10%]" /><col className="w-[15%]" /></colgroup>
        <thead><tr className="border-b border-border bg-muted/40">
          <th scope="col" className="py-ds-md pl-ds-lg"><span className="sr-only">Select</span></th>
          <th scope="col" className="type-label px-ds-md py-ds-md text-muted-foreground">Product</th>
          <th scope="col" className="type-label px-ds-md py-ds-md text-right text-muted-foreground">Base rate / day</th>
          <th scope="col" className="type-label px-ds-lg py-ds-md text-muted-foreground">Inventory</th>
          <th scope="col" className="type-label px-ds-sm py-ds-md text-muted-foreground">Storefront</th>
          <th scope="col" className="type-label py-ds-md pr-ds-lg text-right text-muted-foreground">Actions</th>
        </tr></thead>
        <tbody>{products.map((product, index) => {
          const usage = inventoryUsage(product, date, orders, blocks);
          return <tr key={product.id} data-selected={selected.has(product.id)} className={`border-b border-border last:border-b-0 hover:bg-muted/25 data-[selected=true]:bg-accent/60 ${product.className ?? ""}`}>
            <td className="py-ds-md pl-ds-lg"><label className="flex min-h-11 cursor-pointer items-center"><input type="checkbox" checked={selected.has(product.id)} onChange={() => onSelect(product.id)} aria-label={`Select ${product.name}`} className="size-4 cursor-pointer accent-primary focus-visible:outline-2 focus-visible:outline-ring" /></label></td>
            <td className="px-ds-md py-ds-md"><div className="flex items-center gap-ds-md">
              <button type="button" onClick={() => product.image ? onInspect(product) : onEdit(product, "images")} aria-label={product.image ? `Preview ${product.name}` : `Add missing photo for ${product.name}`} title={product.image ? "Preview product" : "Add missing photo"} className="relative flex size-16 shrink-0 flex-col items-center justify-center gap-ds-xs overflow-hidden border border-border bg-muted/40 text-muted-foreground hover:border-input focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"><Image size={20} strokeWidth={1.3} aria-hidden="true" />{!product.image && <span className="type-caption">Add photo</span>}{product.image && <img key={product.image} src={product.image} alt="" loading="lazy" className="absolute inset-0 size-full object-cover" onError={event => { event.currentTarget.hidden = true; }} />}</button>
              <div className="min-w-0"><h3 className="type-label text-body"><button type="button" onClick={() => onEdit(product)} className="min-h-11 text-left underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring">{product.name}</button></h3><p className="type-caption text-muted-foreground">{`${product.category} · ${product.id}`}</p></div>
            </div></td>
            <td className="px-ds-md py-ds-md text-right"><button type="button" onClick={() => quickEdit(product, "price")} aria-label={`Edit daily rate for ${product.name}, currently ${rentalPriceLabel(product)}`} className="type-label min-h-11 tabular-nums underline decoration-border underline-offset-4 hover:decoration-foreground focus-visible:outline-2 focus-visible:outline-ring">{rentalPriceLabel(product)}</button><p className="type-caption text-muted-foreground">{product.priceOnRequest ? "Inquiry only" : product.priceRules?.length ? `${product.priceRules.length} date ${product.priceRules.length === 1 ? "rule" : "rules"}` : `Per ${product.unitLabel || "unit"}`}</p></td>
            <td className="px-ds-lg py-ds-md"><button type="button" onClick={() => onEdit(product, "inventory")} aria-label={`Review inventory and dates for ${product.name}`} title="Review quantities, date commitments and allocation rules" className="min-h-11 text-left underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring"><ProductStockStatus product={product} usage={usage} compact /></button></td>
            <td className="px-ds-sm py-ds-md"><span data-active={product.active} className="type-caption inline-flex items-center gap-ds-xs whitespace-nowrap rounded-sm bg-muted px-ds-sm py-ds-xs text-muted-foreground data-[active=true]:bg-success data-[active=true]:text-success-foreground">{product.active && <Check size={12} aria-hidden="true" />}<span>{product.active ? "Active" : "Archived"}</span></span>{product.featured && <p className="type-caption mt-ds-xs text-muted-foreground">Featured</p>}</td>
            <td className="py-ds-md pr-ds-lg"><div className="flex items-center justify-end gap-ds-xs">
              <button type="button" onClick={() => onInspect(product)} className="flex size-11 shrink-0 items-center justify-center text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring" aria-label={`Quick view ${product.name}`} title="Quick view"><Eye size={17} strokeWidth={1.5} aria-hidden="true" /></button>
              <button type="button" onClick={() => quickEdit(product, "stock")} aria-label={`Quick edit ${product.name}`} title="Edit rate and quantity" className="type-label flex min-h-11 items-center justify-center gap-ds-xs border border-input bg-card px-ds-sm hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"><Pencil size={14} strokeWidth={1.5} className="shrink-0" aria-hidden="true" /><span>Edit</span></button>
            </div></td>
          </tr>;
        })}</tbody>
      </table>
    </TableScrollRegion>}

    <div data-view={view} className="catalog-responsive-items grid gap-ds-md p-ds-md lg:gap-ds-lg lg:p-ds-lg">
      {products.map((product, index) => {
        const usage = inventoryUsage(product, date, orders, blocks);
        return <article key={product.id} data-view={view} data-selected={selected.has(product.id)} className={`catalog-product-card min-w-0 overflow-hidden border border-border bg-card data-[selected=true]:border-primary data-[selected=true]:bg-accent/30 ${product.className ?? ""}`}>
          <div className="flex items-center justify-between gap-ds-sm border-b border-border px-ds-md py-ds-xs"><label className="flex min-h-11 cursor-pointer items-center gap-ds-sm"><input type="checkbox" checked={selected.has(product.id)} onChange={() => onSelect(product.id)} aria-label={`Select ${product.name}`} className="size-4 accent-primary" /><span className="type-caption">Select</span></label><span data-active={product.active} className="type-caption inline-flex items-center gap-ds-xs bg-muted px-ds-sm py-ds-xs text-muted-foreground data-[active=true]:bg-success data-[active=true]:text-success-foreground">{product.active && <Check size={12} aria-hidden="true" />}<span>{product.active ? "Active" : "Archived"}</span></span></div>
          <div className="catalog-card-identity flex items-center gap-ds-md p-ds-md">
            <button type="button" onClick={() => product.image ? onInspect(product) : onEdit(product, "images")} aria-label={product.image ? `Preview ${product.name}` : `Add missing photo for ${product.name}`} className="catalog-card-image relative flex size-16 shrink-0 flex-col items-center justify-center gap-ds-xs overflow-hidden border border-border bg-muted/40 text-muted-foreground"><Image size={22} strokeWidth={1.2} aria-hidden="true" />{!product.image && <span className="type-caption inline-flex items-center gap-ds-xs"><Plus size={12} aria-hidden="true" />Photo</span>}{product.image && <img key={product.image} src={product.image} alt="" loading="lazy" className="absolute inset-0 size-full object-cover" onError={event => { event.currentTarget.hidden = true; }} />}</button>
            <div className="min-w-0"><p className="type-caption text-muted-foreground">{product.category}</p><h3 className="type-label text-body"><button type="button" onClick={() => onEdit(product)} className="min-h-11 break-words text-left hover:underline">{product.name}</button></h3><p className="type-caption break-words text-muted-foreground">{product.id}</p></div>
          </div>
          <div className="grid grid-cols-2 items-start gap-ds-md border-t border-border p-ds-md">
            <div><button type="button" onClick={() => quickEdit(product, "price")} aria-label={`Edit daily rate for ${product.name}`} className="type-label min-h-11 tabular-nums underline decoration-border underline-offset-4">{rentalPriceLabel(product)}</button><p className="type-caption text-muted-foreground">{product.priceOnRequest ? "Studio quote" : `Per ${product.unitLabel || "unit"} / day`}</p></div>
            <button type="button" onClick={() => onEdit(product, "inventory")} aria-label={`Review inventory for ${product.name}`} className="min-h-11 text-left"><ProductStockStatus product={product} usage={usage} compact /></button>
          </div>
          <div className="flex items-center justify-between gap-ds-sm border-t border-border px-ds-md py-ds-sm"><button type="button" onClick={() => onInspect(product)} className="type-caption flex min-h-11 items-center gap-ds-sm text-muted-foreground hover:text-foreground"><Eye size={16} aria-hidden="true" />Quick view</button><button type="button" onClick={() => quickEdit(product, "stock")} className="ds-button ds-button-secondary gap-ds-sm"><Pencil size={14} aria-hidden="true" />Edit product</button></div>
        </article>;
      })}
    </div>

    <footer className="flex flex-wrap items-center justify-between gap-ds-md border-t border-border px-ds-lg py-ds-md">
      <div className="flex flex-wrap items-center gap-ds-lg"><p className="type-caption text-muted-foreground">{`${(page - 1) * pageSize + 1}–${Math.min(page * pageSize, total)} of ${total} products`}</p><div className="flex items-center gap-ds-sm"><label htmlFor="products-page-size" className="type-caption text-muted-foreground">Per page</label><select id="products-page-size" value={pageSize} onChange={event => onPageSize(Number(event.target.value))} className="ds-input min-h-11"><option value={12}>12</option><option value={24}>24</option><option value={48}>48</option></select></div></div>
      <nav aria-label="Product pagination" className="owner-pagination flex items-center gap-ds-sm"><button type="button" onClick={() => onPage(page - 1)} disabled={page === 1} className="flex size-11 items-center justify-center border border-input hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40" aria-label="Previous page"><ChevronLeft size={17} aria-hidden="true" /></button><p className="type-caption px-ds-sm tabular-nums">{`${page} / ${pages}`}</p><button type="button" onClick={() => onPage(page + 1)} disabled={page === pages} className="flex size-11 items-center justify-center border border-input hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40" aria-label="Next page"><ChevronRight size={17} aria-hidden="true" /></button></nav>
    </footer>
  </>;
}
