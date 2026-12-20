import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Check, CircleAlert, RefreshCw } from "lucide-react";
import { useBrowserJepa } from "../../lib/browser-jepa";
import { JEPA_CONFIG, JEPA_STORAGE_KEY } from "../../lib/browser-jepa-model";
import { JEPA_REVIEW_KEY } from "../../lib/jepa-review";
import { JEPA_MODERATION_KEY } from "../../lib/jepa-moderation";
import { useOperations } from "../../lib/operations-context";
import { endpointError } from "../../lib/operations-endpoint";
import { JepaRuntimeWorkflow } from "./JepaRuntimeWorkflow";
import "../inspiration/jepa-layouts.css";

type StorageCheck = { state: "unchecked" | "available" | "blocked"; at: string; modelBytes: number; reviewBytes: number; moderationBytes: number; usage?: number; quota?: number; persistent?: boolean; detail: string };
const formatBytes = (bytes: number) => bytes < 1024 ? `${bytes} B` : bytes < 1024 * 1024 ? `${(bytes / 1024).toFixed(1)} KiB` : `${(bytes / 1024 / 1024).toFixed(1)} MiB`;

export function JepaDiagnostics({ showTechnicalDetails = true }: { showTechnicalDetails?: boolean }) {
  const model = useBrowserJepa();
  const operations = useOperations();
  const [technicalOpen, setTechnicalOpen] = useState(false);
  const [storage, setStorage] = useState<StorageCheck>({ state: "unchecked", at: "", modelBytes: 0, reviewBytes: 0, moderationBytes: 0, detail: "" });
  const [checking, setChecking] = useState(false);
  const active = useRef(true);
  const checkingRef = useRef(false);
  const checkStorage = useCallback(async () => {
    if (checkingRef.current) return;
    checkingRef.current = true; setChecking(true);
    const key = `gardenia-jepa-probe-${crypto.randomUUID()}`;
    const result: StorageCheck = { state: "blocked", at: new Date().toISOString(), modelBytes: 0, reviewBytes: 0, moderationBytes: 0, detail: "" };
    try {
      localStorage.setItem(key, key);
      if (localStorage.getItem(key) !== key) throw new Error("Storage read-back failed.");
      localStorage.removeItem(key);
      result.modelBytes = new Blob([localStorage.getItem(JEPA_STORAGE_KEY) || ""]).size;
      result.reviewBytes = new Blob([localStorage.getItem(JEPA_REVIEW_KEY) || ""]).size;
      result.moderationBytes = new Blob([localStorage.getItem(JEPA_MODERATION_KEY) || ""]).size;
      result.state = "available";
      result.detail = "Test write, read and removal succeeded. Future writes and cloud backup are not guaranteed.";
    } catch { result.detail = "Allow site storage or free space without deleting application records. Keep this tab open, then recheck."; }
    finally { try { localStorage.removeItem(key); } catch { /* Never clear application data. */ } }
    try {
      const estimate = await navigator.storage?.estimate?.();
      result.usage = estimate?.usage; result.quota = estimate?.quota;
      result.persistent = await navigator.storage?.persisted?.();
    } catch { /* Storage estimates are optional. */ }
    if (active.current) { setStorage(result); setChecking(false); }
    checkingRef.current = false;
  }, []);
  useEffect(() => { active.current = true; void checkStorage(); return () => { active.current = false; }; }, [checkStorage]);

  const notEnoughData = !model.loading && !model.galleryError && model.corpus.documents.length < JEPA_CONFIG.minRecords;
  const endpointIssue = operations.endpoint ? endpointError(operations.endpoint) : "";
  const endpointStatus = !operations.endpoint ? "Not connected · optional" : endpointIssue ? "Configuration needs attention" : operations.running ? "Request in progress" : operations.modelError ? "Last request failed" : operations.remote ? "Response received · model identity unverified" : operations.remoteStale ? "Previous response is out of date" : "Configured · not tested";
  const issues = [
    { id: "runtime", title: "Recheck the local JEPA connection", message: model.runtimeError, next: "The browser worker or saved-weight check did not complete. Recheck health in an active tab; styling suggestions remain available and your model is kept.", to: "/dashboard/connections#jepa-runtime-workflow", action: "Open workflow tests" },
    { id: "training", title: "Local learning stopped", message: model.error, next: "Keep exploring with styling rules, or retry local learning. Your previous model is unchanged.", to: "/inspiration#atelier-model-review", action: "Review local learning" },
    { id: "storage", title: "Protect this browser’s records", message: [storage.state === "blocked" ? storage.detail : "", model.storageWarning, model.automaticWarning, model.reviewWarning, model.moderationWarning].filter(Boolean).join(" "), next: "Keep this tab open. Allow site storage before retrying; do not clear saved records.", to: model.reviewNeedsRecovery ? "/inspiration#jepa-preferences" : "/inspiration#atelier-model-review", action: model.reviewNeedsRecovery ? "Review preference recovery" : "Open recovery controls" },
    { id: "gallery", title: "Gallery data could not load", message: model.galleryError, next: "Review the library error before editing. Preserve existing photos and records.", to: "/dashboard/gallery", action: "Open gallery library" },
    { id: "descriptions", title: "Add public descriptions to get started", message: notEnoughData ? `${model.corpus.documents.length} of ${JEPA_CONFIG.minRecords} distinct descriptions ready.` : "", next: "Add factual, varied descriptions to published photos or Journal articles. Text-matched suggestions still work while the library grows.", to: "/dashboard/journal", action: "Review Journal metadata" },
    { id: "model-readiness", title: "Use more varied gallery descriptions", message: !model.loading && !model.galleryError && !model.training && model.checkpoint && !model.stale && !model.usable ? "The saved model did not pass its diversity check. Learned ordering is off." : "", next: "Keep using styling suggestions. Add more varied descriptions before trying local learning again.", to: "/dashboard/gallery", action: "Review gallery descriptions" },
    { id: "outdated", title: "Public metadata has changed", message: model.stale && !model.training && !model.automatic ? "The saved local model no longer matches the published gallery and Journal metadata." : "", next: "Resume automatic mode or prepare an updated model. Text-matched suggestions remain available.", to: "/inspiration#atelier-model-review", action: "Open Inspiration settings" },
    { id: "worker", title: "This browser cannot run local learning", message: typeof Worker === "undefined" ? "Browser worker support is unavailable." : "", next: "Use a current browser or continue with styling suggestions. No records need to be removed.", to: "/inspiration", action: "Continue exploring" },
    { id: "endpoint", title: "Optional advice connection needs attention", message: operations.modelError || endpointIssue || operations.requestValidationError, next: "Review the connection settings and request. Local JEPA does not depend on this service; keep service access rules enabled.", to: "/dashboard/connections#intelligence-endpoint", action: "Review connection" },
    { id: "workspace", title: "Workspace changes could not be saved", message: operations.storageError, next: "Keep your work open, allow site storage, then retry the affected action.", to: "/dashboard/connections", action: "Open workspace connections" },
  ].filter(issue => !!issue.message);
  const pendingReports = model.recommendationFlags.filter(flag => {
    const decision = model.staffDecisions.find(item => item.key === `flag:${flag.id}`)?.decision;
    return !decision;
  }).length;
  const learningStatus = model.loading ? "Checking gallery…" : model.galleryError || model.error || model.runtimeError ? "Styling rules available" : model.training ? model.paused ? "Learning paused" : "Preparing suggestions…" : model.runtimeChecking ? "Checking local connection…" : !model.automatic ? "Automatic mode paused" : model.active ? "Local suggestions active" : notEnoughData ? "Waiting for descriptions" : model.stale ? "Gallery update pending" : "Styling rules active";

  return <section aria-labelledby="jepa-monitor-heading" className="jepa-diagnostics min-w-0 space-y-ds-lg">
    <header className="flex flex-wrap items-start justify-between gap-ds-lg">
      <div><h2 id="jepa-monitor-heading" className="workspace-section-title">JEPA at a glance</h2><p className="type-body mt-ds-sm max-w-2xl text-muted-foreground">Local inspiration guidance. Check issues here; let automatic mode handle the routine work.</p></div>
      <button type="button" onClick={() => { void checkStorage(); model.recheckRuntime(); }} disabled={checking || model.runtimeChecking} className="ds-button ds-button-secondary gap-ds-sm disabled:opacity-50"><RefreshCw size={16} aria-hidden="true" />{checking || model.runtimeChecking ? "Checking health…" : "Recheck health"}</button>
    </header>
    <dl className="grid gap-ds-lg border-y border-border py-ds-lg md:grid-cols-3">
      <div><dt className="type-caption text-muted-foreground">Suggestions</dt><dd role="status" className="type-label mt-ds-sm">{learningStatus}</dd></div>
      <div><dt className="type-caption text-muted-foreground">Browser storage</dt><dd role="status" className="type-label mt-ds-sm">{checking ? "Checking…" : storage.state === "available" ? "Read / write available" : storage.state === "blocked" ? "Needs attention" : "Not checked"}</dd></div>
      <div><dt className="type-caption text-muted-foreground">Reported suggestions</dt><dd className="type-label mt-ds-sm"><Link to="/dashboard/intelligence?view=review" className="inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4">{`${pendingReports} awaiting review`}<ArrowUpRight size={15} aria-hidden="true" /></Link></dd></div>
    </dl>
    <p role="status" className="type-caption text-muted-foreground">{model.runtimeChecking ? "Checking the actual browser worker; styling suggestions stay available." : model.runtimeError ? "Learned ordering is off until the local connection passes its check." : model.runtimeCheck ? `${model.runtimeCheck.checkedCheckpoint ? "Saved-weight inference and scorer agreement checked" : "Browser worker responded; no usable checkpoint to test"} · ${new Date(model.runtimeCheck.at).toLocaleString()} · ${model.runtimeCheck.durationMs} ms. Not a quality certification.` : "Local connection has not been checked yet."}</p>
    <section aria-labelledby="jepa-attention-heading" className="border border-border bg-card p-ds-lg">
      <h3 id="jepa-attention-heading" className="type-label flex items-center gap-ds-sm">{issues.length ? <CircleAlert size={18} aria-hidden="true" /> : <Check size={18} aria-hidden="true" />}{issues.length ? `${issues.length} ${issues.length === 1 ? "item needs" : "items need"} attention` : model.loading || checking || storage.state === "unchecked" ? "Checking local status…" : "No current issues reported"}</h3>
      {issues.length ? <ul className="mt-ds-md divide-y divide-border">{issues.map((issue, index) => <li key={issue.id} data-error-source={issue.id} className="grid items-start gap-ds-md py-ds-lg last:pb-0 lg:grid-cols-[minmax(0,1fr)_auto]">
        <div className="min-w-0"><h4 className="type-label">{issue.title}</h4><p className="type-body mt-ds-sm max-w-2xl text-muted-foreground">{issue.next}</p><details className="mt-ds-sm"><summary className="type-caption min-h-11 cursor-pointer py-ds-sm underline underline-offset-4">Issue details</summary><p className="type-body break-words text-muted-foreground">{issue.message}</p></details></div>
        <Link to={issue.to} className="ds-button ds-button-secondary gap-ds-sm whitespace-normal">{issue.action}<ArrowUpRight size={15} className="shrink-0" aria-hidden="true" /></Link>
      </li>)}</ul> : <p role="status" className="type-body mt-ds-sm max-w-2xl text-muted-foreground">{model.loading || checking || storage.state === "unchecked" ? "You can keep working while the gallery and storage checks finish." : "No repair is needed based on current local checks. Reported suggestions can still be reviewed separately."}</p>}
      {!model.automatic && <p className="type-body mt-ds-md text-muted-foreground">Automatic mode is paused by choice. Resume it in <Link to="/inspiration#atelier-model-review" className="underline underline-offset-4">Inspiration settings</Link> when you’re ready.</p>}
    </section>
    <p className="type-caption text-muted-foreground">Prototype guidance · This browser only. Hosted JEPA, shared review and sitewide personalization: Not connected.</p>
    {showTechnicalDetails && <details open={technicalOpen} onToggle={event => setTechnicalOpen(event.currentTarget.open)} className="border border-border bg-card">
      <summary className="type-label min-h-12 cursor-pointer p-ds-lg">Technical details & tests · optional</summary>
      {technicalOpen && <div className="space-y-ds-xl border-t border-border p-ds-md sm:p-ds-lg">
        <div className="jepa-diagnostics-pair items-start gap-ds-xl">
          <section aria-labelledby="jepa-storage-heading" className="min-w-0"><h3 id="jepa-storage-heading" className="type-label">Storage details</h3><p className="type-body mt-ds-sm text-muted-foreground">{storage.detail || "No storage result yet."}</p>
            <dl className="mt-ds-md space-y-ds-md"><div><dt className="type-caption text-muted-foreground">Model / preferences & timeline / staff review</dt><dd className="type-body mt-ds-xs tabular-nums">{storage.state === "available" ? `${formatBytes(storage.modelBytes)} / ${formatBytes(storage.reviewBytes)} / ${formatBytes(storage.moderationBytes)}` : "Unavailable"}</dd></div><div><dt className="type-caption text-muted-foreground">Origin usage / quota</dt><dd className="type-body mt-ds-xs tabular-nums">{storage.usage !== undefined && storage.quota !== undefined ? `${formatBytes(storage.usage)} / ${formatBytes(storage.quota)}` : "Not reported by browser"}</dd></div><div><dt className="type-caption text-muted-foreground">Persistence</dt><dd className="type-body mt-ds-xs">{storage.persistent === undefined ? "Not reported" : storage.persistent ? "Granted by browser" : "Not granted · browser may remove local data"}</dd></div></dl>
            {storage.at && <p className="type-caption mt-ds-md text-muted-foreground"><span>Last storage check: </span><time dateTime={storage.at}>{new Date(storage.at).toLocaleString()}</time></p>}<p className="type-caption mt-ds-sm text-muted-foreground">Sizes are snapshots, not allocated space. Origin quota may not reflect localStorage limits. Checks never clear application data.</p>
          </section>
          <section aria-labelledby="jepa-coverage-heading" className="min-w-0"><h3 id="jepa-coverage-heading" className="type-label">Gallery & Journal metadata</h3><p className="type-body mt-ds-sm text-muted-foreground">Distinct public descriptions only. Private photos, drafts, uploads and customer records are excluded.</p>
            <p className="type-body mt-ds-md text-muted-foreground">{`${model.corpus.galleryPublished} published photos · ${model.corpus.journalPublished} published articles. The bounded sample reserves room for both sources.`}</p>
            <label htmlFor="jepa-gallery-coverage" className="type-caption mt-ds-md block">{model.loading ? "Loading…" : `${model.corpus.total} of ${model.corpus.published} published descriptions eligible`}</label><progress id="jepa-gallery-coverage" value={model.loading ? undefined : model.corpus.total} max={Math.max(1, model.corpus.published)} className="mt-ds-sm block h-2 w-full accent-primary" />
            <p className="type-body mt-ds-md text-muted-foreground">{`${model.corpus.excluded} sparse or duplicate · ${model.corpus.documents.length} sampled · ${model.approvedPreferences.length} approved preferences with current evidence.`}</p><p className="type-caption mt-ds-sm text-muted-foreground">{`Training minimum ${JEPA_CONFIG.minRecords}; sample cap ${JEPA_CONFIG.maxRecords}. Coverage is not recommendation quality.`}</p>
            <Link to="/dashboard/gallery" className="type-label mt-ds-sm inline-flex min-h-12 items-center gap-ds-sm underline underline-offset-4">Edit gallery descriptions<ArrowUpRight size={15} aria-hidden="true" /></Link>
            <Link to="/dashboard/journal" className="type-label mt-ds-sm inline-flex min-h-12 items-center gap-ds-sm underline underline-offset-4">Edit Journal metadata<ArrowUpRight size={15} aria-hidden="true" /></Link>
          </section>
        </div>
        <section aria-labelledby="jepa-connections-heading" className="border-t border-border pt-ds-lg"><h3 id="jepa-connections-heading" className="type-label">Optional advisory connection</h3><p className="type-body mt-ds-sm">{endpointStatus}</p><p className="type-body mt-ds-sm max-w-2xl text-muted-foreground">Separate from browser JEPA. A valid advice response does not verify model identity, training or recommendation quality. Remote training and model sync are not connected.</p>{operations.connectionCheck?.issue && <p className="type-body mt-ds-md text-warning-foreground">{operations.connectionCheck.issue.nextStep}</p>}<button type="button" disabled={!operations.endpoint || !!endpointIssue || operations.running || operations.accessBlocked} onClick={() => operations.setModelRequestOpen(true)} className="ds-button ds-button-secondary mt-ds-md disabled:opacity-50">Review advisory request</button><Link to="/dashboard/connections#intelligence-endpoint" className="type-label ml-ds-md inline-flex min-h-12 items-center underline underline-offset-4">Connection settings</Link>
          {operations.requestLog.length > 0 && <details className="mt-ds-md"><summary className="type-label min-h-12 cursor-pointer py-ds-sm">Recent requests in this tab</summary><ul className="divide-y divide-border">{operations.requestLog.slice(0, 5).map((request, index) => <li key={request.id} data-request-state={request.state} className="py-ds-md"><p className="type-label capitalize">{request.state}</p><time dateTime={request.at} className="type-caption text-muted-foreground">{new Date(request.at).toLocaleString()}</time><p className="type-body mt-ds-sm break-words text-muted-foreground">{request.detail}</p></li>)}</ul></details>}
        </section>
        <JepaRuntimeWorkflow />
      </div>}
    </details>}
  </section>;
}
