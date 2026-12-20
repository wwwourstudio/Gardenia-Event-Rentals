import { useRef, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowRight, Check, ChevronDown, ChevronLeft, ChevronRight, Search, ShoppingBag, SlidersHorizontal, X } from "lucide-react";
import { CatalogGrid } from "./CatalogGrid";
import { RentalSearchSummary } from "./RentalSearchSummary";
import { RentalSelectionSummary } from "./RentalSelectionSummary";
import { ResponsiveFilterPanel } from "./ResponsiveFilterPanel";
import { RentalInquiryState } from "./RentalInquiryState";
import { money, useRentals } from "../lib/rental-store";
import { useStickyHeader } from "../lib/use-sticky-header";
import { isEventDate } from "../lib/public-validation";
import { rentalCategoryLabel as categoryLabel } from "../lib/rental-categories";
import { matchesSearch } from "../lib/search";
import { hasRentalPrice, needsRentalInquiry } from "../lib/rental-pricing";

const matchesCategory = (actual: string, selected: string) => selected === "All rentals" || categoryLabel(actual).toLowerCase() === categoryLabel(selected).toLowerCase();

export function RentalCollection() {
  const toolbar = useStickyHeader<HTMLDivElement>("--mobile-rental-toolbar-height");
  const { products, eventDate, available, rate, categories, cart } = useRentals();
  const [params] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [editingDetails, setEditingDetails] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const dateInput = useRef<HTMLInputElement>(null);
  const filterTrigger = useRef<HTMLButtonElement>(null);
  // Preserve the collection anchor and scroll position while refining results.
  const setParams = (next: URLSearchParams, replace = false) => navigate({ pathname: location.pathname, search: next.toString(), hash: location.hash }, { replace, preventScrollReset: true });
  const rawCategory = params.get("category") || "All rentals";
  const category = categories.find(name => name.toLowerCase() === rawCategory.toLowerCase())
    ?? categories.find(name => categoryLabel(name).toLowerCase() === categoryLabel(rawCategory).toLowerCase()) ?? "All rentals";
  const query = params.get("search") || "";
  const requestedSort = params.get("sort") || "featured";
  const rawPrice = params.get("price") || "";
  const maxPrice = rawPrice !== "" && Number.isFinite(Number(rawPrice)) && Number(rawPrice) >= 0 ? rawPrice : "";
  const validDate = isEventDate(eventDate);
  const sort = ["featured", "low", "high", "name", ...(validDate ? ["availability"] : [])].includes(requestedSort) ? requestedSort : "featured";
  const onlyAvailable = params.get("available") === "true" && validDate;
  const onlySelected = params.get("selection") === "true";
  const onlyFeatured = params.get("featured") === "true";
  const activeProducts = products.filter(product => product.active);
  const listedCategories = categories.filter((name, index) => categories.findIndex(candidate => categoryLabel(candidate) === categoryLabel(name)) === index);
  const selectedCount = Number(category !== "All rentals") + Number(!!query.trim()) + Number(maxPrice !== "") + Number(onlyAvailable) + Number(onlySelected) + Number(onlyFeatured);
  const extraFilters = Number(maxPrice !== "") + Number(onlyAvailable) + Number(onlySelected) + Number(onlyFeatured);
  const filtered = activeProducts.filter(product => matchesCategory(product.category, category)
    && matchesSearch(query, product.name, product.category, product.description)
    && (maxPrice === "" || (hasRentalPrice(product) && Number.isFinite(rate(product)) && rate(product) <= Number(maxPrice)))
    && (!onlyAvailable || (!needsRentalInquiry(product) && available(product.id) > 0))
    && (!onlyFeatured || product.featured)
    && (!onlySelected || cart.some(line => line.productId === product.id)))
    .sort((a, b) => {
      if (sort === "low" || sort === "high") {
        const aRate = rate(a), bRate = rate(b);
        const aPriced = hasRentalPrice(a) && Number.isFinite(aRate);
        const bPriced = hasRentalPrice(b) && Number.isFinite(bRate);
        if (!aPriced || !bPriced) return Number(!aPriced) - Number(!bPriced) || a.name.localeCompare(b.name);
        return (sort === "low" ? aRate - bRate : bRate - aRate) || a.name.localeCompare(b.name);
      }
      return sort === "name" ? a.name.localeCompare(b.name) : sort === "availability" ? Number(needsRentalInquiry(a)) - Number(needsRentalInquiry(b)) || available(b.id) - available(a.id) || a.name.localeCompare(b.name) : Number(!!b.featured) - Number(!!a.featured);
    });
  const pageSize = 12;
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const requestedPage = Number(params.get("page") || 1);
  const page = Math.min(pageCount, Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1);
  const visibleProducts = filtered.slice((page - 1) * pageSize, page * pageSize);
  const setFilter = (key: string, value: string, replace = false) => {
    const next = new URLSearchParams(params);
    next.delete("page");
    if (value) next.set(key, value); else next.delete(key);
    setParams(next, replace);
  };
  const selectCategory = (name: string) => setFilter("category", name === "All rentals" ? "" : name);
  const clearFilters = () => {
    const next = new URLSearchParams(params);
    ["category", "search", "price", "available", "selection", "featured", "page"].forEach(key => next.delete(key));
    setParams(next);
  };
  const count = (name: string) => activeProducts.filter(product => matchesCategory(product.category, name)).length;
  const chooseDate = () => {
    setFiltersOpen(false);
    // Let the filter dialog release its focus trap before opening the date picker.
    window.setTimeout(() => {
      dateInput.current?.scrollIntoView({ block: "center" });
      dateInput.current?.focus({ preventScroll: true });
      try { dateInput.current?.showPicker(); } catch { /* The field stays keyboard-accessible. */ }
    }, 0);
  };
  const browsePieces = () => {
    const results = document.getElementById("collection-results");
    results?.scrollIntoView({ block: "start" });
    results?.focus({ preventScroll: true });
  };
  const changePage = (value: number) => {
    const next = new URLSearchParams(params);
    if (value > 1) next.set("page", String(value)); else next.delete("page");
    setParams(next);
    requestAnimationFrame(browsePieces);
  };

  return <section id="rental-collection" aria-labelledby="collection-heading" className="rental-collection-shell editorial-shell py-ds-2xl">
    <div className="mb-ds-lg flex flex-wrap items-end justify-between gap-ds-md">
      <h2 id="collection-heading" className="type-heading">Find your <em>pieces.</em></h2>
      <p className="type-body max-w-lg text-muted-foreground">Make it yours. Select your pieces, then review everything in one quote.</p>
    </div>
    <RentalSearchSummary editing={editingDetails} onToggle={() => setEditingDetails(value => !value)} inputRef={dateInput} hasInventory={activeProducts.length > 0} />

    {activeProducts.length > 0 && <div ref={toolbar} className="mobile-rental-toolbar flex flex-wrap items-end gap-ds-md border-b border-border bg-background py-ds-lg">
      <div className="mobile-rental-search ds-field min-w-0 flex-1 basis-full sm:basis-auto">
        <label htmlFor="collection-search" className="ds-field-label">Search pieces</label>
        <div className="relative">
        <Search size={18} strokeWidth={1.3} aria-hidden="true" className="pointer-events-none absolute left-ds-md top-1/2 -translate-y-1/2 text-muted-foreground" />
        <input id="collection-search" type="search" value={query} placeholder="Search by name or detail" onChange={event => setFilter("search", event.target.value, true)} aria-controls="collection-results" className="rental-search-input ds-input min-h-12 w-full bg-background pl-ds-2xl pr-ds-2xl" />
        {query && <button type="button" aria-label="Clear search" onClick={() => { setFilter("search", "", true); document.getElementById("collection-search")?.focus({ preventScroll: true }); }} className="absolute right-ds-xs top-1/2 flex size-11 -translate-y-1/2 items-center justify-center text-muted-foreground hover:text-foreground"><X size={17} aria-hidden="true" /></button>}
        </div>
      </div>
      <button ref={filterTrigger} type="button" onClick={() => setFiltersOpen(true)} aria-expanded={filtersOpen} aria-controls="rental-filters" className="ds-button ds-button-secondary min-h-12 gap-ds-sm lg:hidden"><SlidersHorizontal size={16} aria-hidden="true" /><span>{selectedCount ? `Filters (${selectedCount})` : "Filters"}</span></button>
      <div className="mobile-rental-sort ds-field min-w-0">
        <label htmlFor="rental-sort" className="ds-field-label">Sort by</label>
        <div className="relative">
          <select id="rental-sort" value={sort} onChange={event => setFilter("sort", event.target.value)} className="ds-input min-h-12 w-full appearance-none bg-background pl-ds-md pr-ds-2xl">
            <option value="featured">Featured first</option><option value="low">Price: low to high</option><option value="high">Price: high to low</option><option value="name">Name: A–Z</option>
            <option value="availability" disabled={!validDate}>{validDate ? "Stock: most first" : "Stock (add date)"}</option>
          </select>
          <ChevronDown size={14} aria-hidden="true" className="pointer-events-none absolute right-ds-md top-1/2 -translate-y-1/2" />
        </div>
      </div>
    </div>}

    <div data-empty={activeProducts.length === 0} className="rental-browse-layout grid items-start gap-ds-xl pt-ds-xl lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-ds-2xl">
      {activeProducts.length > 0 && <ResponsiveFilterPanel id="rental-filters" label="Filter rentals" open={filtersOpen} onClose={() => setFiltersOpen(false)} trigger={filterTrigger}>
        <div className="mobile-filter-header mb-ds-md flex items-center justify-between gap-ds-sm">
          <h3 className="type-label font-label text-label">Collections</h3>
          <button type="button" onClick={() => setFiltersOpen(false)} aria-label="Close filters" className="flex size-11 items-center justify-center border border-border lg:hidden"><X size={20} aria-hidden="true" /></button>
        </div>
        <nav aria-label="Rental categories" className="flex flex-col">
          <button type="button" aria-pressed={category === "All rentals"} onClick={() => selectCategory("All rentals")} className="type-label flex min-h-12 items-center justify-between gap-ds-md border-l-2 border-transparent px-ds-md py-ds-sm text-left text-muted-foreground hover:bg-secondary aria-pressed:border-primary aria-pressed:bg-secondary aria-pressed:text-foreground"><span>All pieces</span><span className="type-caption tabular-nums">{activeProducts.length}</span></button>
          {listedCategories.map((name, index) => <button key={name} data-category-name={name} data-category-order={index} type="button" aria-pressed={category !== "All rentals" && matchesCategory(name, category)} onClick={() => selectCategory(name)} className="type-caption flex min-h-12 items-center justify-between gap-ds-md border-l-2 border-transparent px-ds-md py-ds-sm text-left text-muted-foreground hover:bg-secondary aria-pressed:border-primary aria-pressed:bg-secondary aria-pressed:text-foreground"><span className="min-w-0 text-pretty">{categoryLabel(name)}</span><span className="shrink-0 tabular-nums">{count(name)}</span></button>)}
        </nav>
        <details open={extraFilters > 0 || undefined} className="group mt-ds-lg border-y border-border">
          <summary className="type-label flex min-h-12 cursor-pointer list-none items-center justify-between gap-ds-sm py-ds-md"><span>{extraFilters ? `More filters (${extraFilters})` : "More filters"}</span><ChevronDown size={15} aria-hidden="true" className="shrink-0 group-open:rotate-180" /></summary>
          <div className="pb-ds-md">
            <label htmlFor="max-price" className="ds-field-label">Maximum daily price ($)</label>
            <input id="max-price" type="number" inputMode="decimal" min="0" step="0.01" placeholder="No limit" value={maxPrice} onChange={event => setFilter("price", event.target.value, true)} className="ds-input mt-ds-sm min-h-12 w-full px-ds-md" />
            <p className="type-caption mt-ds-sm text-muted-foreground">Before charges. Excludes price-on-request pieces.</p>
            <label className="type-caption mt-ds-md flex min-h-11 cursor-pointer items-center gap-ds-sm"><input type="checkbox" checked={onlyAvailable} disabled={!validDate} onChange={event => setFilter("available", event.target.checked ? "true" : "")} className="size-4 shrink-0 accent-primary" /><span>In date snapshot</span></label>
            {!validDate && <button type="button" onClick={chooseDate} className="type-caption min-h-11 text-muted-foreground underline underline-offset-4">Add a date to enable</button>}
            <label className="type-caption flex min-h-11 cursor-pointer items-center gap-ds-sm"><input type="checkbox" checked={onlyFeatured} onChange={event => setFilter("featured", event.target.checked ? "true" : "")} className="size-4 shrink-0 accent-primary" /><span>Studio favorites</span></label>
            <label className="type-caption flex min-h-11 cursor-pointer items-center gap-ds-sm"><input type="checkbox" checked={onlySelected} onChange={event => setFilter("selection", event.target.checked ? "true" : "")} className="size-4 shrink-0 accent-primary" /><span>My selections</span></label>
          </div>
        </details>
        {selectedCount > 0 && <button type="button" onClick={clearFilters} className="type-caption mt-ds-sm min-h-11 text-muted-foreground underline underline-offset-4">Clear filters</button>}
        <Link to="/contact?service=rentals#inquiry" className="type-caption mt-ds-lg inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4">Need a hand? <ArrowRight size={14} aria-hidden="true" /></Link>
        <div className="rental-filter-footer mt-ds-lg border-t border-border bg-background pt-ds-md lg:hidden">
          <button type="button" onClick={() => { setFiltersOpen(false); window.setTimeout(browsePieces, 0); }} className="ds-button ds-button-primary min-h-12 w-full gap-ds-md"><span>{`Show ${filtered.length} ${filtered.length === 1 ? "piece" : "pieces"}`}</span><ArrowRight size={16} aria-hidden="true" /></button>
        </div>
      </ResponsiveFilterPanel>}

      <div id="collection-results" role="region" aria-label="Rental results" tabIndex={-1} className="min-w-0">
        {activeProducts.length > 0 && <>
          <div className="mb-ds-lg flex flex-wrap items-center justify-between gap-ds-sm">
            <p role="status" className="type-body text-muted-foreground">{`${onlySelected ? "My selections" : category === "All rentals" ? "All pieces" : categoryLabel(category)} · ${filtered.length} ${filtered.length === 1 ? "piece" : "pieces"}`}</p>
            {cart.length > 0 && <Link to="/quote" state={{ rentalReturnTo: `${location.pathname}${location.search}#rental-collection` }} className="type-label inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4"><ShoppingBag size={16} aria-hidden="true" /><span>{`Review quote (${cart.length})`}</span><ArrowRight size={15} aria-hidden="true" /></Link>}
          </div>
          {cart.length > 0 && <details className="group mb-ds-lg border-y border-border">
            <summary className="type-label flex min-h-12 cursor-pointer list-none items-center justify-between gap-ds-md py-ds-sm"><span>Edit your selections</span><ChevronDown size={15} aria-hidden="true" className="shrink-0 group-open:rotate-180" /></summary>
            <div className="pb-ds-lg"><RentalSelectionSummary onChooseDate={chooseDate} onBrowse={browsePieces} hasInventory /></div>
          </details>}
          {selectedCount > 0 && <div className="mb-ds-lg flex flex-wrap gap-ds-sm" aria-label="Active filters">
            {category !== "All rentals" && <button type="button" aria-label={`Remove ${categoryLabel(category)} filter`} onClick={() => selectCategory("All rentals")} className="type-caption inline-flex min-h-11 max-w-full items-center gap-ds-sm border border-border bg-secondary px-ds-md"><span className="truncate">{categoryLabel(category)}</span><X size={13} className="shrink-0" aria-hidden="true" /></button>}
            {!!query.trim() && <button type="button" aria-label="Clear search" onClick={() => setFilter("search", "")} className="type-caption inline-flex min-h-11 max-w-full items-center gap-ds-sm border border-border px-ds-md"><span className="truncate">{`“${query.trim()}”`}</span><X size={13} className="shrink-0" aria-hidden="true" /></button>}
            {maxPrice !== "" && <button type="button" aria-label="Remove maximum price filter" onClick={() => setFilter("price", "")} className="type-caption inline-flex min-h-11 items-center gap-ds-sm border border-border px-ds-md"><span>{`Up to ${money(Number(maxPrice))}`}</span><X size={13} aria-hidden="true" /></button>}
            {onlyAvailable && <button type="button" aria-label="Remove stock snapshot filter" onClick={() => setFilter("available", "")} className="type-caption inline-flex min-h-11 items-center gap-ds-sm border border-border px-ds-md"><Check size={13} aria-hidden="true" />In date snapshot<X size={13} aria-hidden="true" /></button>}
            {onlyFeatured && <button type="button" aria-label="Remove studio favorites filter" onClick={() => setFilter("featured", "")} className="type-caption inline-flex min-h-11 items-center gap-ds-sm border border-border px-ds-md">Studio favorites<X size={13} aria-hidden="true" /></button>}
            {onlySelected && <button type="button" aria-label="Remove my selections filter" onClick={() => setFilter("selection", "")} className="type-caption inline-flex min-h-11 items-center gap-ds-sm border border-border px-ds-md">My selections<X size={13} aria-hidden="true" /></button>}
            <button type="button" onClick={clearFilters} className="type-caption min-h-11 px-ds-sm text-muted-foreground underline underline-offset-4">Clear all</button>
          </div>}
          <CatalogGrid products={visibleProducts} onChooseDate={chooseDate} />
        </>}
        {filtered.length > 0 ? <div className="mt-ds-2xl flex flex-wrap items-center justify-between gap-ds-lg border-t border-border pt-ds-lg">
          <p className="type-caption text-muted-foreground">{`Showing ${(page - 1) * pageSize + 1}–${Math.min(page * pageSize, filtered.length)} of ${filtered.length} pieces`}</p>
          {pageCount > 1 && <nav aria-label="Rental pages" className="flex flex-wrap items-center gap-ds-sm">
            <button type="button" onClick={() => changePage(page - 1)} disabled={page <= 1} aria-label="Previous page" className="ds-button ds-button-secondary size-12"><ChevronLeft size={17} aria-hidden="true" /></button>
            <label className="type-label flex min-h-12 items-center gap-ds-sm"><span className="sr-only">Page</span><select aria-label="Results page" value={page} onChange={event => changePage(Number(event.target.value))} className="ds-input min-h-12 px-ds-md">{Array.from({ length: pageCount }, (_, index) => <option key={index + 1} value={index + 1}>{`${index + 1} of ${pageCount}`}</option>)}</select></label>
            <button type="button" onClick={() => changePage(page + 1)} disabled={page >= pageCount} aria-label="Next page" className="ds-button ds-button-secondary size-12"><ChevronRight size={17} aria-hidden="true" /></button>
          </nav>}
        </div> : activeProducts.length === 0 ? <RentalInquiryState /> : <div className="flex min-h-80 flex-col items-center justify-center bg-secondary p-ds-xl text-center">
          <Search size={25} strokeWidth={1} className="mb-ds-md text-muted-foreground" aria-hidden="true" />
          <h3 className="type-heading">{onlySelected && !cart.length ? "Your edit starts here." : "No pieces found."}</h3>
          <p className="type-body mt-ds-md max-w-md text-muted-foreground">{onlySelected && !cart.length ? "Add pieces to your quote, then find them here." : "Try another search or clear your filters. Your quote is kept."}</p>
          <button type="button" onClick={clearFilters} className="ds-button ds-button-primary mt-ds-lg gap-ds-md">See all pieces <ArrowRight size={16} aria-hidden="true" /></button>
          <Link to="/contact?service=rentals#inquiry" className="type-label mt-ds-sm inline-flex min-h-11 items-center underline underline-offset-4">Ask the studio</Link>
        </div>}
        {activeProducts.length > 0 && <p className="type-caption mt-ds-xl max-w-prose text-muted-foreground">Daily rental prices exclude additional charges. Inquiry-only pieces are quoted by the studio; a request does not reserve stock.</p>}
      </div>
    </div>
  </section>;
}
