import { ArrowRight, FileText, HardDrive } from "lucide-react";
import { Link } from "react-router-dom";
import type { QuoteRequest } from "../../lib/quote-requests";

export function QuoteRequestsOverview({ requests, onNew }: { requests: QuoteRequest[]; onNew: () => void }) {
  const active = requests.filter(request => !request.archived);
  return <>
    <section aria-label="Quote request overview" className="grid grid-cols-2 divide-x divide-border border border-border bg-card lg:grid-cols-4">
      <div className="p-ds-lg lg:p-ds-xl"><p className="type-caption text-muted-foreground">ACTIVE REQUESTS</p><p className="type-heading mt-ds-sm font-body font-medium tabular-nums">{active.length}</p><p className="type-caption mt-ds-sm text-muted-foreground">Every conversation, in one place</p></div>
      <div className="p-ds-lg lg:p-ds-xl"><p className="type-caption text-muted-foreground">AWAITING REVIEW</p><p className="type-heading mt-ds-sm font-body font-medium tabular-nums">{active.filter(request => request.stage === "New").length}</p><button type="button" onClick={onNew} className="type-label mt-ds-sm inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4">Review new requests <ArrowRight size={14} aria-hidden="true" /></button></div>
      <div className="border-t border-border p-ds-lg lg:border-t-0 lg:p-ds-xl"><p className="type-caption text-muted-foreground">IN PROGRESS</p><p className="type-heading mt-ds-sm font-body font-medium tabular-nums">{active.filter(request => request.stage === "Reviewing").length}</p><p className="type-caption mt-ds-sm text-muted-foreground">Being considered by the studio</p></div>
      <div className="border-t border-border p-ds-lg lg:border-t-0 lg:p-ds-xl"><p className="type-caption text-muted-foreground">QUOTES SHARED</p><p className="type-heading mt-ds-sm font-body font-medium tabular-nums">{active.filter(request => request.stage === "Quoted").length}</p><p className="type-caption mt-ds-sm text-muted-foreground">Manually recorded, not bookings</p></div>
    </section>
    <details className="border border-border bg-secondary/40 px-ds-lg">
      <summary className="type-label flex min-h-12 cursor-pointer flex-wrap items-center gap-ds-sm py-ds-sm focus-visible:outline-2 focus-visible:outline-ring"><HardDrive size={16} aria-hidden="true" />Device-local quote workspace<span className="type-caption font-normal text-muted-foreground">— storage & submission details</span></summary>
      <div className="border-t border-border py-ds-lg"><p className="type-body max-w-4xl text-muted-foreground">This workspace keeps requests prepared or submitted in this browser, including rental checkout and design inquiries. Prepared requests are not proof of delivery. Form-service acceptance is shown separately from studio review.</p><p className="type-body mt-ds-sm max-w-4xl text-muted-foreground">It does not receive requests from other visitors or devices. A shared submission database with authenticated owner access is required for a live central inbox. This local dashboard is not an access-control boundary; use a trusted device and export records before clearing browser data.</p><Link to="/dashboard/settings" className="type-label mt-ds-md inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4"><FileText size={15} aria-hidden="true" />Review studio connections</Link></div>
    </details>
  </>;
}
