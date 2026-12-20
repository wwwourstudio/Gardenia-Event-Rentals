import { useState, type KeyboardEvent } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowRight, ArrowUpRight, BrainCircuit, Check, GitBranch, Network, RefreshCw, ShieldCheck } from "lucide-react";
import { useOperations } from "../../lib/operations-context";
import { workspaceContext } from "../../lib/workspace-context";

export function OwnerCompass() {
  const { pathname } = useLocation();
  const ops = useOperations();
  const context = workspaceContext(pathname);
  const [view, setView] = useState("focus");
  const relevant = ops.signals.filter(signal => !context.area || signal.area === context.area || signal.related.some(item => item.to.split("?")[0] === pathname));
  const criticalElsewhere = ops.signals.filter(signal => signal.priority === "Critical" && !relevant.includes(signal));
  const sorted = [...relevant].sort((a, b) => Number(!!ops.decisionFor(a)) - Number(!!ops.decisionFor(b)));
  const shown = [...criticalElsewhere, ...sorted].slice(0, 5);
  const navigateTabs = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const tabs = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]'));
    const current = tabs.indexOf(document.activeElement as HTMLButtonElement);
    const next = event.key === "Home" ? 0 : event.key === "End" ? tabs.length - 1 : (current + (event.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length;
    tabs[next]?.click(); tabs[next]?.focus();
  };
  return <aside className="px-ds-lg py-ds-xl" aria-label="Contextual workspace assistant">
    <header className="flex items-center justify-between gap-ds-md"><div><p className="type-caption flex items-center gap-ds-sm text-muted-foreground"><BrainCircuit size={17} aria-hidden="true" />GARDENIA COMPASS</p><h2 className="workspace-section-title mt-ds-sm">Your second perspective.</h2></div><button type="button" onClick={ops.refresh} aria-label="Re-evaluate workspace guidance" className="flex size-11 shrink-0 items-center justify-center border border-border hover:bg-muted"><RefreshCw size={15} aria-hidden="true" /></button></header>
    <p className="type-body mt-ds-md text-muted-foreground">{context.purpose}</p>
    <div className="ds-tabs mt-ds-lg">
      <div role="tablist" aria-label="Compass views" onKeyDown={navigateTabs} className="ds-tab-list gap-ds-lg">
        <button type="button" id="compass-focus-tab" role="tab" aria-selected={view === "focus"} tabIndex={view === "focus" ? 0 : -1} aria-controls="compass-context-panel" onClick={() => setView("focus")} className="ds-tab">Focus</button>
        <button type="button" id="compass-impact-tab" role="tab" aria-selected={view === "impact"} tabIndex={view === "impact" ? 0 : -1} aria-controls="compass-context-panel" onClick={() => setView("impact")} className="ds-tab">Connections</button>
        <button type="button" id="compass-model-tab" role="tab" aria-selected={view === "model"} tabIndex={view === "model" ? 0 : -1} aria-controls="compass-context-panel" onClick={() => setView("model")} className="ds-tab">Model</button>
      </div>
      <div id="compass-context-panel" role="tabpanel" tabIndex={0} aria-labelledby={`compass-${view}-tab`} className="ds-tab-panel text-foreground">
        {view === "focus" && <>
          <p className="type-caption border-b border-border py-ds-md text-muted-foreground">{`${relevant.length} linked checks · ${relevant.filter(signal => ops.decisionFor(signal) === "reviewed").length} reviewed`}</p>
          <div className="divide-y divide-border">{shown.map((signal, index) => <section key={signal.id} className={`py-ds-lg ${signal.className}`}>
            <p className="type-caption flex items-center gap-ds-sm text-muted-foreground"><span data-priority={signal.priority} className="border border-border px-ds-sm py-ds-xs data-[priority=Critical]:border-destructive data-[priority=Critical]:bg-destructive data-[priority=Critical]:text-destructive-foreground data-[priority=Review]:bg-warning data-[priority=Review]:text-warning-foreground">{signal.priority}</span><span>{signal.area}</span>{ops.decisionFor(signal) === "reviewed" && <Check size={14} aria-label="Reviewed" />}</p>
            <h3 className="type-label mt-ds-md">{signal.title}</h3>
            <p className="type-body mt-ds-sm text-muted-foreground">{signal.detail}</p>
            {ops.remote?.result.suggestions.some(item => item.signalId === signal.id) && <p className="type-caption mt-ds-sm text-accent-foreground">External perspective available</p>}
            <button type="button" onClick={() => ops.inspect(signal.id)} className="type-label mt-ds-sm inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4">Review evidence<ArrowRight size={14} aria-hidden="true" /></button>
          </section>)}</div>
          {!shown.length && <section className="py-ds-xl"><ShieldCheck size={23} aria-hidden="true" /><h3 className="type-label mt-ds-md">No active flags in this workspace</h3><p className="type-body mt-ds-sm text-muted-foreground">The current checks found no issues. This is not verification of stock, delivery, payments, or service uptime.</p></section>}
        </>}
        {view === "impact" && <div className="space-y-ds-lg py-ds-lg">
          <section><h3 className="type-label flex items-center gap-ds-sm"><GitBranch size={17} aria-hidden="true" />{context.task}</h3><p className="type-body mt-ds-md text-muted-foreground">Saved inputs evaluated here:</p><ul className="mt-ds-sm list-inside list-disc space-y-ds-sm">{context.inputs.map((input, index) => <li key={input} className="type-body text-muted-foreground">{input}</li>)}</ul></section>
          <section className="border-t border-border pt-ds-lg"><h3 className="type-label">Where this work carries forward</h3><nav aria-label="Downstream workspaces" className="mt-ds-md divide-y divide-border">{context.feeds.map((feed, index) => <Link key={feed.to} to={feed.to} className="type-label flex min-h-12 items-center justify-between gap-ds-sm py-ds-sm hover:underline"><span>{feed.label}</span><ArrowUpRight size={15} aria-hidden="true" /></Link>)}</nav></section>
          <p className="type-body border border-border bg-secondary p-ds-md text-muted-foreground">Updates feed the same checks automatically after saving. Unsaved fields, private message bodies, and photo pixels are not inspected.</p>
        </div>}
        {view === "model" && <div className="space-y-ds-lg py-ds-lg">
          <section className="border border-border bg-secondary p-ds-lg"><Network size={23} aria-hidden="true" /><h3 className="type-label mt-ds-md">{ops.running ? "Advisory request in progress" : ops.remote ? "External advice received" : ops.endpoint ? "Endpoint saved · not currently verified" : "Local reasoning is active"}</h3><p className="type-body mt-ds-md text-muted-foreground">{ops.remote ? `Reported model: ${ops.remote.result.model}. The response format is valid; training and correctness are unverified.` : "JEPA-inspired deterministic rules connect the workspace. A trained JEPA model is not included. You can attach your deployed advisory service."}</p></section>
          <button type="button" onClick={() => ops.setModelRequestOpen(true)} className="ds-button ds-button-primary w-full gap-ds-sm">{ops.endpoint ? "Review & request perspective" : "Inspect model connection"}<ArrowUpRight size={15} aria-hidden="true" /></button>
          {ops.running && <button type="button" onClick={() => ops.cancelModel()} className="ds-button ds-button-secondary w-full">Cancel request</button>}
          {ops.modelError && <p role="alert" className="type-body text-destructive">{ops.modelError}</p>}
          {ops.remoteStale && <p role="status" className="type-body text-warning-foreground">Records have changed. Old advice is hidden; review a fresh snapshot before requesting again.</p>}
          <Link to="/dashboard/connections#runtime-diagnostics" className="type-label inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4">Request diagnostics<ArrowUpRight size={15} aria-hidden="true" /></Link>
        </div>}
      </div>
    </div>
    <p className="type-caption mt-ds-lg border-t border-border pt-ds-lg text-muted-foreground">JEPA-inspired guidance. Owner decisions. No automatic bookings, messages, payments, publishing, or training.</p>
  </aside>;
}
