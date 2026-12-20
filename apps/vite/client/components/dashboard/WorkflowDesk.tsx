import { Link, useSearchParams } from "react-router-dom";
import { ArrowRight, ArrowUpRight, GitBranch, Layers, ShieldCheck } from "lucide-react";
import { useOperations } from "../../lib/operations-context";
import { studioWorkflows } from "../../lib/operations-workflows";

export function WorkflowDesk() {
  const ops = useOperations();
  const [params, setParams] = useSearchParams();
  const flow = studioWorkflows.find(item => item.id === params.get("flow")) || studioWorkflows[0];
  const step = flow.steps.find(item => item.id === params.get("step")) || flow.steps[0];
  const selectFlow = (id: string) => setParams(previous => { const next = new URLSearchParams(previous); next.set("flow", id); next.delete("step"); return next; }, { preventScrollReset: true });
  const selectStep = (id: string) => setParams(previous => { const next = new URLSearchParams(previous); next.set("step", id); return next; }, { preventScrollReset: true });
  const active = ops.signals.filter(signal => step.signals.includes(signal.id));
  const dependencies = ops.services.filter(service => step.services.includes(service.id));
  const flowChecks = ops.signals.filter(signal => flow.steps.some(item => item.signals.includes(signal.id)));
  const gaps = dependencies.filter(service => service.state === "required" || service.state === "error");
  return <section aria-labelledby="workflow-desk-title" className="min-w-0 border border-border bg-card">
    <header className="flex flex-wrap items-start justify-between gap-ds-lg border-b border-border p-ds-lg lg:p-ds-xl"><div><p className="type-caption flex items-center gap-ds-sm text-muted-foreground"><GitBranch size={16} aria-hidden="true" />SHARED CONTEXT / PRACTICAL HANDOFFS</p><h2 id="workflow-desk-title" className="workspace-section-title mt-ds-sm">One source. Every next step.</h2><p className="type-body mt-ds-sm max-w-3xl text-muted-foreground">Follow a workflow to see which records it uses, what needs review, and where an improvement carries forward.</p></div><Link to="/dashboard/intelligence?view=world" className="type-label inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4">World-model blueprint<ArrowUpRight size={15} aria-hidden="true" /></Link></header>
    <div role="group" aria-label="Choose a connected workflow" className="flex flex-wrap gap-ds-sm border-b border-border p-ds-lg">
      <button type="button" onClick={() => selectFlow("occasion")} aria-pressed={flow.id === "occasion"} className="ds-button ds-button-secondary aria-pressed:bg-primary aria-pressed:text-primary-foreground">Inquiry to event</button>
      <button type="button" onClick={() => selectFlow("collection")} aria-pressed={flow.id === "collection"} className="ds-button ds-button-secondary aria-pressed:bg-primary aria-pressed:text-primary-foreground">Collection to confidence</button>
      <button type="button" onClick={() => selectFlow("editorial")} aria-pressed={flow.id === "editorial"} className="ds-button ds-button-secondary aria-pressed:bg-primary aria-pressed:text-primary-foreground">Inspiration to story</button>
      <button type="button" onClick={() => selectFlow("foundation")} aria-pressed={flow.id === "foundation"} className="ds-button ds-button-secondary aria-pressed:bg-primary aria-pressed:text-primary-foreground">Setup to launch</button>
    </div>
    <div className={`p-ds-lg lg:p-ds-xl ${flow.className}`}>
      <div className="flex flex-wrap items-center justify-between gap-ds-md"><p className="type-body max-w-3xl text-muted-foreground">{flow.description}</p><p className="type-caption border border-border px-ds-sm py-ds-xs">{`${flowChecks.length} active checks · not a completion score`}</p></div>
      <ol className="mt-ds-xl grid gap-ds-sm md:grid-cols-2 xl:grid-cols-4">
        {flow.steps.map((item, index) => {
          const flags = ops.signals.filter(signal => item.signals.includes(signal.id));
          const critical = flags.some(signal => signal.priority === "Critical");
          return <li key={item.id} className={`min-w-0 workflow-stage-${item.id}`}><button type="button" aria-pressed={step.id === item.id} aria-controls="workflow-stage-detail" onClick={() => selectStep(item.id)} className="flex h-full min-h-28 w-full items-start gap-ds-md border border-border bg-background p-ds-md text-left hover:bg-secondary aria-pressed:border-primary aria-pressed:bg-secondary"><span className="type-caption flex size-8 shrink-0 items-center justify-center border border-border bg-card tabular-nums">{String(index + 1).padStart(2, "0")}</span><span className="min-w-0"><span className="type-label block">{item.title}</span><span data-critical={critical} className="type-caption mt-ds-sm block text-muted-foreground data-[critical=true]:text-destructive">{flags.length ? `${flags.length} active ${flags.length === 1 ? "check" : "checks"}${critical ? " · critical" : ""}` : "No active flags"}</span></span><ArrowRight size={15} className="ml-auto mt-ds-xs shrink-0" aria-hidden="true" /></button></li>;
        })}
      </ol>
      <div id="workflow-stage-detail" className="dashboard-focus-grid mt-ds-xl grid gap-ds-xl xl:grid-cols-[minmax(0,1.4fr)_minmax(300px,1fr)]">
        <section aria-labelledby="workflow-stage-title"><p className="type-caption text-muted-foreground">SELECTED STAGE</p><h3 id="workflow-stage-title" className="workspace-section-title mt-ds-sm">{step.title}</h3><p className="type-body mt-ds-md max-w-3xl text-muted-foreground">{step.description}</p>
          <div className="mt-ds-lg border-l-2 border-primary pl-ds-lg"><h4 className="type-label flex items-center gap-ds-sm"><Layers size={16} aria-hidden="true" />What carries forward</h4><p className="type-body mt-ds-sm text-muted-foreground">{step.output}</p></div>
          <Link to={step.to} className="ds-button ds-button-primary mt-ds-xl gap-ds-lg">{step.action}<ArrowUpRight size={16} aria-hidden="true" /></Link>
          <section className="mt-ds-xl border-t border-border pt-ds-lg" aria-labelledby="stage-checks-title"><h4 id="stage-checks-title" className="type-label">Evidence to review</h4>{active.length ? <ul className="mt-ds-sm divide-y divide-border">{active.map((signal, index) => <li key={signal.id} className={signal.className}><button type="button" onClick={() => ops.inspect(signal.id)} className="flex min-h-12 w-full items-start justify-between gap-ds-md py-ds-md text-left hover:bg-secondary"><span><span className="type-label block">{signal.title}</span><span className="type-caption mt-ds-xs block text-muted-foreground">{`${signal.priority} · ${ops.decisionFor(signal) === "reviewed" ? "reviewed, source issue remains" : ops.decisionFor(signal) === "snoozed" ? "snoozed for today" : "awaiting review"}`}</span></span><ArrowUpRight size={16} className="mt-ds-xs shrink-0" aria-hidden="true" /></button></li>)}</ul> : <p className="type-body mt-ds-sm text-muted-foreground">No active local rule flags for this stage. Review the source records before making a commitment.</p>}</section>
        </section>
        <aside className="self-start border border-border bg-secondary p-ds-lg" aria-labelledby="stage-dependencies-title"><h3 id="stage-dependencies-title" className="type-label">The dependencies, not just the task</h3><p className="type-body mt-ds-sm text-muted-foreground">{gaps.length ? `${gaps.length} service ${gaps.length === 1 ? "dependency needs" : "dependencies need"} setup or attention. Local review remains available.` : "These sources support this stage. Local or configured does not mean remotely verified."}</p><ul className="mt-ds-lg divide-y divide-border">{dependencies.map((service, index) => <li key={service.id} className={`py-ds-md ${service.className}`}><Link to={service.to} className="type-label flex min-h-11 items-center justify-between gap-ds-sm hover:underline"><span>{service.label}</span><ArrowUpRight size={15} aria-hidden="true" /></Link><p data-state={service.state} className="type-caption text-muted-foreground data-[state=required]:text-warning-foreground data-[state=error]:text-destructive">{service.detail}</p><p className="type-body mt-ds-sm text-muted-foreground">{service.boundary}</p></li>)}</ul><p className="type-caption mt-ds-lg flex items-start gap-ds-sm border-t border-border pt-ds-md text-muted-foreground"><ShieldCheck size={16} className="mt-ds-xs shrink-0" aria-hidden="true" />JEPA prototype guidance. No step executes a booking, payment, publication or deployment.</p></aside>
      </div>
    </div>
  </section>;
}
