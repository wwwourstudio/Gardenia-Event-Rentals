import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight, BrainCircuit, GitBranch, Network, RefreshCw } from "lucide-react";
import { useOperations } from "../../lib/operations-context";
import type { Workstream } from "../../lib/operations-engine";

export function OperationsCockpit({ area, onAreaChange }: { area: Workstream | "All"; onAreaChange: (area: Workstream | "All") => void }) {
  const ops = useOperations();
  const [notice, setNotice] = useState("");
  const visible = ops.signals.filter(signal => (area === "All" || signal.area === area) && (!ops.decisionFor(signal) || signal.priority === "Critical"));
  const focus = visible[0];
  const local = ops.services.filter(service => service.state === "local").length;
  const gaps = ops.services.filter(service => service.state === "required" || service.state === "error").length;
  const critical = ops.signals.filter(signal => signal.priority === "Critical").length;
  return <section aria-labelledby="cockpit-title" className="min-w-0 border border-border bg-card">
    <header className="flex flex-wrap items-center justify-between gap-ds-md border-b border-border px-ds-lg py-ds-md">
      <div><h2 id="cockpit-title" className="type-label flex items-center gap-ds-sm"><BrainCircuit size={18} aria-hidden="true" />Compass / operations desk</h2><p className="type-caption mt-ds-xs text-muted-foreground">JEPA prototype guidance · deterministic local rules</p></div>
      <button type="button" onClick={() => { ops.refresh(); setNotice(`Local records re-evaluated at ${new Date().toLocaleTimeString()}. No external service was contacted.`); }} className="type-label inline-flex min-h-11 items-center gap-ds-sm px-ds-sm hover:bg-secondary"><RefreshCw size={15} aria-hidden="true" />Recheck records</button>
    </header>
    {notice && <p role="status" className="type-caption border-b border-border bg-secondary px-ds-lg py-ds-sm text-muted-foreground">{notice}</p>}
    <div role="group" aria-label="Focus a workstream" className="flex flex-wrap gap-ds-xs border-b border-border p-ds-sm">
      <button type="button" aria-pressed={area === "All"} onClick={() => onAreaChange("All")} className="type-label min-h-11 px-ds-md text-muted-foreground hover:bg-muted aria-pressed:bg-primary aria-pressed:text-primary-foreground">All work</button>
      <button type="button" aria-pressed={area === "Sales"} onClick={() => onAreaChange("Sales")} className="type-label min-h-11 px-ds-md text-muted-foreground hover:bg-muted aria-pressed:bg-primary aria-pressed:text-primary-foreground">Sales</button>
      <button type="button" aria-pressed={area === "Operations"} onClick={() => onAreaChange("Operations")} className="type-label min-h-11 px-ds-md text-muted-foreground hover:bg-muted aria-pressed:bg-primary aria-pressed:text-primary-foreground">Events & stock</button>
      <button type="button" aria-pressed={area === "Collection"} onClick={() => onAreaChange("Collection")} className="type-label min-h-11 px-ds-md text-muted-foreground hover:bg-muted aria-pressed:bg-primary aria-pressed:text-primary-foreground">Collection</button>
      <button type="button" aria-pressed={area === "Publishing"} onClick={() => onAreaChange("Publishing")} className="type-label min-h-11 px-ds-md text-muted-foreground hover:bg-muted aria-pressed:bg-primary aria-pressed:text-primary-foreground">Publishing</button>
      <button type="button" aria-pressed={area === "Systems"} onClick={() => onAreaChange("Systems")} className="type-label min-h-11 px-ds-md text-muted-foreground hover:bg-muted aria-pressed:bg-primary aria-pressed:text-primary-foreground">Systems</button>
    </div>
    <div className="dashboard-focus-grid grid xl:grid-cols-[minmax(0,1.6fr)_minmax(320px,1fr)]">
      <section className="operations-focus flex flex-col items-start bg-primary p-ds-lg text-primary-foreground lg:p-ds-xl" aria-labelledby="next-decision-title">
        <p className="type-caption flex flex-wrap items-center gap-ds-sm text-primary-foreground/80"><span>START HERE</span><span aria-hidden="true">/</span><span>{focus ? `${focus.area} · ${focus.priority}` : "Review queue"}</span></p>
        <h3 id="next-decision-title" className="workspace-section-title mt-ds-md max-w-2xl">{focus?.title || "Your unreviewed queue is clear."}</h3>
        <p className="type-body mt-ds-md max-w-2xl text-primary-foreground/80">{focus?.detail || "No unreviewed flags match this focus. Reviewed issues may still need source changes; this is not a live-service verification."}</p>
        <div className="mt-ds-lg flex flex-wrap items-center gap-ds-lg">
          {focus ? <button type="button" onClick={() => ops.inspect(focus.id)} className="ds-button ds-button-secondary gap-ds-lg border-primary-foreground bg-background text-foreground">Review the decision<ArrowRight size={16} aria-hidden="true" /></button> : <Link to="/dashboard?view=history" className="ds-button ds-button-secondary gap-ds-lg bg-background text-foreground">Open review history<ArrowUpRight size={16} aria-hidden="true" /></Link>}
          <p className="type-caption text-primary-foreground/80">{focus ? `${focus.sources.length} source groups · no automatic action` : "Owner decisions remain in control"}</p>
        </div>
        <p className="type-caption mt-ds-lg border-t border-primary-foreground/20 pt-ds-md text-primary-foreground/80">{`Last evaluated ${new Date(ops.scan).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} · ${critical} critical ${critical === 1 ? "flag remains" : "flags remain"} across the studio`}</p>
      </section>
      <aside className="p-ds-lg lg:p-ds-xl" aria-labelledby="connected-benefits-title">
        <h3 id="connected-benefits-title" className="type-label flex items-center gap-ds-sm"><GitBranch size={17} aria-hidden="true" />Why this comes next</h3>
        <p className="type-body mt-ds-md text-muted-foreground">{focus?.impact || "One shared context connects quotes, collection, events and content. Work on the source instead of correcting the same fact in several places."}</p>
        <nav aria-label="Related next steps" className="mt-ds-lg divide-y divide-border">
          {focus ? <><Link to={focus.to} className="type-label flex min-h-12 items-center justify-between gap-ds-md py-ds-sm hover:underline"><span>{focus.action}</span><ArrowUpRight size={15} aria-hidden="true" /></Link>{focus.related.slice(0, 2).map((item, index) => <Link key={item.to} to={item.to} className="type-label flex min-h-12 items-center justify-between gap-ds-md py-ds-sm hover:underline"><span>{item.label}</span><ArrowUpRight size={15} aria-hidden="true" /></Link>)}</> : <Link to="/dashboard?view=workflows" className="type-label flex min-h-12 items-center justify-between gap-ds-md hover:underline">Explore connected workflows<ArrowUpRight size={15} aria-hidden="true" /></Link>}
        </nav>
      </aside>
    </div>
    <footer className="flex flex-wrap items-center justify-between gap-ds-md border-t border-border bg-secondary px-ds-lg py-ds-md">
      <p className="type-caption flex flex-wrap items-center gap-ds-sm text-muted-foreground"><Network size={16} aria-hidden="true" /><span>{`${local} local services · ${gaps} connection gaps`}</span><span aria-hidden="true">/</span><span>{ops.remote ? "Schema-valid external advice" : ops.endpoint ? "Model URL saved, not verified" : "Learned JEPA inference not connected"}</span></p>
      <Link to="/dashboard/connections?view=registry" className="type-label inline-flex min-h-11 items-center gap-ds-sm hover:underline">Inspect all connections<ArrowUpRight size={15} aria-hidden="true" /></Link>
    </footer>
  </section>;
}
