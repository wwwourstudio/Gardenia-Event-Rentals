import { useEffect, useRef, useState } from "react";
import { ArrowDownToLine, ArrowRight, Camera, Check, ChevronLeft, ChevronRight, ClipboardCheck, Search, Tags } from "lucide-react";
import { downloadCsv } from "../../lib/download";
import { rentalPriceLabel } from "../../lib/rental-pricing";
import { importReadiness, matchesImportFilter, photoBriefCells, photoBriefHeaders, type ImportReviewFilter } from "../../lib/product-import-review";
import type { ImportField, ImportRow } from "../../lib/rental-import";
import { ProductImportInspector } from "./ProductImportInspector";

type Props = {
  rows: ImportRow[]; selected: Set<number>; onToggle: (index: number) => void;
  onSelectRows: (indices: number[], select: boolean, replace?: boolean) => void; categories: string[];
  suggestions: Record<number, string>; onCategory: (index: number, value: string) => void;
  onCategories: (matches: Record<number, string>) => void;
  filter: ImportReviewFilter; onFilter: (filter: ImportReviewFilter) => void;
  disabled: boolean; valueFor: (index: number, field: ImportField) => string;
  onField: (index: number, field: ImportField, value: string) => void;
  onPhotos: (index: number, images: string[]) => void;
  onPhotoBusy: (index: number, value: boolean) => void;
};
const pageSize = 8;

