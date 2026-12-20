import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, BrainCircuit, Check, RefreshCw } from "lucide-react";
import { useOperations } from "../../lib/operations-context";
import { useQuoteRequests } from "../../lib/quote-requests";

export function WorkdayBrief() {
  const ops = useOperations();
  const requests = useQuoteRequests().filter(item => !item.archived);
  const focus = ops.signals.find(signal => signal.priority === "Critical" || !ops.decisionFor(signal));
  const [notice, setNotice] = useState("");
  return <section aria-labelledby="workday-brief-title" className="workday-brief grid border border-border bg-secondary xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
    <div className="p-ds-lg lg:p-ds-xl">
      <div className="flex flex-wrap items-center justify-between gap-ds-sm"><p className="type-label flex items-center gap-ds-sm"><BrainCircuit size={18} strokeWidth={1.5} aria-hidden="true" />Compass recommends</p><span data-critical={focus?.priority === "Critical"} className="type-caption border border-border bg-background px-ds-sm py-ds-xs text-muted-foreground data-[critical=true]:border-destructive data-[critical=true]:text-destructive">{focus ? `${focus.priority} · ${focus.area}` : "No pending rule flags"}</span></div>
      <h2 id="workday-brief-title" className="workspace-section-title mt-ds-lg">{focus?.title || "Start with your next conversation."}</h2>
      <p className="type-body mt-ds-sm max-w-2xl text-muted-foreground">{focus?.impact || "Review inquiries, check the calendar, and prepare the details for your next event. Local checks are guidance, not a live-service guarantee."}</p>
      <div className="mt-ds-lg flex flex-wrap items-center gap-ds-lg">{focus ? <Link to={focus.to} className="ds-button ds-button-primary gap-ds-lg">{focus.action}<ArrowRight size={16} aria-hidden="true" /></Link> : <Link to="/dashboard/quotes" className="ds-button ds-button-primary gap-ds-lg">Open quote requests<ArrowRight size={16} aria-hidden="true" /></Link>}{focus && <button type="button" onClick={() => ops.inspect(focus.id)} className="type-label min-h-11 underline underline-offset-4">Why this comes next</button>}</div>
      <p className="type-caption mt-ds-lg text-muted-foreground">JEPA prototype · local rules · owner approves every change</p>
    </div>
    <section aria-labelledby="pipeline-title" className="workday-pipeline border-t border-border bg-background/60 p-ds-lg xl:border-t-0 xl:border-l lg:p-ds-xl">
      <div className="flex items-center justify-between gap-ds-md"><h3 id="pipeline-title" className="type-label">Your inquiry pipeline</h3><button type="button" onClick={() => { ops.refresh(); setNotice(`Local checks re-evaluated at ${new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}. No external service contacted.`); }} className="flex size-11 items-center justify-center hover:bg-secondary" aria-label="Recheck saved local records"><RefreshCw size={16} aria-hidden="true" /></button></div>
      <ol className="mt-ds-md divide-y divide-border">
        <li><Link to="/dashboard/quotes?stage=New" className="flex min-h-12 items-center justify-between gap-ds-md py-ds-sm hover:underline"><span className="type-label flex items-center gap-ds-sm"><span className="type-caption text-muted-foreground">01</span>First review</span><span className="type-label tabular-nums">{requests.filter(item => item.stage === "New").length}</span></Link></li>
        <li><Link to="/dashboard/quotes?stage=Reviewing" className="flex min-h-12 items-center justify-between gap-ds-md py-ds-sm hover:underline"><span className="type-label flex items-center gap-ds-sm"><span className="type-caption text-muted-foreground">02</span>Preparing a quote</span><span className="type-label tabular-nums">{requests.filter(item => item.stage === "Reviewing").length}</span></Link></li>
        <li><Link to="/dashboard/quotes?stage=Quoted" className="flex min-h-12 items-center justify-between gap-ds-md py-ds-sm hover:underline"><span className="type-label flex items-center gap-ds-sm"><span className="type-caption text-muted-foreground">03</span>Quote sent / recorded</span><span className="type-label tabular-nums">{requests.filter(item => item.stage === "Quoted").length}</span></Link></li>
      </ol>
      <p className="type-caption mt-ds-md text-muted-foreground">Owner-recorded stages · quotes are not bookings</p>
      {notice && <p role="status" className="type-caption mt-ds-md flex items-start gap-ds-sm text-muted-foreground"><Check size={16} className="shrink-0" aria-hidden="true" /><span>{notice}</span></p>}
    </section>
  </section>;
}
