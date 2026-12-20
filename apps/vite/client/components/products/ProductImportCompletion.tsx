import { ArrowDownToLine, Camera, Check, Sparkles } from "lucide-react";
import type { CompletionSummary } from "../../lib/product-completion";
import type { ImportRow } from "../../lib/rental-import";
import { importReadiness, type ImportReviewFilter } from "../../lib/product-import-review";

type Props = { rows: ImportRow[]; categories: string[]; summary: CompletionSummary | null; disabled: boolean; filter: ImportReviewFilter; onFilter: (filter: ImportReviewFilter) => void; onComplete: () => void; onDownload: () => void };

export function ProductImportCompletion({ rows, categories, summary, disabled, filter, onFilter, onComplete, onDownload }: Props) {
  const states = rows.map(row => importReadiness(row, categories));
  const ready = states.filter(state => state.complete).length;
  const blocked = rows.filter(row => row.errors.length).length;
  const categoryReview = states.filter(state => state.categoryReview).length;
  const missingPhotos = states.filter(state => !state.photos.length).length;
  const inquiry = states.filter(state => state.inquiry).length;
  return <section aria-labelledby="jepa-completion-title" className="border border-border bg-card">
    <div className="flex flex-wrap items-start justify-between gap-ds-lg p-ds-lg">
      <div><p className="type-caption flex items-center gap-ds-sm text-muted-foreground"><Sparkles size={16} aria-hidden="true" />JEPA COMPASS / PROTOTYPE GUIDANCE</p><h3 id="jepa-completion-title" className="type-label mt-ds-sm text-xl">Your approval worklist</h3><p className="type-body mt-ds-sm max-w-prose text-muted-foreground">Start with blockers. Keep unknown facts inquiry-only. Save only what you approve.</p></div>
      <div className="flex flex-wrap gap-ds-sm"><button type="button" disabled={disabled} onClick={onComplete} className="ds-button ds-button-secondary gap-ds-sm"><Sparkles size={16} aria-hidden="true" />Prepare missing details</button><button type="button" disabled={disabled || !rows.length} onClick={onDownload} className="ds-button ds-button-secondary gap-ds-sm"><ArrowDownToLine size={16} aria-hidden="true" />Prepared CSV</button></div>
    </div>
    <div className="grid grid-cols-2 gap-px border-y border-border bg-border lg:grid-cols-4" aria-label="Jump to review focus">
      <button type="button" disabled={disabled} aria-pressed={filter === "ready"} onClick={() => onFilter("ready")} className="bg-background p-ds-lg text-left hover:bg-muted aria-pressed:bg-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"><span className="type-caption block text-muted-foreground">Ready to approve</span><span className="type-label mt-ds-sm block text-3xl tabular-nums">{ready}</span><span className="type-caption mt-ds-xs block text-muted-foreground">Core fields present · Verify facts</span></button>
      <button type="button" disabled={disabled} aria-pressed={filter === "errors"} onClick={() => onFilter("errors")} className="bg-background p-ds-lg text-left hover:bg-muted aria-pressed:bg-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"><span className="type-caption block text-muted-foreground">Blocking errors</span><span className="type-label mt-ds-sm block text-3xl tabular-nums">{blocked}</span><span className="type-caption mt-ds-xs block text-muted-foreground">Fix or exclude from save</span></button>
      <button type="button" disabled={disabled} aria-pressed={filter === "category"} onClick={() => onFilter("category")} className="bg-background p-ds-lg text-left hover:bg-muted aria-pressed:bg-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"><span className="type-caption block text-muted-foreground">Category placement</span><span className="type-label mt-ds-sm block text-3xl tabular-nums">{categoryReview}</span><span className="type-caption mt-ds-xs block text-muted-foreground">New, missing or fallback</span></button>
      <button type="button" disabled={disabled} aria-pressed={filter === "photos"} onClick={() => onFilter("photos")} className="bg-background p-ds-lg text-left hover:bg-muted aria-pressed:bg-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"><span className="type-caption block text-muted-foreground">Missing cover</span><span className="type-label mt-ds-sm block text-3xl tabular-nums">{missingPhotos}</span><span className="type-caption mt-ds-xs block text-muted-foreground">Upload exact-item photography</span></button>
    </div>
    <div className="flex flex-wrap items-center justify-between gap-ds-md px-ds-lg py-ds-md">
      {summary ? <p role="status" className="type-caption flex items-start gap-ds-sm text-muted-foreground"><Check size={16} className="shrink-0" aria-hidden="true" /><span>{`${summary.skus} SKUs assigned · ${summary.categories} categories prepared · ${summary.details} detail fields completed`}</span></p> : <p className="type-caption text-muted-foreground">Prepare missing details after matching your columns.</p>}
      <button type="button" disabled={disabled} onClick={() => onFilter("inquiry")} className="type-label min-h-11 underline underline-offset-4">{`Review inquiry safeguards (${inquiry})`}</button>
    </div>
    <details className="border-t border-border px-ds-lg"><summary className="type-caption min-h-11 cursor-pointer py-ds-md text-muted-foreground">What JEPA prepares · Photo generation limits</summary><div className="grid gap-ds-lg pb-ds-lg lg:grid-cols-2"><p className="type-body text-muted-foreground">Source records and editorial templates fill copy gaps. Category rules or an active local metadata model may suggest placement. Rates, inventory, dimensions and inclusions are never invented.</p><p className="type-body flex items-start gap-ds-sm text-muted-foreground"><Camera size={18} className="mt-ds-xs shrink-0" aria-hidden="true" /><span>Image generation is not connected. Export an editing brief, supply authorized exact-item references, then upload and review the results. Saving updates this browser; public release is separate.</span></p></div></details>
  </section>;
}
