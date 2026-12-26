import { useEffect, useRef } from "react";
import { lockPageScroll } from "../../lib/page-scroll-lock";
import { Link, useLocation } from "react-router-dom";
import { ArrowRight, ArrowUpRight, BrainCircuit, Network, X } from "lucide-react";
import { useOperations } from "../../lib/operations-context";
import { workspaceContext } from "../../lib/workspace-context";

/** On-demand context, not another permanent toolbar between the owner and their work. */
export function WorkspaceIntelligenceBar({ expanded = false, onToggle }: { expanded?: boolean; onToggle?: () => void }) {
  const { pathname } = useLocation();
  const ops = useOperations();
  const dialog = useRef<HTMLDialogElement>(null);
  const context = workspaceContext(pathname);
  const relevant = ops.signals.filter(signal => !context.area || signal.area === context.area || signal.related.some(item => item.to.split(/[?#]/)[0] === pathname));
  const unreviewed = relevant.filter(signal => !ops.decisionFor(signal) || signal.priority === "Critical");
  const service = ops.services.find(item => item.to.split(/[?#]/)[0] === pathname || (pathname.startsWith("/dashboard/journal/") && item.id === "journal"));
  useEffect(() => {
    const element = dialog.current;
    if (!element || !expanded) return;
    const previous = document.activeElement as HTMLElement | null;
    if (!element.open) element.showModal();
    const releaseScroll = lockPageScroll();
    return () => { if (element.open) element.close(); releaseScroll(); if (previous?.isConnected) previous.focus({ preventScroll: true }); };
  }, [expanded]);
  const inspect = (id: string) => { onToggle?.(); requestAnimationFrame(() => ops.inspect(id)); };
  return <dialog ref={dialog} id="workspace-guidance" aria-labelledby="workspace-guidance-title" onCancel={event => { event.preventDefault(); onToggle?.(); }} onClick={event => {
    if (event.target instanceof Element && event.target.closest("a[href]")) { onToggle?.(); return; }
    if (event.target !== event.currentTarget) return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) onToggle?.();
  }} className="workspace-guidance-dialog fixed inset-y-0 right-0 left-auto m-0 ml-auto h-dvh max-h-dvh w-full max-w-lg overflow-hidden border-l border-border bg-background p-0 text-foreground">
    <header className="flex items-start justify-between gap-ds-lg border-b border-border p-ds-lg sm:p-ds-xl"><div><p className="type-caption flex items-center gap-ds-sm text-muted-foreground"><BrainCircuit size={17} aria-hidden="true" />JEPA PROTOTYPE / LOCAL RULES</p><h2 id="workspace-guidance-title" className="workspace-section-title mt-ds-sm">Your workspace Compass</h2></div><button type="button" onClick={onToggle} aria-label="Close workspace Compass" className="flex size-11 shrink-0 items-center justify-center border border-border hover:bg-secondary"><X size={18} aria-hidden="true" /></button></header>
    <div className="workspace-guidance-body min-h-0 flex-1 space-y-ds-xl overflow-y-auto p-ds-lg sm:p-ds-xl">
      <section aria-labelledby="workspace-next-title"><p className="type-caption text-muted-foreground">IN THIS WORKSPACE</p><h3 id="workspace-next-title" className="type-label mt-ds-sm">A clearer next step</h3><p className="type-body mt-ds-sm text-muted-foreground">{context.purpose}</p>{service && <p className="type-caption mt-ds-md border-l-2 border-input pl-ds-md text-muted-foreground">{service.detail}</p>}</section>
      <section aria-labelledby="workspace-checks-title"><div className="flex items-center justify-between gap-ds-md"><h3 id="workspace-checks-title" className="type-label">Checks to review</h3><span className="type-caption text-muted-foreground">{`${unreviewed.length} pending`}</span></div>
        {unreviewed.length ? <ul className="mt-ds-md divide-y divide-border border-y border-border">{unreviewed.slice(0, 5).map((signal, index) => <li key={signal.id} className={signal.className}><button type="button" onClick={() => inspect(signal.id)} className="group flex min-h-16 w-full items-start justify-between gap-ds-md py-ds-md text-left"><span><span data-priority={signal.priority} className="type-caption block text-muted-foreground data-[priority=Critical]:text-destructive">{`${signal.priority} · ${signal.area}`}</span><span className="type-label mt-ds-xs block group-hover:underline">{signal.title}</span></span><ArrowRight size={16} className="mt-ds-sm shrink-0" aria-hidden="true" /></button></li>)}</ul> : <p className="type-body mt-ds-md border border-border bg-secondary p-ds-md text-muted-foreground">No unreviewed rule flags here. Source records and disconnected services still need owner verification.</p>}
        {unreviewed.length > 5 && <Link to="/dashboard#operations-queue" className="type-label mt-ds-sm inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4">See the full queue<ArrowRight size={15} aria-hidden="true" /></Link>}
      </section>
      <section aria-labelledby="workspace-sources-title"><h3 id="workspace-sources-title" className="type-label">What informs this guidance</h3><ul className="mt-ds-md flex flex-wrap gap-ds-sm">{context.inputs.map((source, index) => <li key={source} className="type-caption border border-border bg-secondary px-ds-sm py-ds-xs">{source}</li>)}</ul><p className="type-caption mt-ds-md text-muted-foreground">Local checks update when saved source records change. Feedback is stored for review; it does not train a model.</p></section>
      <section aria-labelledby="workspace-handoffs-title"><h3 id="workspace-handoffs-title" className="type-label">Carry this work forward</h3><nav aria-label="Connected workspace handoffs" className="mt-ds-md divide-y divide-border border-y border-border">{context.feeds.map((feed, index) => <Link key={feed.to} to={feed.to} className="type-label flex min-h-12 items-center justify-between gap-ds-md py-ds-sm hover:underline"><span>{feed.label}</span><ArrowUpRight size={15} aria-hidden="true" /></Link>)}</nav><Link to="/dashboard?view=workflows" className="type-caption mt-ds-sm inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4">Explore complete workflows<ArrowRight size={15} aria-hidden="true" /></Link><Link to="/dashboard/intelligence" className="type-caption mt-ds-sm inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4">Open Intelligence lab<ArrowUpRight size={15} aria-hidden="true" /></Link></section>
      <section className="border border-border bg-muted/30 p-ds-lg" aria-labelledby="compass-adapter-title"><h3 id="compass-adapter-title" className="type-label flex items-center gap-ds-sm"><Network size={17} aria-hidden="true" />External model advice</h3><p className="type-body mt-ds-sm text-muted-foreground">{ops.remote ? "Schema-valid suggestions are available for the current snapshot. Model identity and training are not verified." : ops.endpoint ? "An endpoint is configured. Review the exact snapshot before sending a request." : "Not connected. Local checks work without an external model."}</p><button type="button" onClick={() => { onToggle?.(); requestAnimationFrame(() => ops.setModelRequestOpen(true)); }} className="ds-button ds-button-secondary mt-ds-lg w-full">Review model request</button><Link to="/dashboard/connections?view=registry" className="type-caption mt-ds-sm inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4">Inspect all service connections<ArrowUpRight size={15} aria-hidden="true" /></Link></section>
    </div>
  </dialog>;
}
