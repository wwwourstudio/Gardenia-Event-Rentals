import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { lockPageScroll } from "../lib/page-scroll-lock";
import { Link } from "react-router-dom";
import { Archive, ArrowDownToLine, ArrowUpRight, CalendarRange, CheckCircle2, ChevronDown, CircleAlert, FileSpreadsheet, HardDrive, Plus, RotateCcw, SlidersHorizontal, Tag, X } from "lucide-react";
import { ProductEditor, type ProductEditorSection } from "../components/ProductEditor";
import { ProductCatalog } from "../components/products/ProductCatalog";
import { ProductFilters, type StockFilter } from "../components/products/ProductFilters";
import { ProductInsights } from "../components/products/ProductInsights";
import { ProductOverview } from "../components/products/ProductOverview";
import { ProductQuickView } from "../components/products/ProductQuickView";
import { ProductQuickEdit, type QuickEditField } from "../components/products/ProductQuickEdit";
import { ProductBulkEdit, type BulkEditAction } from "../components/products/ProductBulkEdit";
import { ProductImport } from "../components/products/ProductImport";
import { WorkflowNotice } from "../components/dashboard/WorkflowState";
import { InventoryAttachmentReview } from "../components/products/InventoryAttachmentReview";
import { PrivateInventoryPhotoReview } from "../components/products/PrivateInventoryPhotoReview";
import { downloadCsv } from "../lib/download";
import { dateAfter, useRentals, type Product } from "../lib/rental-store";
import { inventoryUsage } from "../lib/inventory-calendar";
import { matchesProduct, matchesStock, stockLabels } from "../lib/product-workflow";
import { needsRentalInquiry } from "../lib/rental-pricing";
import { useQueryOverlay } from "../lib/use-query-overlay";
import "../components/products/products-workspace.css";

type Visibility = "all" | "active" | "archived" | "attention";

