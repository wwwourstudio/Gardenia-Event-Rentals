import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, CircleAlert, Download, ListChecks, Play, ShieldCheck } from "lucide-react";
import { auditBasis, operationalFindings, type AuditStatus } from "../../lib/operational-audit";
import { runOperationalChecks, type OperationalCheckRun } from "../../lib/operational-checks";
import { downloadCsv } from "../../lib/download";

export function OperationalAudit() {
  const [filter, setFilter] = useState<AuditStatus | "All">("All");
  const [run, setRun] = useState<OperationalCheckRun | null>(null);
  const [feedback, setFeedback] = useState("");
  const [exportError, setExportError] = useState(false);
  const findings = operationalFindings.filter(item => filter === "All" || item.status === filter);
  const blockers = operationalFindings.filter(item => item.priority === "Critical" && item.status === "Open gap").length;
  const exportReport = () => {
    try {
      downloadCsv("gardenia-blueprint-audit.csv", [
        [auditBasis.title], ["Blueprint", auditBasis.source], ["Basis", auditBasis.authority], ["Method", auditBasis.method], ["Limits", auditBasis.limits],
        ["Exported at", new Date().toISOString()], ["Customer data", "Not included"], [],
        ["ID", "Priority", "Status", "Workstream", "Finding", "Source evidence", "Next action", "Destination", "Source files"],
        ...operationalFindings.map(item => [item.id, item.priority, item.status, item.area, item.title, item.evidence, item.next, item.to, item.sources.join("; ")]), [],
        ["Local regression fixtures", run ? run.at : "Not run"], ["Check", "Result", "Detail"],
        ...(run?.checks.map(check => [check.label, check.passed ? "Passed fixture" : "Failed fixture", check.detail]) ?? [["Synthetic fixtures", "Not run", "No test results are implied by this source review."]]),
      ]);
      setExportError(false); setFeedback("Audit report prepared for download. It contains source findings and any fixture results, not customer records.");
    } catch { setExportError(true); setFeedback("The report could not be prepared. No records were changed; try the download again."); }
  };

  return <div className="space-y-ds-xl">
    <section aria-labelledby="audit-basis-title" className="grid border border-border bg-card xl:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
      <div className="p-ds-lg sm:p-ds-xl">
        <p className="type-caption text-muted-foreground">SOURCE REVIEW · NOT PRODUCTION CERTIFICATION</p>
        <h2 id="audit-basis-title" className="type-body mt-ds-md flex items-center gap-ds-sm font-bold"><ShieldCheck size={21} className="shrink-0" aria-hidden="true" />Operational truth before automation</h2>
        <p className="type-body mt-ds-md max-w-prose text-muted-foreground">The blueprint sets the sequence: trusted inventory first, accountable warehouse work second, then approved financial rules and grounded guidance. Local safeguards are useful, but they do not make this a shared production rental system.</p>
        <p className="type-label mt-ds-lg border-l-2 border-destructive pl-ds-md text-destructive">{`${blockers} critical architecture gaps remain open. Guard added does not mean runtime-verified.`}</p>
        <div className="mt-ds-xl flex flex-wrap gap-ds-md"><button type="button" onClick={exportReport} className="ds-button ds-button-primary gap-ds-sm"><Download size={17} aria-hidden="true" />Download full audit</button><a href="#audit-local-checks" className="ds-button ds-button-secondary gap-ds-sm"><ListChecks size={17} aria-hidden="true" />Review local checks</a></div>
      </div>
      <aside aria-label="Blueprint implementation order" className="border-t border-border bg-secondary/50 p-ds-lg sm:p-ds-xl xl:border-l xl:border-t-0">
        <h3 className="type-label">Follow this order</h3>
        <ol className="type-body mt-ds-md list-inside list-decimal space-y-ds-sm text-muted-foreground">
          <li>Trusted inventory & reservations</li>
          <li>Warehouse verification & Hospital</li>
          <li>Owner-controlled financial rules</li>
          <li>JEPA-assisted inspiration matching</li>
          <li>Grounded content & B2B growth</li>
          <li>Field safety & advanced planning</li>
        </ol>
        <p className="type-caption mt-ds-lg border-t border-border pt-ds-md text-muted-foreground">No blueprint benchmark becomes a customer charge, policy or capability without owner approval and implementation.</p>
      </aside>
    </section>
    {feedback && <p role={exportError ? "alert" : "status"} data-error={exportError} className="type-body border border-border bg-secondary p-ds-md text-foreground data-[error=true]:border-destructive data-[error=true]:text-destructive">{feedback}</p>}

    <section aria-labelledby="audit-findings-title" className="border border-border bg-card">
      <header className="flex flex-wrap items-end justify-between gap-ds-lg border-b border-border p-ds-lg sm:p-ds-xl">
        <div><h2 id="audit-findings-title" className="type-body font-bold">Findings & next decisions</h2><p className="type-caption mt-ds-sm text-muted-foreground">Source changes, open gaps, owner decisions and unverified behavior stay separate.</p></div>
        <div className="ds-field w-full sm:w-auto"><label htmlFor="audit-status" className="ds-field-label">Finding status</label><select id="audit-status" className="ds-input w-full sm:w-auto" value={filter} onChange={event => setFilter(event.target.value as AuditStatus | "All")}><option value="All">All findings</option><option>Guard added</option><option>Open gap</option><option>Owner decision</option><option>Verification needed</option></select></div>
      </header>
      <p role="status" className="type-caption border-b border-border px-ds-lg py-ds-md text-muted-foreground sm:px-ds-xl">{`${findings.length} of ${operationalFindings.length} findings shown · Blueprint priority order, not a readiness score`}</p>
      <ol className="divide-y divide-border">
        {findings.map((item, index) => <li key={item.id} id={`finding-${item.id}`} className={`grid gap-ds-lg p-ds-lg sm:p-ds-xl lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] ${item.className}`}>
          <div className="min-w-0">
            <p className="type-caption text-muted-foreground">{`${item.priority} · ${item.area}`}</p>
            <h3 className="type-body mt-ds-sm font-bold">{item.title}</h3>
            <p data-status={item.status} className="type-label mt-ds-md inline-flex border border-border bg-secondary px-ds-sm py-ds-xs text-secondary-foreground data-[status='Open_gap']:bg-warning data-[status='Open_gap']:text-warning-foreground">{item.status}</p>
          </div>
          <div className="min-w-0">
            <p className="type-body max-w-prose text-muted-foreground">{item.evidence}</p>
            <p className="type-label mt-ds-md">Next action</p><p className="type-body mt-ds-xs max-w-prose text-muted-foreground">{item.next}</p>
            <Link to={item.to} className="type-label mt-ds-md inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4">Open relevant workspace<ArrowUpRight size={16} aria-hidden="true" /></Link>
            <details className="mt-ds-sm"><summary className="type-caption min-h-11 cursor-pointer py-ds-md text-muted-foreground">Source evidence</summary><p className="type-caption break-words pb-ds-sm text-muted-foreground">{item.sources.join(" · ")}</p></details>
          </div>
        </li>)}
      </ol>
    </section>

    <section id="audit-local-checks" aria-labelledby="audit-checks-title" className="scroll-mt-ds-3xl border border-border bg-card p-ds-lg sm:p-ds-xl">
      <div className="flex flex-wrap items-start justify-between gap-ds-lg">
        <div className="max-w-prose"><h2 id="audit-checks-title" className="type-body font-bold">Run the actual rules against synthetic fixtures</h2><p className="type-body mt-ds-sm text-muted-foreground">Checks cover stock boundaries, hold releases, lifecycle gates, quote arithmetic, CSV review and safe links. They call application functions without writing inventory, sending requests, charging payments or training a model.</p></div>
        <button type="button" onClick={() => setRun(runOperationalChecks())} className="ds-button ds-button-secondary gap-ds-sm"><Play size={16} aria-hidden="true" />Run local fixtures</button>
      </div>
      <p role="status" className="type-label mt-ds-lg border-t border-border pt-ds-lg">{run ? `${run.checks.filter(check => check.passed).length} of ${run.checks.length} fixtures passed · ${new Date(run.at).toLocaleString()} · Not an end-to-end result` : "Not run. Source inspection alone does not establish passing tests."}</p>
      {run && <ul className="mt-ds-md grid gap-x-ds-xl divide-y divide-border lg:grid-cols-2">{run.checks.map((check, index) => <li key={check.id} className={`flex items-start gap-ds-sm py-ds-md ${check.className}`}>
        {check.passed ? <ShieldCheck size={18} className="mt-ds-xs shrink-0 text-success-foreground" aria-hidden="true" /> : <CircleAlert size={18} className="mt-ds-xs shrink-0 text-destructive" aria-hidden="true" />}
        <div><p className="type-label">{`${check.passed ? "Passed fixture" : "Failed fixture"} · ${check.label}`}</p>{!check.passed && <p className="type-body mt-ds-xs text-destructive">{check.detail}</p>}</div>
      </li>)}</ul>}
      <p className="type-caption mt-ds-lg text-muted-foreground">Fixtures cannot verify concurrent clients, Firebase rules, hosted email/payment acceptance, image downloads, browser focus behavior or deployed content.</p>
    </section>

    <details className="border border-border bg-card p-ds-lg sm:p-ds-xl"><summary className="type-label min-h-11 cursor-pointer">Audit basis, scope & limitations</summary><p className="type-body mt-ds-md max-w-prose text-muted-foreground">{auditBasis.source}</p><p className="type-body mt-ds-md max-w-prose text-muted-foreground">{auditBasis.authority}</p><p className="type-body mt-ds-md max-w-prose text-muted-foreground">{auditBasis.method}</p><p className="type-body mt-ds-md max-w-prose text-muted-foreground">{auditBasis.limits}</p></details>
  </div>;
}
