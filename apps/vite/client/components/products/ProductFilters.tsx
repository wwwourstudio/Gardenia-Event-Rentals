import { useEffect, useRef, useState } from "react";
import { CalendarDays, Grid2X2, List, Search, SlidersHorizontal, X } from "lucide-react";
import { dateAfter } from "../../lib/rental-store";
import { stockLabels, type StockFilter, type ProductVisibility } from "../../lib/product-workflow";

export type { StockFilter } from "../../lib/product-workflow";

type Props = {
  query: string; onQuery: (value: string) => void;
  date: string; onDate: (value: string) => void;
  stock: StockFilter; onStock: (value: StockFilter) => void;
  sort: string; onSort: (value: string) => void;
  view: "list" | "grid"; onView: (value: "list" | "grid") => void;
  category: string; categories: string[]; onCategory: (value: string) => void; onClearCategory: () => void;
  onReset: () => void; hasFilters: boolean; total: number;
  visibility?: ProductVisibility; onClearVisibility?: () => void;
  stockCounts?: Record<StockFilter, number>;
};

export function ProductFilters({ query, onQuery, date, onDate, stock, onStock, sort, onSort, view, onView, category, categories, onCategory, onClearCategory, onReset, hasFilters, total, visibility = "all", onClearVisibility, stockCounts }: Props) {
  const search = useRef<HTMLInputElement>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  useEffect(() => {
    const shortcut = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey || target.closest("input, textarea, select, [contenteditable=true], dialog[open]")) return;
      if (document.querySelector("dialog[open]")) return;
      event.preventDefault(); search.current?.focus();
    };
    document.addEventListener("keydown", shortcut);
    return () => document.removeEventListener("keydown", shortcut);
  }, []);
  const labelWithCount = (key: StockFilter) => stockCounts ? `${stockLabels[key]} (${stockCounts[key]})` : stockLabels[key];
  const visibilityLabel = visibility === "attention" ? "Needs attention" : visibility === "archived" ? "Archived" : "Active";

  return <div data-filters-open={filtersOpen} className="catalog-filter-panel border-b border-border">
    <div className="catalog-search-row grid items-end gap-ds-md p-ds-lg">
      <div className="catalog-filter-search ds-field min-w-0">
        <label htmlFor="products-search" className="ds-field-label">Search products</label>
        <div className="relative">
          <Search size={18} className="pointer-events-none absolute left-0 top-1/2 ml-ds-md -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <input ref={search} id="products-search" type="search" autoComplete="off" value={query} onChange={event => onQuery(event.target.value)} onKeyDown={event => { if (event.key === "Escape" && query) { event.preventDefault(); onQuery(""); } }} aria-controls="products-results" className="ds-input min-h-12 w-full pl-ds-2xl pr-ds-2xl" placeholder="Search by name, SKU or details…" />
          {query ? <button type="button" onClick={() => { onQuery(""); search.current?.focus(); }} aria-label="Clear search" className="absolute right-0 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center text-muted-foreground hover:text-foreground"><X size={17} aria-hidden="true" /></button> : <kbd className="type-caption pointer-events-none absolute right-0 top-1/2 mr-ds-md hidden -translate-y-1/2 border border-border px-ds-sm text-muted-foreground lg:block">/</kbd>}
        </div>
      </div>
      <div id="catalog-filter-category" className="catalog-advanced-field ds-field min-w-0"><label htmlFor="products-category" className="ds-field-label">Category</label><select id="products-category" value={category} onChange={event => onCategory(event.target.value)} className="ds-input min-h-12 w-full bg-card"><option value="all">All categories</option>{categories.map((item, index) => <option key={item} value={item}>{item}</option>)}</select></div>
      <div id="catalog-filter-stock" className="catalog-advanced-field ds-field min-w-0"><label htmlFor="products-stock" className="ds-field-label">Inventory status</label><select id="products-stock" value={stock} onChange={event => onStock(event.target.value as StockFilter)} className="ds-input min-h-12 w-full bg-card">
        <option value="all">{labelWithCount("all")}</option><option value="available">{labelWithCount("available")}</option><option value="partial">{labelWithCount("partial")}</option><option value="unavailable">{labelWithCount("unavailable")}</option><option value="conflict">{labelWithCount("conflict")}</option><option value="missing-photo">{labelWithCount("missing-photo")}</option><option value="zero-stock">{labelWithCount("zero-stock")}</option>
      </select></div>
      <div className="ds-field min-w-0">
        <label htmlFor="products-date" className="ds-field-label">Inventory date</label>
        <input id="products-date" type="date" max="9999-12-31" value={date} onChange={event => onDate(event.target.value || dateAfter(0))} aria-describedby="products-date-help" className="ds-input min-h-12 w-full" />
      </div>
      <div id="catalog-filter-sort" className="catalog-advanced-field ds-field min-w-0"><label htmlFor="products-sort" className="ds-field-label">Sort by</label><select id="products-sort" value={sort} onChange={event => onSort(event.target.value)} className="ds-input min-h-12 w-full bg-card">
        <option value="name">Name: A–Z</option><option value="name-desc">Name: Z–A</option><option value="price-low">Rate: low to high</option><option value="price-high">Rate: high to low</option><option value="stock">Stock: low to high</option><option value="availability">Availability: low to high</option>
      </select></div>
      <div role="group" aria-label="Product display" className="flex w-fit border border-input">
        <button type="button" aria-label="List view" aria-pressed={view === "list"} onClick={() => onView("list")} className="flex size-12 items-center justify-center text-muted-foreground hover:bg-muted aria-pressed:bg-primary aria-pressed:text-primary-foreground"><List size={18} aria-hidden="true" /></button>
        <button type="button" aria-label="Grid view" aria-pressed={view === "grid"} onClick={() => onView("grid")} className="flex size-12 items-center justify-center text-muted-foreground hover:bg-muted aria-pressed:bg-primary aria-pressed:text-primary-foreground"><Grid2X2 size={17} aria-hidden="true" /></button>
      </div>
    </div>
    {hasFilters && <div className="flex flex-wrap items-center gap-ds-sm border-t border-border px-ds-lg py-ds-sm" aria-label="Applied filters">
      {query.trim() && <button type="button" onClick={() => { onQuery(""); search.current?.focus(); }} aria-label="Remove search filter" className="type-caption flex min-h-11 max-w-full items-center gap-ds-sm border border-border bg-muted/50 px-ds-sm"><span className="truncate">{`Search: ${query}`}</span><X size={13} className="shrink-0" aria-hidden="true" /></button>}
      {category !== "all" && <button type="button" onClick={onClearCategory} aria-label="Remove category filter" className="type-caption flex min-h-11 max-w-full items-center gap-ds-sm border border-border bg-muted/50 px-ds-sm"><span>{category}</span><X size={13} className="shrink-0" aria-hidden="true" /></button>}
      {stock !== "all" && <button type="button" onClick={() => onStock("all")} aria-label="Remove inventory filter" className="type-caption flex min-h-11 items-center gap-ds-sm border border-border bg-muted/50 px-ds-sm"><span>{stockLabels[stock]}</span><X size={13} aria-hidden="true" /></button>}
      {visibility !== "all" && onClearVisibility && <button type="button" onClick={onClearVisibility} aria-label="Remove visibility filter" className="type-caption flex min-h-11 items-center gap-ds-sm border border-border bg-muted/50 px-ds-sm"><span>{visibilityLabel}</span><X size={13} aria-hidden="true" /></button>}
      <button type="button" onClick={onReset} className="type-label min-h-11 px-ds-sm underline underline-offset-4">Clear filters</button>
    </div>}
    <div className="flex flex-wrap items-center justify-between gap-x-ds-lg gap-y-ds-xs border-t border-border bg-muted/20 px-ds-lg py-ds-sm">
      <p className="type-caption text-muted-foreground" role="status" aria-live="polite" aria-atomic="true">{`${total} ${total === 1 ? "product" : "products"} found`}</p>
      <button type="button" aria-expanded={filtersOpen} aria-controls="catalog-filter-category catalog-filter-stock catalog-filter-sort" onClick={() => setFiltersOpen(value => !value)} className="catalog-mobile-filter-toggle type-label flex min-h-11 items-center gap-ds-sm underline underline-offset-4"><SlidersHorizontal size={15} aria-hidden="true" /><span>{filtersOpen ? "Hide filters" : "Filter & sort"}</span></button>
      <div className="flex items-center gap-ds-sm"><CalendarDays size={14} className="shrink-0 text-muted-foreground" aria-hidden="true" /><p id="products-date-help" className="type-caption text-muted-foreground">Local snapshot · bookings &amp; holds deducted</p>{date !== dateAfter(0) && <button type="button" onClick={() => onDate(dateAfter(0))} className="type-caption min-h-11 underline underline-offset-4">Today</button>}</div>
    </div>
  </div>;
}