export default function Products() {
  const { products, setProducts, available, categories, orders, blocks } = useRentals();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [stockDate, setStockDate] = useState(dateAfter(0));
  const [status, setStatus] = useState<Visibility>("all");
  const [stockFilter, setStockFilter] = useState<StockFilter>("all");
  const [sort, setSort] = useState("name");
  const [view, setView] = useState<"list" | "grid">(() => { try { return localStorage.getItem("gardenia-product-view") === "grid" ? "grid" : "list"; } catch { return "list"; } });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(12);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [bulkAction, setBulkAction] = useState<BulkEditAction | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [editorSection, setEditorSection] = useState<ProductEditorSection>("details");
  const [quickEdit, setQuickEdit] = useState<{ product: Product; field: QuickEditField } | null>(null);
  const [previewId, setPreviewId] = useQueryOverlay("product");
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");
  const [undo, setUndo] = useState<{ id: string; active: boolean }[] | null>(null);
  const [confirmArchive, setConfirmArchive] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const archiveDialog = useRef<HTMLDialogElement>(null);
  const catalogRef = useRef<HTMLElement>(null);
  const date = stockDate || dateAfter(0);
  const active = products.filter(product => product.active);
  const usageById = useMemo(() => new Map(products.map(product => [product.id, inventoryUsage(product, date, orders, blocks)])), [products, date, orders, blocks]);
  const usageFor = (product: Product) => usageById.get(product.id)!;
  const needsAttention = (product: Product) => product.active && (!product.image.trim() || needsRentalInquiry(product) || product.stock === 0 || usageFor(product).needsReview || usageFor(product).excess > 0);
  const attention = products.filter(needsAttention).length;
  const categoryOptions = Array.from(new Set([...categories, ...products.map(product => product.category)]));
  const matching = products.filter(product => {
    if (status === "active" && !product.active || status === "archived" && product.active || status === "attention" && !needsAttention(product)) return false;
    if (category !== "all" && product.category !== category) return false;
    return matchesProduct(product, query);
  });
  const stockCounts = Object.fromEntries((Object.keys(stockLabels) as StockFilter[]).map(key => [key, matching.filter(product => matchesStock(product, usageFor(product), key)).length])) as Record<StockFilter, number>;
  const outsideMatches = query.trim() ? products.filter(product => matchesProduct(product, query)).length : 0;
  const filtered = matching.filter(product => matchesStock(product, usageFor(product), stockFilter)).sort((a, b) => {
    const nameOrder = a.name.localeCompare(b.name);
    if (sort === "name-desc") return -nameOrder;
    if (sort === "price-low") return a.price - b.price || nameOrder;
    if (sort === "price-high") return b.price - a.price || nameOrder;
    if (sort === "stock") return a.stock - b.stock || nameOrder;
    if (sort === "availability") return available(a.id, date) - available(b.id, date) || nameOrder;
    return nameOrder;
  });
  const currentPage = Math.min(page, Math.max(1, Math.ceil(filtered.length / pageSize)));
  const visible = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const selectedProducts = products.filter(product => selected.has(product.id));
  const allMatchingSelected = filtered.length > 0 && filtered.every(product => selected.has(product.id));
  const toArchive = selectedProducts.filter(product => product.active);
  const toRestore = selectedProducts.filter(product => !product.active);
  const preview = products.find(product => product.id === previewId) ?? null;
  const hasFilters = !!query.trim() || category !== "all" || stockFilter !== "all" || status !== "all";

  useEffect(() => { setPage(1); setSelected(new Set()); }, [query, category, stockFilter, status, stockDate]);
  useEffect(() => { setPage(1); }, [sort, pageSize]);
  useEffect(() => { setSelected(previous => new Set([...previous].filter(id => products.some(product => product.id === id)))); }, [products]);
  useEffect(() => { if (category !== "all" && !categories.includes(category) && !products.some(product => product.category === category)) setCategory("all"); }, [categories, products, category]);
  useEffect(() => { try { localStorage.setItem("gardenia-product-view", view); } catch { /* The view remains usable without browser storage. */ } }, [view]);
  useEffect(() => {
    if (confirmArchive) { if (!archiveDialog.current?.open) archiveDialog.current?.showModal(); }
    else archiveDialog.current?.close();
    if (!confirmArchive) return;
    const releaseScroll = lockPageScroll();
    return releaseScroll;
  }, [confirmArchive]);

  const reset = () => { setQuery(""); setCategory("all"); setStockFilter("all"); setStatus("all"); setSort("name"); setPage(1); setSelected(new Set()); };
  const openEditor = (product: Product | null, section: ProductEditorSection = "details") => { setPreviewId(null, { replace: true }); setQuickEdit(null); setEditorSection(section); setEditing(product); setEditorOpen(true); };
  const openQuickEdit = (product: Product, field: QuickEditField) => { setPreviewId(null, { replace: true }); setQuickEdit({ product, field }); };
  const clearSearch = () => { setQuery(""); document.getElementById("products-search")?.focus({ preventScroll: true }); };
  const showAllMatches = () => { setCategory("all"); setStockFilter("all"); setStatus("all"); setPage(1); setSelected(new Set()); };
  const moveToCatalog = () => { catalogRef.current?.scrollIntoView({ block: "start" }); catalogRef.current?.focus({ preventScroll: true }); };
  const focusView = (value: Visibility) => { reset(); setStatus(value); moveToCatalog(); };
  const review = (filter: "missing-photo" | "zero-stock") => { reset(); setStatus("active"); setStockFilter(filter); moveToCatalog(); };
  const toggle = (id: string) => setSelected(previous => { const next = new Set(previous); if (next.has(id)) next.delete(id); else next.add(id); return next; });
  const togglePage = () => setSelected(previous => { const next = new Set(previous); const remove = visible.every(product => next.has(product.id)); visible.forEach(product => { if (remove) next.delete(product.id); else next.add(product.id); }); return next; });
  const changePage = (value: number) => { setPage(value); moveToCatalog(); };
  const persistProducts = (update: (latest: Product[]) => Product[]) => {
    try { setProducts(update); setError(""); return true; }
    catch (failure) { setError(failure instanceof Error ? failure.message : "Nothing was changed. Browser storage is full or unavailable. Free some space and try again."); return false; }
  };
  const changeVisibility = (makeActive: boolean) => {
    const affected = selectedProducts.filter(product => product.active !== makeActive);
    if (!affected.length) return;
    const ids = new Set(affected.map(product => product.id));
    if (persistProducts(latest => {
      if (affected.some(product => !latest.some(value => value.id === product.id && value.active === product.active))) throw new Error("A selected product was removed or its visibility changed elsewhere. Nothing was changed; review your selection before trying again.");
      return latest.map(product => ids.has(product.id) ? { ...product, active: makeActive } : product);
    })) {
      setUndo(affected.map(product => ({ id: product.id, active: product.active })));
      setFeedback(`${affected.length} ${affected.length === 1 ? "product" : "products"} ${makeActive ? "restored in" : "archived in"} this browser’s catalog. Existing bookings are unchanged. Use Website & publishing to release the change publicly.`);
      setSelected(new Set()); setConfirmArchive(false);
    }
  };
  const openBulkEdit = (action: BulkEditAction) => { setError(""); setBulkAction(action); };
  const undoVisibility = () => {
    if (!undo) return;
    if (persistProducts(latest => {
      if (undo.some(previous => !latest.some(product => product.id === previous.id && product.active === !previous.active))) throw new Error("Product visibility changed after this action. Undo was not applied; review the current listings instead.");
      return latest.map(product => { const previous = undo.find(item => item.id === product.id); return previous ? { ...product, active: previous.active } : product; });
    })) { setUndo(null); setFeedback("Product visibility changes undone. Other product details were preserved."); }
  };
  const exportProducts = () => {
    const rows = selectedProducts.length ? selectedProducts : filtered;
    if (!rows.length) return;
    try {
      downloadCsv(`gardenia-products-${date}.csv`, [
        ["sku", "name", "category", "price", "stock", "description", "dimensions", "image_url", "active", "featured", "Availability date", "Free units", "Committed / blocked units", "Price status", "Stock status", "Rental unit"],
        ...rows.map(product => [product.id, product.name, product.category, product.priceOnRequest ? "" : product.price, product.stockUnconfirmed ? "" : product.stock, product.description, product.dimensions, product.image, product.active ? "true" : "false", product.featured ? "true" : "false", date, product.stockUnconfirmed ? "Not confirmed" : available(product.id, date), product.stockUnconfirmed ? "Not confirmed" : Math.max(0, product.stock - available(product.id, date)), product.priceOnRequest ? "Price on request" : "Rate supplied", product.stockUnconfirmed ? "Stock to confirm" : "Quantity supplied", product.unitLabel || "piece"])
      ]);
      setError(""); setFeedback(`${rows.length} ${rows.length === 1 ? "product" : "products"} prepared for CSV download.`);
    } catch { setError("The export could not be prepared. Your product data is unchanged. Please try again."); }
  };
  const tabKeys = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    const tabs = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]'));
    const index = tabs.indexOf(document.activeElement as HTMLButtonElement);
    const next = event.key === "Home" ? 0 : event.key === "End" ? tabs.length - 1 : (index + (event.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length;
    event.preventDefault(); tabs[next]?.focus(); tabs[next]?.click();
  };

  return <main className="owner-page catalog-workspace min-h-screen bg-muted/30 px-ds-md py-ds-xl font-body text-foreground sm:px-ds-lg lg:p-ds-xl">
    <div className="flex w-full min-w-0 flex-col gap-ds-lg">
      <header className="owner-page-header catalog-page-header">
        <div className="flex flex-wrap items-end justify-between gap-ds-lg">
          <div><h1 className="owner-page-title">Rental products</h1><p className="type-body mt-ds-sm max-w-prose text-muted-foreground">Your collection, pricing and inventory. All in one place.</p></div>
          <div className="catalog-page-actions flex flex-wrap gap-ds-sm"><button type="button" onClick={exportProducts} disabled={!filtered.length} className="ds-button ds-button-secondary min-h-12 gap-ds-sm bg-card"><ArrowDownToLine size={16} strokeWidth={1.5} aria-hidden="true" /><span>{selectedProducts.length ? "Export selected" : "Export CSV"}</span></button><button type="button" aria-expanded={importOpen} aria-controls="catalog-import-tools" onClick={() => setImportOpen(value => !value)} className="ds-button ds-button-secondary min-h-12 gap-ds-sm bg-card"><FileSpreadsheet size={16} strokeWidth={1.5} aria-hidden="true" />Import &amp; sync<ChevronDown size={14} data-open={importOpen} className="data-[open=true]:rotate-180" aria-hidden="true" /></button><button type="button" onClick={() => openEditor(null)} className="ds-button ds-button-primary min-h-12 gap-ds-sm"><Plus size={18} strokeWidth={1.5} aria-hidden="true" />Add product</button></div>
        </div>
      </header>

      <ProductOverview products={products} date={date} availability={id => available(id, date)} attentionCount={attention} onActive={() => focusView("active")} onAttention={() => focusView("attention")} />

      <div id="catalog-import-tools" hidden={!importOpen}>
        <ProductImport expanded={importOpen} onApplied={message => { setUndo(null); setSelected(new Set()); setError(""); setFeedback(message); }} />
      </div>

      {(feedback || error) && <div className="border border-border bg-card px-ds-lg py-ds-sm">
        {error && <div className="flex items-center gap-ds-md"><CircleAlert size={18} className="shrink-0 text-destructive" aria-hidden="true" /><p role="alert" className="type-label flex-1 text-destructive">{error}</p><button type="button" onClick={() => setError("")} aria-label="Dismiss error" className="flex size-11 shrink-0 items-center justify-center"><X size={17} aria-hidden="true" /></button></div>}
        {feedback && <div className="flex flex-wrap items-center gap-ds-md"><CheckCircle2 size={18} className="shrink-0 text-success-foreground" aria-hidden="true" /><p role="status" className="type-caption min-w-0 flex-1">{feedback}</p>{undo && <button type="button" onClick={undoVisibility} className="type-label flex min-h-11 items-center gap-ds-sm underline underline-offset-4"><RotateCcw size={14} aria-hidden="true" /> Undo</button>}<button type="button" onClick={() => { setFeedback(""); setUndo(null); }} aria-label="Dismiss notification" className="flex size-11 shrink-0 items-center justify-center"><X size={17} aria-hidden="true" /></button></div>}
      </div>}

      {previewId && !preview && <WorkflowNotice title="Product not found in this workspace" detail="This link refers to a product that is missing from this browser’s catalog. Your filters and inventory date are unchanged."><button type="button" onClick={() => { setPreviewId(null, { replace: true }); moveToCatalog(); }} className="ds-button ds-button-secondary">Return to product library</button></WorkflowNotice>}
      <div className="min-w-0">
        <section ref={catalogRef} tabIndex={-1} aria-labelledby="products-library-title" className="owner-product-library min-w-0 scroll-mt-ds-lg border border-border bg-card focus-visible:outline-2 focus-visible:outline-ring">
          <h2 id="products-library-title" className="sr-only">Product library</h2>
          <div className="catalog-library-tabs ds-tabs flex flex-wrap items-center justify-between gap-x-ds-md border-b border-border px-ds-lg"><div role="tablist" aria-label="Product visibility" className="ds-tab-list max-w-full overflow-x-auto border-b-0" onKeyDown={tabKeys}>
            <button type="button" id="products-all-tab" role="tab" aria-selected={status === "all"} aria-controls="products-results" tabIndex={status === "all" ? 0 : -1} onClick={() => setStatus("all")} className="ds-tab inline-flex min-h-12 shrink-0 items-center gap-ds-sm px-ds-md">All products <span className="type-caption tabular-nums">{products.length}</span></button>
            <button type="button" id="products-active-tab" role="tab" aria-selected={status === "active"} aria-controls="products-results" tabIndex={status === "active" ? 0 : -1} onClick={() => setStatus("active")} className="ds-tab inline-flex min-h-12 shrink-0 items-center gap-ds-sm px-ds-md">Active <span className="type-caption tabular-nums">{active.length}</span></button>
            <button type="button" id="products-archived-tab" role="tab" aria-selected={status === "archived"} aria-controls="products-results" tabIndex={status === "archived" ? 0 : -1} onClick={() => setStatus("archived")} className="ds-tab inline-flex min-h-12 shrink-0 items-center gap-ds-sm px-ds-md">Archived <span className="type-caption tabular-nums">{products.length - active.length}</span></button>
            <button type="button" id="products-attention-tab" role="tab" aria-selected={status === "attention"} aria-controls="products-results" tabIndex={status === "attention" ? 0 : -1} onClick={() => setStatus("attention")} className="ds-tab inline-flex min-h-12 shrink-0 items-center gap-ds-sm px-ds-md">Needs attention <span data-attention={attention > 0} className="type-caption rounded-sm px-ds-xs tabular-nums data-[attention=true]:bg-warning data-[attention=true]:text-warning-foreground">{attention}</span></button>
          </div><Link to="/dashboard/categories" className="type-caption flex min-h-12 shrink-0 items-center gap-ds-sm text-muted-foreground hover:text-foreground hover:underline"><SlidersHorizontal size={14} aria-hidden="true" />Manage categories</Link></div>
          <ProductFilters query={query} onQuery={setQuery} date={stockDate} onDate={value => setStockDate(value || dateAfter(0))} stock={stockFilter} onStock={setStockFilter} stockCounts={stockCounts} sort={sort} onSort={setSort} view={view} onView={setView} category={category} categories={categoryOptions} onCategory={setCategory} onClearCategory={() => setCategory("all")} visibility={status} onClearVisibility={() => setStatus("all")} onReset={reset} hasFilters={hasFilters} total={filtered.length} />
          {selectedProducts.length > 0 && <div className="owner-selection-bar border-b border-border bg-primary px-ds-lg py-ds-md text-primary-foreground">
            <div className="flex flex-wrap items-center justify-between gap-ds-sm border-b border-primary-foreground/20 pb-ds-sm">
              <p role="status" aria-live="polite" className="type-label">{`${selectedProducts.length} ${selectedProducts.length === 1 ? "item" : "items"} selected across pages`}</p>
              {!allMatchingSelected && <button type="button" onClick={() => setSelected(new Set(filtered.map(product => product.id)))} className="type-caption min-h-11 underline underline-offset-4">{`Select all ${filtered.length} matching items`}</button>}
              {allMatchingSelected && <p className="type-caption text-primary-foreground/80">All matching items selected.</p>}
            </div>
            <div role="group" aria-label="Bulk rental actions" className="owner-bulk-actions flex flex-wrap items-center gap-x-ds-lg gap-y-ds-sm pt-ds-sm">
            <button type="button" onClick={() => openBulkEdit("category")} className="type-label flex min-h-11 items-center gap-ds-sm underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-foreground"><Tag size={16} aria-hidden="true" />Change category</button>
            <button type="button" onClick={() => openBulkEdit("availability")} className="type-label flex min-h-11 items-center gap-ds-sm underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-foreground"><CalendarRange size={16} aria-hidden="true" />Update availability</button>
            {toArchive.length > 0 && <button type="button" onClick={() => { setError(""); setConfirmArchive(true); }} className="type-caption flex min-h-11 items-center gap-ds-sm underline-offset-4 hover:underline"><Archive size={15} aria-hidden="true" /><span>{`Archive (${toArchive.length})`}</span></button>}
            {toRestore.length > 0 && <button type="button" onClick={() => changeVisibility(true)} className="type-caption flex min-h-11 items-center gap-ds-sm underline-offset-4 hover:underline"><RotateCcw size={15} aria-hidden="true" /><span>{`Restore (${toRestore.length})`}</span></button>}
            <button type="button" onClick={exportProducts} className="type-caption flex min-h-11 items-center gap-ds-sm underline-offset-4 hover:underline"><ArrowDownToLine size={15} aria-hidden="true" />Export</button>
            <button type="button" onClick={() => setSelected(new Set())} className="type-caption ml-auto min-h-11 underline underline-offset-4">Deselect all</button>
            </div>
            <p className="type-caption mt-ds-xs text-primary-foreground/80">Archive / Restore updates this browser’s catalog; a public release is separate. Changing search, filters or the inventory date clears your selection.</p>
          </div>}
          <div id="products-results" role="tabpanel" aria-labelledby={`products-${status}-tab`} className="ds-tab-panel text-foreground">
            <ProductCatalog products={visible} total={filtered.length} hasProducts={products.length > 0} view={view} selected={selected} page={currentPage} pageSize={pageSize} date={date} onSelect={toggle} onSelectPage={togglePage} onPage={changePage} onPageSize={setPageSize} onEdit={openEditor} onInspect={product => setPreviewId(product.id)} onQuickEdit={openQuickEdit} query={query} category={category} status={status} additionalFilters={category !== "all" || stockFilter !== "all"} outsideMatches={outsideMatches} onClearSearch={clearSearch} onShowMatches={showAllMatches} onReset={reset} />
          </div>
        </section>
      </div>
      <details className="catalog-health-panel border border-border bg-card">
        <summary className="type-label flex min-h-12 cursor-pointer list-none flex-wrap items-center justify-between gap-ds-sm p-ds-md lg:px-ds-lg"><span className="flex items-center gap-ds-sm"><CircleAlert size={17} strokeWidth={1.5} aria-hidden="true" />Catalog health &amp; source records</span><span className="type-caption flex items-center gap-ds-sm text-muted-foreground"><span>{`${attention} to review`}</span><ChevronDown size={16} className="catalog-health-chevron" aria-hidden="true" /></span></summary>
        <div className="grid gap-ds-lg border-t border-border p-ds-md lg:p-ds-lg"><ProductInsights products={products} categories={categoryOptions} category={category} onCategory={value => { setCategory(value); moveToCatalog(); }} onReview={review} /><InventoryAttachmentReview onEdit={openEditor} /><PrivateInventoryPhotoReview productIds={active.map(product=>product.id)} /></div>
      </details>
      <footer className="flex flex-wrap items-start justify-between gap-ds-md"><p className="type-caption flex max-w-prose items-start gap-ds-sm text-muted-foreground"><HardDrive size={15} className="mt-ds-xs shrink-0" aria-hidden="true" />Device-local catalog, not live shared inventory. Exports contain base rates only; Google sync reads a public worksheet for review. Use Website publishing to release storefront changes.</p><Link to="/dashboard/calendar" className="type-caption flex min-h-11 items-center gap-ds-xs text-muted-foreground hover:text-foreground hover:underline">Inventory calendar <ArrowUpRight size={14} aria-hidden="true" /></Link></footer>
    </div>

    <dialog ref={archiveDialog} aria-labelledby="archive-products-title" aria-describedby="archive-products-description" onCancel={event => { event.preventDefault(); setConfirmArchive(false); }} className="owner-panel-inset fixed inset-0 m-auto max-h-[90dvh] w-full max-w-lg overflow-y-auto border border-border bg-card p-ds-xl font-body text-foreground backdrop:bg-primary/50">
      <div className="flex items-start justify-between gap-ds-lg"><div className="flex size-12 items-center justify-center bg-secondary"><Archive size={22} strokeWidth={1.5} aria-hidden="true" /></div><button type="button" autoFocus onClick={() => setConfirmArchive(false)} aria-label="Close archive confirmation" className="flex size-11 items-center justify-center hover:bg-muted"><X size={20} aria-hidden="true" /></button></div>
      <h2 id="archive-products-title" className="type-body mt-ds-lg font-bold">{`Archive ${toArchive.length} ${toArchive.length === 1 ? "product" : "products"}?`}</h2>
      <p id="archive-products-description" className="type-body mt-ds-sm text-muted-foreground">These products will be hidden from the saved website preview in this browser. Existing bookings, stock and product details stay intact. You can restore them at any time; deploy a new public release to update the live website.</p>
      <ul className="my-ds-lg max-h-48 overflow-y-auto border-y border-border py-ds-sm">{toArchive.map((product, index) => <li key={product.id} className="type-caption py-ds-sm">{product.name}</li>)}</ul>
      {error && <p role="alert" className="type-caption mb-ds-md text-destructive">{error}</p>}
      <div className="flex flex-wrap justify-end gap-ds-sm"><button type="button" onClick={() => setConfirmArchive(false)} className="ds-button ds-button-secondary min-h-12">Keep active</button><button type="button" onClick={() => changeVisibility(false)} className="ds-button ds-button-primary min-h-12 gap-ds-sm"><Archive size={16} aria-hidden="true" /> Archive products</button></div>
    </dialog>
    {bulkAction && <ProductBulkEdit action={bulkAction} items={selectedProducts} date={date} onClose={() => setBulkAction(null)} onSaved={message => { setUndo(null); setSelected(new Set()); setError(""); setFeedback(message); }} />}
    <ProductQuickView product={preview} date={date} onClose={() => setPreviewId(null)} onEdit={openEditor} />
    {quickEdit && <ProductQuickEdit key={quickEdit.product.id} product={quickEdit.product} field={quickEdit.field} date={date} onClose={() => setQuickEdit(null)} onFullEdit={openEditor} onSaved={product => { setUndo(null); setSelected(new Set()); setError(""); setFeedback(`“${product.name}” updated and saved on this device. Your filters and inventory date are unchanged.`); }} />}
    <ProductEditor product={editing} open={editorOpen} initialSection={editorSection} inventoryDate={date} initialCategory={category} onClose={() => setEditorOpen(false)} onSaved={product => { setUndo(null); setSelected(new Set()); setError(""); setFeedback(`“${product.name}” ${editing ? "updated" : "created"} and saved on this device.`); }} />
  </main>;
}
