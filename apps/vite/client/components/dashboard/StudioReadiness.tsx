import { Link } from "react-router-dom";
import { ArrowUpRight, BrainCircuit, GitBranch, Network } from "lucide-react";
import { useOperations } from "../../lib/operations-context";

export function StudioReadiness() {
  const ops = useOperations();
  const critical = ops.signals.filter(signal => signal.priority === "Critical");
  return <aside aria-labelledby="studio-readiness-title" className="flex flex-col border border-border bg-card p-ds-lg">
    <p className="type-caption flex items-center gap-ds-sm text-muted-foreground"><BrainCircuit size={16} aria-hidden="true" />INTELLIGENCE / RUNTIME</p>
    <h2 id="studio-readiness-title" className="workspace-section-title mt-ds-md">Know what’s connected.</h2>
    <dl className="mt-ds-md divide-y divide-border">
      <div className="flex items-start justify-between gap-ds-md py-ds-sm"><dt className="type-label">Reasoning</dt><dd className="type-label text-muted-foreground">Local rules</dd></div>
      <div className="flex items-start justify-between gap-ds-md py-ds-sm"><dt className="type-label">Model service</dt><dd className="type-label text-right text-muted-foreground">{ops.running ? "Requesting…" : ops.remote ? "Response validated" : ops.endpoint ? "Saved · unverified" : "Not connected"}</dd></div>
      <div className="flex items-start justify-between gap-ds-md py-ds-sm"><dt className="type-label">Critical issues</dt><dd data-critical={critical.length > 0} className="type-label tabular-nums data-[critical=true]:text-destructive">{critical.length}</dd></div>
      <div className="flex items-start justify-between gap-ds-md py-ds-sm"><dt className="type-label">Feedback examples</dt><dd className="type-label tabular-nums text-muted-foreground">{ops.feedback.length}</dd></div>
    </dl>
    <div className="mt-auto flex flex-wrap gap-x-ds-lg gap-y-ds-sm border-t border-border pt-ds-md"><button type="button" onClick={() => ops.setModelRequestOpen(true)} className="type-label inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4"><Network size={15} aria-hidden="true" />Model perspective</button><Link to="/dashboard/connections#runtime-diagnostics" className="type-label inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4">Diagnostics<ArrowUpRight size={14} aria-hidden="true" /></Link></div>
    <p className="type-caption mt-ds-sm flex items-center gap-ds-sm text-muted-foreground"><GitBranch size={14} aria-hidden="true" />Shared context, no autonomous commitments.</p>
  </aside>;
}
