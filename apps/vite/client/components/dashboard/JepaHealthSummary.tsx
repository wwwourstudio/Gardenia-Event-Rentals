import { Link } from "react-router-dom";
import { ArrowUpRight, ChevronDown, CircleAlert, CircleCheck, Clock3 } from "lucide-react";
import { useBrowserJepa } from "../../lib/browser-jepa";
import { JEPA_CONFIG } from "../../lib/browser-jepa-model";
import { useOperations } from "../../lib/operations-context";
import { endpointError } from "../../lib/operations-endpoint";

export function JepaHealthSummary() {
  const model = useBrowserJepa();
  const operations = useOperations();
  const storageIssue = !!(model.storageWarning || model.reviewWarning || model.moderationWarning || model.automaticWarning);
  const connectionIssue = !!(operations.modelError || operations.requestValidationError || (operations.endpoint && endpointError(operations.endpoint)));
  const needsDescriptions = !model.loading && !model.galleryError && model.corpus.documents.length < JEPA_CONFIG.minRecords;
  const weakModel = !!model.checkpoint && !model.loading && !model.training && !model.galleryError && !model.stale && !model.usable;
  const pendingReports = model.recommendationFlags.filter(flag => {
    const decision = model.staffDecisions.find(item => item.key === `flag:${flag.id}`)?.decision;
    return !decision;
  }).length;
  const issues = [
    model.galleryError ? "Gallery data could not load." : "",
    storageIssue ? "Some browser records need storage recovery." : "",
    model.error ? "Local learning stopped; styling suggestions remain available." : "",
    model.runtimeError ? "The local JEPA connection needs a recheck." : "",
    typeof Worker === "undefined" ? "Local learning is unsupported in this browser." : "",
    needsDescriptions ? "More published gallery or Journal descriptions are needed." : "",
    weakModel ? "The saved model needs more varied descriptions." : "",
    pendingReports ? `${pendingReports} reported suggestion${pendingReports === 1 ? " needs" : "s need"} staff review.` : "",
    connectionIssue ? "The optional advice connection needs review." : "",
  ].filter(Boolean);
  const recentErrors = [...model.timeline].filter(event => event.kind === "error").sort((a, b) => b.at.localeCompare(a.at)).slice(0, 2);
  const action = model.galleryError
    ? { label: "Review gallery data", to: "/dashboard/gallery", detail: "Resolve the library error before changing published records." }
    : storageIssue ? { label: "Review recovery options", to: "/dashboard/intelligence#jepa-monitor-heading", detail: "Keep this tab open and allow site storage. Do not clear saved records." }
    : model.error ? { label: "Review local learning", to: "/inspiration#atelier-model-review", detail: "Your previous checkpoint is kept. Review the issue before retrying." }
    : model.runtimeError ? { label: "Check local connection", to: "/dashboard/intelligence#jepa-monitor-heading", detail: "Recheck the browser worker. Learned ordering stays off until saved-weight inference passes." }
    : needsDescriptions || weakModel ? { label: "Review photo descriptions", to: "/dashboard/gallery", detail: "Add factual, varied descriptions. Styling suggestions still work." }
    : pendingReports ? { label: "Review reported suggestions", to: "/dashboard/intelligence?view=review#jepa-staff-queue", detail: "Inspect flagged suggestions before considering wider use." }
    : connectionIssue ? { label: "Review optional connection", to: "/dashboard/connections#intelligence-endpoint", detail: "Local JEPA does not depend on this service." }
    : !model.automatic || model.paused ? { label: "Review Inspiration settings", to: "/inspiration#atelier-model-review", detail: "Resume automatic mode when you’re ready; your choices are kept." }
    : { label: "Open Inspiration", to: "/inspiration", detail: "No intervention needed. Preview suggestions while routine work stays automatic." };
  const status = model.loading ? "Checking gallery" : issues.length ? "Needs attention" : model.paused || !model.automatic ? "Paused by choice" : model.training ? "Preparing suggestions" : model.runtimeChecking ? "Checking local connection" : model.active ? "Local suggestions active" : "Styling suggestions active";
  const StatusIcon = issues.length ? CircleAlert : model.loading || model.training || model.runtimeChecking || model.paused || !model.automatic ? Clock3 : CircleCheck;
  return <details className="owner-prototype-health group/health border border-border bg-card">
    <summary className="flex min-h-12 cursor-pointer list-none flex-wrap items-center gap-ds-md p-ds-lg marker:content-none">
      <StatusIcon size={18} className="shrink-0" aria-hidden="true" />
      <span className="type-label">JEPA · Prototype guidance</span>
      <span role="status" className="type-caption text-muted-foreground">{status}</span>
      <span className="type-caption ml-auto hidden text-muted-foreground sm:inline">Browser-local health details</span>
      <ChevronDown size={18} className="ml-auto shrink-0 group-open/health:rotate-180 sm:ml-0" aria-hidden="true" />
    </summary>
    <section aria-labelledby="dashboard-jepa-health" className="border-t border-border">
    <h2 id="dashboard-jepa-health" className="type-caption px-ds-lg pt-ds-lg text-muted-foreground">This browser only · Not a site-wide monitor</h2>
    <div className="owner-health-grid grid gap-ds-lg p-ds-lg lg:grid-cols-[0.85fr_1.15fr_1fr] lg:gap-ds-xl">
      <div><p className="type-caption text-muted-foreground">OVERALL STATUS</p><p role="status" className="type-label mt-ds-sm flex items-center gap-ds-sm"><StatusIcon size={18} className="shrink-0" aria-hidden="true" />{status}</p><p className="type-caption mt-ds-sm text-muted-foreground">{!operations.endpoint ? "Optional external advice: Not connected" : "External advice is separate; model identity is unverified."}</p></div>
      <div><h3 className="type-caption text-muted-foreground">RECENT ISSUES</h3>
        {issues.length ? <ul className="mt-ds-sm list-disc space-y-ds-xs pl-ds-lg">{issues.slice(0, 2).map((issue, index) => <li key={issue} className="type-body">{issue}</li>)}</ul> : <p className="type-body mt-ds-sm">No current issues detected in this browser.</p>}
        {issues.length > 2 && <p className="type-caption mt-ds-xs text-muted-foreground">{`${issues.length - 2} more in the health monitor`}</p>}
        {recentErrors.length > 0 && <details className="mt-ds-sm"><summary className="type-caption min-h-11 cursor-pointer content-center underline underline-offset-4">Recent error history</summary><ul className="space-y-ds-sm">{recentErrors.map((event, index) => <li key={event.id}><p className="type-caption">{event.title}</p><time dateTime={event.at} className="type-caption text-muted-foreground">{new Date(event.at).toLocaleString()}</time></li>)}</ul><p className="type-caption mt-ds-sm text-muted-foreground">Historical entries may already be resolved.</p></details>}
      </div>
      <div><h3 className="type-caption text-muted-foreground">RECOMMENDED NEXT ACTION</h3><p className="type-body mt-ds-sm text-muted-foreground">{model.loading ? "Wait for the gallery check before making changes." : action.detail}</p><Link to={model.loading ? "/dashboard/intelligence#jepa-monitor-heading" : action.to} className="type-label mt-ds-sm inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4">{model.loading ? "View health monitor" : action.label}<ArrowUpRight size={15} aria-hidden="true" /></Link></div>
    </div>
    </section>
  </details>;
}
