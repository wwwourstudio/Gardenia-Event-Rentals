import { useState } from "react";
import { ArrowRight, Check, CircleCheck, Search } from "lucide-react";
import { useOperations } from "../../lib/operations-context";
import type { Workstream } from "../../lib/operations-engine";

export function OperationsQueue({ workstream, onWorkstreamChange }: { workstream?: Workstream | "All"; onWorkstreamChange?: (area: Workstream | "All") => void } = {}) {
  const { signals, inspect, decisionFor, decide, storageError } = useOperations();
  const [localArea, setLocalArea] = useState<Workstream | "All">("All");
  const area = workstream ?? localArea;
  const setArea = (next: Workstream | "All") => { setLocalArea(next); onWorkstreamChange?.(next); };
  const [query, setQuery] = useState("");
  const [showSnoozed, setShowSnoozed] = useState(false);
  const [reviewState, setReviewState] = useState("pending");
  const [expanded, setExpanded] = useState(false);
  const filtered = signals.filter(signal => (area === "All" || signal.area === area)
    && `${signal.title} ${signal.detail} ${signal.sources.join(" ")}`.toLowerCase().includes(query.trim().toLowerCase())
    && (showSnoozed || decisionFor(signal) !== "snoozed")
    && (reviewState === "all" || reviewState === "reviewed" && decisionFor(signal) === "reviewed" || reviewState === "pending" && (signal.priority === "Critical" || decisionFor(signal) !== "reviewed")));
  const visible = expanded ? filtered : filtered.slice(0, 4);
  const snoozed = signals.filter(signal => decisionFor(signal) === "snoozed").length;

  return <section aria-labelledby="operations-queue-title" className="min-w-0 border border-border bg-card">
    <header className="flex flex-wrap items-start justify-between gap-ds-md border-b border-border p-ds-lg lg:p-ds-xl">
      <div><p className="type-caption text-muted-foreground">CONNECTED PRIORITIES</p><h2 id="operations-queue-title" className="workspace-section-title mt-ds-sm">Needs your attention</h2><p className="type-body mt-ds-sm text-muted-foreground">Review the evidence, then choose your next step.</p></div>
      <p role="status" className="type-label border border-border px-ds-sm py-ds-xs tabular-nums">{`${filtered.length} ${filtered.length === 1 ? "signal" : "signals"}`}</p>
    </header>
    <div className="border-b border-border bg-muted/20 p-ds-lg lg:px-ds-xl">
      <div className="grid items-end gap-ds-md sm:grid-cols-2">
        <div className="ds-field"><label htmlFor="operations-search" className="ds-field-label">Find a priority</label><div className="relative"><Search size={16} className="pointer-events-none absolute left-ds-md top-1/2 -translate-y-1/2 text-muted-foreground" aria-hidden="true" /><input id="operations-search" value={query} onChange={event => { setQuery(event.target.value); setExpanded(false); }} type="search" placeholder="Search signals or sources…" aria-controls="operations-results" className="ds-input min-h-12 w-full pl-ds-2xl" /></div></div>
        <div className="ds-field"><label htmlFor="operations-workstream" className="ds-field-label">Workstream</label><select id="operations-workstream" value={area} onChange={event => { setArea(event.target.value as Workstream | "All"); setExpanded(false); }} aria-controls="operations-results" className="ds-input min-h-12 w-full"><option value="All">All workstreams</option><option value="Sales">Sales</option><option value="Operations">Operations</option><option value="Collection">Collection</option><option value="Publishing">Publishing</option><option value="Systems">Systems</option></select></div>
      </div>
      <div className="ds-field mt-ds-md"><label htmlFor="operations-review-state" className="ds-field-label">Review status</label><select id="operations-review-state" value={reviewState} onChange={event => { setReviewState(event.target.value); setExpanded(false); }} className="ds-input min-h-12 w-full"><option value="pending">Needs review · includes all critical flags</option><option value="reviewed">Already reviewed · source issue may remain</option><option value="all">All review states</option></select></div>
      <div className="mt-ds-sm flex flex-wrap items-center justify-between gap-x-ds-md gap-y-ds-xs">
        <label className="type-label inline-flex min-h-11 cursor-pointer items-center gap-ds-sm text-muted-foreground"><input type="checkbox" checked={showSnoozed} onChange={event => { setShowSnoozed(event.target.checked); setExpanded(false); }} className="size-4" /><span>{`Include snoozed (${snoozed})`}</span></label>
        {(query || area !== "All" || showSnoozed || reviewState !== "pending") && <button type="button" onClick={() => { setArea("All"); setQuery(""); setShowSnoozed(false); setReviewState("pending"); setExpanded(false); }} className="type-label min-h-11 underline underline-offset-4">Reset filters</button>}
      </div>
    </div>
    <div id="operations-results" className="divide-y divide-border">
      {visible.map((signal, index) => <article key={signal.id} data-signal-order={index} className={`p-ds-lg lg:px-ds-xl ${signal.className}`}>
        <div className="flex flex-wrap items-center justify-between gap-ds-sm">
          <p className="type-caption flex flex-wrap items-center gap-ds-sm text-muted-foreground"><span data-priority={signal.priority} className="border border-border px-ds-sm py-ds-xs data-[priority=Critical]:border-destructive data-[priority=Critical]:bg-destructive data-[priority=Critical]:text-destructive-foreground data-[priority=Review]:bg-warning data-[priority=Review]:text-warning-foreground">{signal.priority}</span><span>{signal.area}</span></p>
          {decisionFor(signal) === "reviewed" && <span className="type-caption inline-flex items-center gap-ds-xs text-muted-foreground"><Check size={13} aria-hidden="true" />Reviewed · still open</span>}
          {decisionFor(signal) === "snoozed" && <span className="type-caption text-muted-foreground">Snoozed today</span>}
        </div>
        <h3 className="type-label mt-ds-md">{signal.title}</h3>
        <p className="type-body mt-ds-sm max-w-3xl text-muted-foreground">{signal.detail}</p>
        <div className="mt-ds-md flex flex-wrap items-center justify-between gap-ds-sm">
          <span className="type-caption text-muted-foreground">{`${signal.sources.length} connected sources`}</span>
          <div className="flex flex-wrap items-center gap-ds-lg">
            {signal.priority !== "Critical" && <button type="button" onClick={() => decide(signal, decisionFor(signal) === "snoozed" ? "reset" : "snoozed")} className="type-caption min-h-11 text-muted-foreground underline underline-offset-4 hover:text-foreground">{decisionFor(signal) === "snoozed" ? "Bring back" : "Snooze today"}</button>}
            <button type="button" onClick={() => inspect(signal.id)} aria-label={`Review priority: ${signal.title}`} className="type-label inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4 hover:text-muted-foreground">Review priority<ArrowRight size={16} aria-hidden="true" /></button>
          </div>
        </div>
      </article>)}
      {!filtered.length && <div className="flex flex-col items-start gap-ds-md p-ds-xl"><CircleCheck size={24} strokeWidth={1.4} className="text-accent-foreground" aria-hidden="true" /><h3 className="type-label">No signals in this view</h3><p className="type-body max-w-xl text-muted-foreground">Try another workstream, clear your search, or include reviewed and snoozed signals. A clear view does not verify that every operation is ready.</p><button type="button" onClick={() => { setArea("All"); setQuery(""); setReviewState("all"); setShowSnoozed(true); setExpanded(false); }} className="ds-button ds-button-secondary">Show all signals</button></div>}
    </div>
    {filtered.length > 4 && <footer className="border-t border-border px-ds-lg py-ds-sm lg:px-ds-xl"><button type="button" onClick={() => setExpanded(!expanded)} aria-expanded={expanded} aria-controls="operations-results" className="type-label flex min-h-12 w-full items-center justify-between gap-ds-md"><span>{expanded ? "Show the first four priorities" : `See all ${filtered.length} priorities`}</span><ArrowRight size={16} aria-hidden="true" /></button></footer>}
    {storageError && <p role="alert" className="type-body border-t border-border p-ds-lg text-destructive">{storageError}</p>}
  </section>;
}
