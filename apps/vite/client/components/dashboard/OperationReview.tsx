import { useEffect, useRef } from "react";
import { lockPageScroll } from "../../lib/page-scroll-lock";
import { Link } from "react-router-dom";
import { ArrowUpRight, Check, GitBranch, ShieldCheck, X } from "lucide-react";
import { useOperations } from "../../lib/operations-context";
import { studioWorkflows } from "../../lib/operations-workflows";

export function OperationReview() {
  const { selected: signal, inspect, decisionFor, decide, storageError, remote, rateSignal, feedbackFor } = useOperations();
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (!signal || !dialog.current) return;
    const previous = document.activeElement as HTMLElement | null;
    dialog.current.showModal(); const releaseScroll = lockPageScroll(); title.current?.focus();
    return () => { dialog.current?.close(); releaseScroll(); if (previous?.isConnected) previous.focus({ preventScroll: true }); };
  }, [signal?.id]);
  const suggestion = remote?.result.suggestions.find(item => item.signalId === signal?.id);
  const pathways = signal ? studioWorkflows.filter(flow => flow.steps.some(step => step.signals.includes(signal.id))) : [];
  return <dialog ref={dialog} onCancel={() => inspect(null)} aria-labelledby="operation-review-title" className="workspace-dialog m-auto w-full max-w-3xl overflow-y-auto border border-border bg-background p-0 text-foreground">
    {signal && <>
      <header className="flex items-start justify-between gap-ds-lg border-b border-border p-ds-lg md:p-ds-xl">
        <div><span className="type-caption text-muted-foreground">{`${signal.area.toUpperCase()} / DECISION BRIEF`}</span><h2 ref={title} tabIndex={-1} id="operation-review-title" className="workspace-section-title mt-ds-md focus:outline-none">{signal.title}</h2></div>
        <button type="button" onClick={() => inspect(null)} aria-label="Close decision brief" className="flex size-11 shrink-0 items-center justify-center border border-border hover:bg-muted"><X size={19} /></button>
      </header>
      <div className="space-y-ds-xl p-ds-lg md:p-ds-xl">
        <p className="type-body text-muted-foreground">{signal.detail}</p>
        <section aria-labelledby="decision-evidence-title"><h3 id="decision-evidence-title" className="type-label">What this is based on</h3><ul className="mt-ds-md max-h-64 space-y-ds-sm overflow-y-auto border-l-2 border-border pl-ds-lg">{signal.evidence.map((evidence, index) => <li key={`${signal.id}-${index}`} className="type-body text-muted-foreground">{evidence}</li>)}</ul><p className="type-caption mt-ds-md text-muted-foreground">{`Sources: ${signal.sources.join(" + ")} · evaluated locally · deterministic rules`}</p></section>
        <section className="border border-border bg-secondary p-ds-lg" aria-labelledby="decision-synergy-title"><h3 id="decision-synergy-title" className="type-label flex items-center gap-ds-sm"><GitBranch size={17} aria-hidden="true" />One improvement, connected benefits</h3><p className="type-body mt-ds-md text-muted-foreground">{signal.impact}</p><div className="mt-ds-md flex flex-wrap gap-x-ds-lg gap-y-ds-sm">{signal.related.map((item, index) => <Link key={item.to} to={item.to} onClick={() => inspect(null)} className="type-label inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4">{item.label}<ArrowUpRight size={14} aria-hidden="true" /></Link>)}</div></section>
        {pathways.length > 0 && <section aria-labelledby="review-pathways-title"><h3 id="review-pathways-title" className="type-label">Follow this decision through the studio</h3><nav aria-label="Workflows affected by this decision" className="mt-ds-sm divide-y divide-border">{pathways.map((flow, index) => <Link key={flow.id} to={`/dashboard?view=workflows&flow=${flow.id}&step=${flow.steps.find(step => step.signals.includes(signal.id))?.id}`} onClick={() => inspect(null)} className={`type-label flex min-h-12 items-center justify-between gap-ds-md hover:underline ${flow.className}`}><span>{flow.label}</span><ArrowUpRight size={15} aria-hidden="true" /></Link>)}</nav></section>}
        {suggestion && <section className="border border-border p-ds-lg" aria-labelledby="remote-advice-title"><span className="type-caption text-muted-foreground">{`EXTERNAL MODEL / ${remote?.result.model}`}</span><h3 id="remote-advice-title" className="type-label mt-ds-md">Additional advisory perspective</h3><p className="type-body mt-ds-md whitespace-pre-line text-muted-foreground">{suggestion.rationale}</p><p className="type-body mt-ds-md whitespace-pre-line">{suggestion.nextStep}</p><p className="type-caption mt-ds-md text-muted-foreground">Unverified model output. Review against source records; no action has been executed.</p></section>}
        <fieldset className="border border-border p-ds-lg">
          <legend className="type-label px-ds-sm">Improve the next review</legend>
          <p className="type-body text-muted-foreground">Was this local rule useful? Feedback stays on this device and can be reviewed before export; it does not train a model automatically.</p>
          <div className="mt-ds-md flex flex-wrap gap-ds-sm">
            <button type="button" aria-pressed={feedbackFor(signal) === "helpful"} onClick={() => rateSignal(signal, "helpful")} className="ds-button ds-button-secondary aria-pressed:bg-primary aria-pressed:text-primary-foreground">Helpful</button>
            <button type="button" aria-pressed={feedbackFor(signal) === "needs-review"} onClick={() => rateSignal(signal, "needs-review")} className="ds-button ds-button-secondary aria-pressed:bg-primary aria-pressed:text-primary-foreground">Needs correction</button>
          </div>
          {feedbackFor(signal) && <p role="status" className="type-caption mt-ds-md text-muted-foreground">Feedback saved for this version of the source records.</p>}
        </fieldset>
        <p className="type-body flex items-start gap-ds-md text-muted-foreground"><ShieldCheck size={20} className="mt-ds-xs shrink-0" aria-hidden="true" />Reviewing a signal never confirms a quote, changes stock, verifies a payment, or sends a message. A source change brings the signal back for review.</p>
        {storageError && <p role="alert" className="type-body text-destructive">{storageError}</p>}
      </div>
      <footer className="flex flex-wrap items-center justify-between gap-ds-md border-t border-border p-ds-lg md:px-ds-xl">
        <button type="button" onClick={() => decide(signal, decisionFor(signal) === "reviewed" ? "reset" : "reviewed")} className="ds-button ds-button-secondary min-h-12 gap-ds-sm"><Check size={16} aria-hidden="true" /><span>{decisionFor(signal) === "reviewed" ? "Reopen review" : "Mark reviewed"}</span></button>
        <Link to={signal.to} onClick={() => inspect(null)} className="ds-button ds-button-primary min-h-12 gap-ds-md">{signal.action}<ArrowUpRight size={16} aria-hidden="true" /></Link>
      </footer>
    </>}
  </dialog>;
}
