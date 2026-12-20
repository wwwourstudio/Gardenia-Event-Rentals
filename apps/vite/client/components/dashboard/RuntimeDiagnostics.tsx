import { useState } from "react";
import { Link } from "react-router-dom";
import { Activity, ArrowUpRight, Check, CircleAlert, Download, FlaskConical, Network } from "lucide-react";
import { useOperations } from "../../lib/operations-context";
import { operationsContract, testOperationsContract } from "../../lib/operations-endpoint";
import { studioWorkflows, testWorkflowRegistry } from "../../lib/operations-workflows";
import { routingAudit, testRoutingNavigation } from "../../lib/routing-audit";
import { dashboardExperienceAudit } from "../../lib/dashboard-experience-audit";

export function RuntimeDiagnostics() {
  const ops = useOperations();
  const [tests, setTests] = useState<ReturnType<typeof testOperationsContract> | null>(null);
  const [testedAt, setTestedAt] = useState("");
  const [notice, setNotice] = useState("");
  const last = ops.requestLog[0];
  const runTests = () => { setTests([...testOperationsContract(), ...testWorkflowRegistry(new Set(ops.services.map(service => service.id))), ...testRoutingNavigation()]); setTestedAt(new Date().toISOString()); setNotice("Local contract, workflow-dependency and navigation-history fixtures evaluated. No browser journeys or remote services were verified, and no records or history entries were modified."); };
  const exportDiagnostics = () => {
    const data = { createdAt: new Date().toISOString(), scope: "Session request metadata, local safety fixtures and source reviews; not browser end-to-end verification or a remote uptime guarantee.", endpointConfigured: !!ops.endpoint, currentSnapshotAdviceValid: !!ops.remote, services: ops.services, workflows: studioWorkflows, contract: operationsContract, routingAudit, dashboardExperienceAudit, tests, testedAt, requests: ops.requestLog };
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
    const link = document.createElement("a"); link.href = url; link.download = "gardenia-adapter-diagnostics.json"; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
    setNotice("Diagnostics export prepared. No client records or source snapshots are included.");
  };
  return <section id="runtime-diagnostics" aria-labelledby="runtime-diagnostics-title" className="scroll-mt-ds-xl border border-border bg-card">
    <header className="flex flex-wrap items-start justify-between gap-ds-lg border-b border-border p-ds-lg lg:p-ds-xl"><div><p className="type-caption flex items-center gap-ds-sm text-muted-foreground"><Activity size={16} aria-hidden="true" />OBSERVABILITY / NO GREENWASHING</p><h2 id="runtime-diagnostics-title" className="workspace-section-title mt-ds-md">Trace the actual request.</h2><p className="type-body mt-ds-sm max-w-3xl text-muted-foreground">Inspect transport, validation, and cancellation separately. A valid response is not proof of trained JEPA inference, payment settlement, authentication, or a deployed website.</p></div><button type="button" onClick={exportDiagnostics} className="ds-button ds-button-secondary gap-ds-sm"><Download size={15} aria-hidden="true" />Export diagnostics</button></header>
    <dl className="grid border-b border-border sm:grid-cols-3"><div className="border-b border-border p-ds-lg sm:border-b-0 sm:border-r"><dt className="type-caption text-muted-foreground">CURRENT ADAPTER STATE</dt><dd className="type-label mt-ds-md">{ops.running ? "Request in progress" : ops.modelError ? "Last attempt did not complete" : ops.remote ? "Schema-valid advice available" : ops.endpoint ? "Configured · not currently verified" : "No deployed endpoint"}</dd></div><div className="border-b border-border p-ds-lg sm:border-b-0 sm:border-r"><dt className="type-caption text-muted-foreground">LATEST ROUND TRIP</dt><dd className="type-label mt-ds-md tabular-nums">{last ? `${last.duration} ms · ${last.state}` : "No request in this session"}</dd></div><div className="p-ds-lg"><dt className="type-caption text-muted-foreground">CONTRACT FIXTURES</dt><dd className="type-label mt-ds-md">{tests ? `${tests.filter(test => test.passed).length} / ${tests.length} passed locally` : "Not run"}</dd></div></dl>
    {notice && <p role="status" className="type-body border-b border-border bg-secondary p-ds-lg">{notice}</p>}
    <details className="owner-ux-audit border-b border-border">
      <summary className="type-label min-h-12 cursor-pointer p-ds-lg lg:px-ds-xl">Dashboard layout & workflow review · source inspection</summary>
      <div className="space-y-ds-lg p-ds-lg lg:p-ds-xl">
        <p className="type-label text-muted-foreground">{dashboardExperienceAudit.status}</p>
        <p className="type-body max-w-prose text-muted-foreground">{dashboardExperienceAudit.method}</p>
        <nav aria-label="Reviewed Studio destinations" className="flex flex-wrap gap-ds-sm">{dashboardExperienceAudit.routes.map((route, index) => <Link key={route.to} to={route.to} className={`type-caption inline-flex min-h-11 items-center border border-border px-ds-md underline-offset-4 hover:bg-secondary hover:underline ${route.className}`}>{route.label}</Link>)}</nav>
        <h3 className="type-label text-body">Source changes</h3>
        <ul className="list-disc space-y-ds-sm pl-ds-lg">{dashboardExperienceAudit.changes.map((change, index) => <li key={index} className="type-body max-w-prose text-muted-foreground">{change}</li>)}</ul>
        <h3 className="type-label text-body">Still needs browser verification</h3>
        <ol className="list-decimal space-y-ds-sm pl-ds-lg">{dashboardExperienceAudit.browserVerification.map((check, index) => <li key={index} className="type-body max-w-prose text-muted-foreground">{check}</li>)}</ol>
        <p className="type-body max-w-prose border-l-2 border-input pl-ds-md text-muted-foreground">{dashboardExperienceAudit.productionLimits}</p>
      </div>
    </details>
    <div className="owner-diagnostics-grid grid xl:grid-cols-2">
      <section className="border-b border-border p-ds-lg xl:border-b-0 xl:border-r lg:p-ds-xl" aria-labelledby="adapter-tests-title"><h3 id="adapter-tests-title" className="type-label flex items-center gap-ds-sm"><FlaskConical size={18} aria-hidden="true" />Contract safety checks</h3><p className="type-body mt-ds-md text-muted-foreground">Exercise the same response parser and URL guard used by the real adapter. These fixtures do not test remote model quality, CORS, or service uptime.</p><button type="button" onClick={runTests} className="ds-button ds-button-secondary mt-ds-lg">Run local contract tests</button>{tests && <><p role="status" className="type-caption mt-ds-lg text-muted-foreground">{`Evaluated ${new Date(testedAt).toLocaleTimeString()}`}</p><ul className="mt-ds-sm divide-y divide-border">{tests.map((test, index) => <li key={test.id} className={`flex items-start gap-ds-sm py-ds-sm ${test.className}`}>{test.passed ? <Check size={16} className="mt-ds-xs shrink-0 text-success-foreground" aria-hidden="true" /> : <CircleAlert size={16} className="mt-ds-xs shrink-0 text-destructive" aria-hidden="true" />}<span className="type-label">{test.label}</span><span className="type-caption ml-auto">{test.passed ? "Pass" : "Fail"}</span></li>)}</ul></>}</section>
      <section className="p-ds-lg lg:p-ds-xl" aria-labelledby="request-trace-title"><h3 id="request-trace-title" className="type-label flex items-center gap-ds-sm"><Network size={18} aria-hidden="true" />Session request trace</h3><p className="type-body mt-ds-md text-muted-foreground">Real requests are owner-triggered. HTTPS only, no redirects or credentials, 15-second timeout, bounded JSON, source-ID validation, and stale-context cancellation.</p><div className="mt-ds-lg flex flex-wrap gap-ds-sm"><button type="button" onClick={() => ops.setModelRequestOpen(true)} className="ds-button ds-button-primary gap-ds-sm">Review & send snapshot<ArrowUpRight size={15} aria-hidden="true" /></button>{ops.running && <button type="button" onClick={() => ops.cancelModel()} className="ds-button ds-button-secondary">Cancel request</button>}</div>
        {ops.requestLog.length ? <ol className="mt-ds-lg max-h-96 divide-y divide-border overflow-y-auto">{ops.requestLog.map((request, index) => <li key={request.id} className="request-trace py-ds-md"><p className="type-label flex flex-wrap justify-between gap-ds-sm"><span>{request.state === "validated" ? "Response schema validated" : request.state === "cancelled" ? "Request cancelled" : "Request failed"}</span><span className="tabular-nums">{`${request.duration} ms`}</span></p><p className="type-body mt-ds-sm text-muted-foreground">{request.detail}</p><time dateTime={request.at} className="type-caption mt-ds-sm block text-muted-foreground">{new Date(request.at).toLocaleString()}</time></li>)}</ol> : <p className="type-body mt-ds-lg border border-border bg-muted p-ds-md text-muted-foreground">No requests have been made in this session. Saving a URL is not a successful connection test.</p>}
        {ops.modelError && <p role="alert" className="type-body mt-ds-lg text-destructive">{ops.modelError}</p>}
      </section>
    </div>
  </section>;
}