export function ProductImportReview({ rows, selected, onToggle, onSelectRows, categories, suggestions, onCategory, onCategories, filter, onFilter, disabled, valueFor, onField, onPhotos, onPhotoBusy }: Props) {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [active, setActive] = useState<number | null>(null);
  const [feedback, setFeedback] = useState("");
  const [exportError, setExportError] = useState("");
  const [categoryUndo, setCategoryUndo] = useState<Record<number, { before: string; after: string }> | null>(null);
  const inspector = useRef<HTMLDivElement>(null);
  const lastTrigger = useRef<HTMLButtonElement | null>(null);
  const queue = useRef<HTMLDivElement>(null);
  useEffect(() => { setPage(1); }, [filter]);
  const entries = rows.map((row, index) => ({ row, index })).filter(({ row, index }) => matchesImportFilter(row, filter, categories, selected.has(index)) && `${row.product?.name ?? ""} ${row.id} ${row.product?.category ?? ""}`.toLowerCase().includes(query.trim().toLowerCase()));
  const pages = Math.max(1, Math.ceil(entries.length / pageSize));
  const current = Math.min(page, pages);
  const visible = entries.slice((current - 1) * pageSize, current * pageSize);
  const matchingEligible = entries.filter(({ row }) => importReadiness(row, categories).eligible).map(entry => entry.index);
  const matchingSelected = matchingEligible.filter(index => selected.has(index));
  const outsideSelected = [...selected].filter(index => !entries.some(entry => entry.index === index)).length;
  const complete = rows.flatMap((row, index) => importReadiness(row, categories).complete ? [index] : []);
  const categoryMatches = entries.filter(({ row, index }) => suggestions[index] && suggestions[index] !== row.product?.category);
  const photoRows = entries.filter(({ row }) => importReadiness(row, categories).photos.length < 4);
  const activeRow = active === null ? undefined : rows[active];
  const position = entries.findIndex(entry => entry.index === active);
  const nextEntry = position >= 0 ? entries[position + 1] : entries.find(entry => entry.index > (active ?? -1)) ?? entries[0];
  const pickFilter = (value: ImportReviewFilter) => { onFilter(value); setPage(1); setFeedback(""); };
  const focusInspector = () => requestAnimationFrame(() => {
    inspector.current?.querySelector<HTMLElement>("#import-inspector-title")?.focus({ preventScroll: true });
    const split = inspector.current?.parentElement;
    const rect = inspector.current?.getBoundingClientRect();
    const offset = inspector.current ? parseFloat(getComputedStyle(inspector.current).scrollMarginTop) || 0 : 0;
    if ((split && getComputedStyle(split).gridTemplateColumns.split(" ").length < 2) || (rect && (rect.top < offset || rect.top > window.innerHeight * 0.6))) inspector.current?.scrollIntoView({ behavior: "auto", block: "start" });
  });
  const openRow = (index: number, trigger?: HTMLButtonElement) => { if (trigger) lastTrigger.current = trigger; setActive(index); focusInspector(); };
  const reviewNext = () => { if (!nextEntry) return; setPage(Math.floor(entries.findIndex(entry => entry.index === nextEntry.index) / pageSize) + 1); openRow(nextEntry.index); };
  const closeReview = () => { setActive(null); requestAnimationFrame(() => { if (lastTrigger.current?.isConnected) lastTrigger.current.focus({ preventScroll: true }); else queue.current?.focus({ preventScroll: true }); }); };
  const exportBriefs = (items: ImportRow[]) => {
    try { downloadCsv("gardenia-product-photo-briefs.csv", [[...photoBriefHeaders], ...items.map(photoBriefCells)]); setExportError(""); setFeedback(`${items.length} editing briefs exported for manual handoff. No images were generated.`); }
    catch { setExportError("The briefs could not be exported. Your review is kept; please retry."); }
  };
  const changePage = (next: number) => { setPage(next); queue.current?.focus({ preventScroll: true }); queue.current?.scrollIntoView({ block: "start", behavior: "auto" }); };

  return <section id="import-row-review" aria-labelledby="import-review-title" className="min-w-0 scroll-mt-ds-xl border border-border bg-background">
    <header className="flex flex-wrap items-start justify-between gap-ds-md border-b border-border p-ds-lg">
      <div><p className="type-caption text-muted-foreground">02 / REVIEW BY EXCEPTION</p><h3 id="import-review-title" tabIndex={-1} className="type-label mt-ds-xs text-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">Resolve less. Approve faster.</h3><p className="type-body mt-ds-sm max-w-prose text-muted-foreground">Filter what needs work, review a listing, then move straight to the next.</p></div>
      <div className="flex flex-wrap gap-ds-sm"><button type="button" disabled={disabled || !complete.length} onClick={() => { onSelectRows(complete, true, true); setFeedback(`Selection replaced with ${complete.length} complete listings across all rows. Final approval is still required.`); }} className="ds-button ds-button-secondary gap-ds-sm"><ClipboardCheck size={17} aria-hidden="true" /><span>{`Select complete only (${complete.length})`}</span></button><a href="#import-approval" className="ds-button ds-button-primary gap-ds-sm">Final approval<ArrowRight size={16} aria-hidden="true" /></a></div>
    </header>
    <div className="flex flex-wrap gap-ds-sm border-b border-border px-ds-lg py-ds-md" aria-label="Review shortcuts">
      <button type="button" disabled={disabled} aria-pressed={filter === "all"} onClick={() => pickFilter("all")} className="ds-button ds-button-secondary aria-pressed:bg-primary aria-pressed:text-primary-foreground">All rows</button>
      <button type="button" disabled={disabled} aria-pressed={filter === "attention"} onClick={() => pickFilter("attention")} className="ds-button ds-button-secondary aria-pressed:bg-primary aria-pressed:text-primary-foreground">Needs attention</button>
      <button type="button" disabled={disabled} aria-pressed={filter === "ready"} onClick={() => pickFilter("ready")} className="ds-button ds-button-secondary aria-pressed:bg-primary aria-pressed:text-primary-foreground">Ready to approve</button>
      <button type="button" disabled={disabled} aria-pressed={filter === "selected"} onClick={() => pickFilter("selected")} className="ds-button ds-button-secondary gap-ds-sm aria-pressed:bg-primary aria-pressed:text-primary-foreground"><span>Selected</span><span className="tabular-nums">{selected.size}</span></button>
    </div>
    <div className="grid items-end gap-ds-md border-b border-border p-ds-lg md:grid-cols-2">
      <label className="ds-field min-w-0"><span className="ds-field-label">Find a product</span><div className="relative"><Search size={17} className="pointer-events-none absolute left-ds-md top-1/2 -translate-y-1/2 text-muted-foreground" aria-hidden="true" /><input type="search" value={query} disabled={disabled} onChange={event => { setQuery(event.target.value); setPage(1); }} placeholder="Product, SKU or category" className="ds-input w-full pl-ds-2xl" /></div></label>
      <label className="ds-field min-w-0"><span className="ds-field-label">Review focus</span><select disabled={disabled} value={filter} onChange={event => pickFilter(event.target.value as ImportReviewFilter)} className="ds-input w-full"><option value="all">All rows</option><option value="attention">Needs attention</option><option value="ready">Ready to approve</option><option value="selected">Selected for save</option><option value="errors">Blocking errors</option><option value="category">Category placement</option><option value="inquiry">Inquiry safeguards</option><option value="photos">Missing cover</option><option value="views">Fewer than four images</option><option value="details">Missing name / description</option><option value="create">New products</option><option value="update">Updates</option><option value="unchanged">Unchanged</option></select></label>
    </div>
    {categoryMatches.length > 0 && <details className="border-b border-border bg-secondary/40 px-ds-lg"><summary className="type-label flex min-h-12 cursor-pointer items-center gap-ds-sm py-ds-md"><Tags size={17} aria-hidden="true" /><span>{`Review category suggestions (${categoryMatches.length} matching rows)`}</span></summary><div className="pb-ds-lg"><p className="type-body mb-ds-md max-w-prose text-muted-foreground">Suggestions are not verified. Apply only after checking the item names and proposed destinations below; other categories stay unchanged.</p><ul className="divide-y divide-border border-y border-border">{categoryMatches.map(({ row, index }, matchIndex) => <li key={`${index}-${matchIndex}`} className="grid gap-ds-sm py-ds-md md:grid-cols-2"><span className="type-label break-words">{row.product?.name || row.id}</span><span className="type-body break-words">{`${row.product?.category || "No category"} → ${suggestions[index]}`}</span></li>)}</ul><button type="button" disabled={disabled} onClick={() => { setCategoryUndo(Object.fromEntries(categoryMatches.map(({ row, index }) => [index, { before: row.product?.category ?? "", after: suggestions[index] }]))); onCategories(Object.fromEntries(categoryMatches.map(({ index }) => [index, suggestions[index]]))); setFeedback(`${categoryMatches.length} category matches applied to this review. No prices, stock or visibility changed.`); }} className="ds-button ds-button-secondary mt-ds-md gap-ds-sm"><Check size={16} aria-hidden="true" /><span>{`Apply ${categoryMatches.length} reviewed matches`}</span></button></div></details>}
    {categoryUndo && <div className="flex flex-wrap items-center justify-between gap-ds-md border-b border-border px-ds-lg py-ds-sm"><p className="type-caption text-muted-foreground">Undo the latest category batch; later individual changes are kept.</p><button type="button" disabled={disabled} onClick={() => { const undoable = Object.entries(categoryUndo).filter(([index, change]) => rows[Number(index)]?.product?.category === change.after); undoable.forEach(([index, change]) => onCategory(Number(index), change.before)); setCategoryUndo(null); setFeedback(`${undoable.length} category matches restored. Later individual edits were kept.`); }} className="type-label min-h-11 underline underline-offset-4">Undo category matches</button></div>}
    <div className="flex flex-wrap items-center justify-between gap-ds-md border-b border-border bg-muted/30 px-ds-lg py-ds-md">
      <div className="flex flex-wrap items-center gap-ds-md"><label className="type-label flex min-h-11 items-center gap-ds-sm"><input type="checkbox" checked={matchingEligible.length > 0 && matchingSelected.length === matchingEligible.length} disabled={!matchingEligible.length || disabled} onChange={event => onSelectRows(matchingEligible, event.target.checked)} className="size-5 accent-primary" /><span>{`Select ${matchingEligible.length} matching changes`}</span></label><button type="button" disabled={disabled || !matchingSelected.length} onClick={() => onSelectRows(matchingEligible, false)} className="type-label min-h-11 underline underline-offset-4">Clear matching</button></div>
      <button type="button" disabled={disabled || !photoRows.length} onClick={() => exportBriefs(photoRows.map(entry => entry.row))} className="type-label inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4"><ArrowDownToLine size={15} aria-hidden="true" /><span>{`Photo briefs (${photoRows.length})`}</span></button>
      <p className="type-caption w-full text-muted-foreground">{`${selected.size} selected in total · ${outsideSelected} outside this view. Matching actions include all result pages; briefs cover matching rows with fewer than four images.`}</p>
    </div>
    {feedback && <p role="status" className="type-body border-b border-border bg-accent px-ds-lg py-ds-md">{feedback}</p>}
    {exportError && <p role="alert" className="type-body border-b border-border px-ds-lg py-ds-md text-destructive">{exportError}</p>}
    <div data-inspecting={!!activeRow} className="import-review-split grid min-w-0 items-start">
      <div ref={queue} tabIndex={-1} aria-label="Import review results" className="min-w-0 scroll-mt-ds-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
        <ul className="divide-y divide-border">
          {visible.map(({ row, index }, visibleIndex) => {
            const state = importReadiness(row, categories);
            return <li key={`${row.row}-${index}`} data-import-row={index} data-active={active === index} data-selected={selected.has(index)} className="min-w-0 border-l-2 border-transparent p-ds-md data-[active=true]:border-primary data-[active=true]:bg-muted/50 data-[selected=true]:bg-accent/20 sm:p-ds-lg">
              <div className="flex items-start gap-ds-md">
                <input type="checkbox" aria-label={`Save line ${row.row}: ${row.product?.name || row.id || "Unnamed product"}`} checked={selected.has(index)} onChange={() => onToggle(index)} disabled={disabled || !state.eligible} className="mt-ds-xs size-5 shrink-0 accent-primary" />
                <div className="relative hidden size-16 shrink-0 items-center justify-center overflow-hidden border border-border bg-muted sm:flex"><Camera size={20} strokeWidth={1.2} className="text-muted-foreground" aria-hidden="true" />{row.product?.image && <img key={row.product.image} src={row.product.image} alt={`Supplied reference for ${row.product.name}`} loading="lazy" onError={event => { event.currentTarget.hidden = true; }} className="absolute inset-0 h-full w-full object-contain" />}</div>
                <div className="min-w-0 flex-1">
                  <p className="type-caption text-muted-foreground">{`LINE ${row.row} / ${row.action}`}</p>
                  <h4 className="type-label mt-ds-xs break-words text-lg">{row.product?.name || row.id || "Unnamed product"}</h4>
                  <p className="type-caption mt-ds-xs break-words text-muted-foreground">{`${row.id || "Missing SKU"} · ${row.product?.category || "No category"}`}</p>
                  <p className="type-body mt-ds-sm">{row.product ? `${rentalPriceLabel(row.product)} · ${state.stock ? `${row.product.stock} units` : "Stock unconfirmed"}` : "Product details need correction"}</p>
                  <div className="mt-ds-md flex flex-wrap items-center justify-between gap-ds-sm"><p data-ready={state.complete} data-blocked={!!row.errors.length} className="type-caption bg-secondary px-ds-sm py-ds-xs text-secondary-foreground data-[ready=true]:bg-success data-[ready=true]:text-success-foreground data-[blocked=true]:bg-warning data-[blocked=true]:text-warning-foreground">{state.label}</p><button type="button" id={`import-review-trigger-${index}`} disabled={disabled} aria-expanded={active === index} aria-controls="import-active-inspector" onClick={event => openRow(index, event.currentTarget)} className="type-label inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4"><span>Review</span><ArrowRight size={15} aria-hidden="true" /></button></div>
                  <p className="type-caption mt-ds-xs text-muted-foreground">{`${state.photos.length}/4 images supplied · ${row.product?.active ? "Active on save" : "Archived on save"}${row.errors.length ? ` · ${row.errors.length} blockers` : ""}`}</p>
                </div>
              </div>
            </li>;
          })}
        </ul>
        {!entries.length && <div className="p-ds-xl text-center"><Check size={24} className="mx-auto text-muted-foreground" aria-hidden="true" /><p className="type-body mt-ds-md">{query ? "No products match this search." : "No rows need this review."}</p><p className="type-body mt-ds-sm text-muted-foreground">Your other rows and selections are kept.</p><button type="button" disabled={disabled} onClick={() => { setQuery(""); pickFilter("all"); }} className="ds-button ds-button-secondary mt-ds-md">Show all rows</button></div>}
        <footer className="flex flex-wrap items-center justify-between gap-ds-md border-t border-border p-ds-lg"><p role="status" className="type-caption text-muted-foreground">{`${entries.length} matching · Page ${current} of ${pages}`}</p><div className="flex gap-ds-sm"><button type="button" disabled={disabled || current <= 1} onClick={() => changePage(current - 1)} className="ds-button ds-button-secondary" aria-label="Previous review page"><ChevronLeft size={17} aria-hidden="true" /></button><button type="button" disabled={disabled || current >= pages} onClick={() => changePage(current + 1)} className="ds-button ds-button-secondary" aria-label="Next review page"><ChevronRight size={17} aria-hidden="true" /></button></div></footer>
      </div>
      {activeRow && active !== null && <div ref={inspector} id="import-active-inspector" className="import-review-inspector min-w-0 scroll-mt-ds-xl p-ds-md">
        <ProductImportInspector key={active} row={activeRow} index={active} categories={categories} suggestion={suggestions[active]} selected={selected.has(active)} disabled={disabled} hasNext={!!nextEntry} valueFor={valueFor} onField={onField} onCategory={onCategory} onPhotos={onPhotos} onPhotoBusy={onPhotoBusy} onBrief={() => exportBriefs([activeRow])} onClose={closeReview} onNext={reviewNext} onStageNext={() => { onSelectRows([active], true); setFeedback(`Line ${activeRow.row} staged for final approval.`); reviewNext(); }} />
      </div>}
    </div>
  </section>;
}
