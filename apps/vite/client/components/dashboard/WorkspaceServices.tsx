import { Link } from "react-router-dom";
import { ArrowUpRight, HardDrive, Network } from "lucide-react";
import { useOperations } from "../../lib/operations-context";

export function WorkspaceServices() {
  const ops = useOperations();
  const relevant = ops.services.filter(item => ["form", "firebase", "model"].includes(item.id));
  const issues = ops.services.filter(item => item.state === "error").length;
  return <section aria-labelledby="workspace-services-title" className="border border-border bg-card">
    <header className="flex items-center justify-between gap-ds-md border-b border-border p-ds-lg"><h2 id="workspace-services-title" className="type-label flex items-center gap-ds-sm"><Network size={17} aria-hidden="true" />Workspace connections</h2><Link to="/dashboard/connections?view=registry" aria-label="Open full service registry" className="flex size-11 items-center justify-center hover:bg-secondary"><ArrowUpRight size={17} aria-hidden="true" /></Link></header>
    {issues > 0 && <p role="status" className="type-caption border-b border-border bg-warning p-ds-md text-warning-foreground">{`${issues} service ${issues === 1 ? "issue needs" : "issues need"} review.`}</p>}
    <ul className="divide-y divide-border px-ds-lg">{relevant.map((service, index) => <li key={service.id} className={service.className}><Link to={service.to} className="group flex min-h-16 items-start justify-between gap-ds-md py-ds-md"><span className="min-w-0"><span className="type-label block group-hover:underline">{service.label}</span><span data-state={service.state} className="type-caption mt-ds-xs block text-muted-foreground data-[state=error]:text-destructive">{service.detail}</span></span><ArrowUpRight size={14} className="mt-ds-xs shrink-0 text-muted-foreground" aria-hidden="true" /></Link></li>)}</ul>
    <p className="type-caption flex items-start gap-ds-sm border-t border-border bg-muted/30 p-ds-lg text-muted-foreground"><HardDrive size={16} className="mt-ds-xs shrink-0" aria-hidden="true" /><span>Rental records stay on this device. Back up before changing browsers or clearing storage.</span></p>
    <div className="px-ds-lg pb-ds-md"><Link to="/dashboard/data" className="type-label inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4">Data & backup tools<ArrowUpRight size={14} aria-hidden="true" /></Link></div>
  </section>;
}
