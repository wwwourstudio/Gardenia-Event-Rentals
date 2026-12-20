import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Check, CircleAlert, Download, FlaskConical } from "lucide-react";
import { useBrowserJepa } from "../../lib/browser-jepa";
import { useOperations } from "../../lib/operations-context";
import { JEPA_CONFIG } from "../../lib/browser-jepa-model";
import { auditJepaRuntime, type JepaAuditReport } from "../../lib/jepa-runtime-audit";
import { JepaInferenceProbe } from "../inspiration/JepaInferenceProbe";

export function JepaRuntimeWorkflow() {
  const model = useBrowserJepa();
  const operations = useOperations();
  const [step, setStep] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [report, setReport] = useState<{ version: string; value: JepaAuditReport } | null>(null);
  const [running, setRunning] = useState(false);
  const request = useRef<AbortController | null>(null);
  const runId = useRef(0);
  const version = `${model.corpus.key}:${model.checkpoint?.trainedAt || ""}`;
  useEffect(() => () => { request.current?.abort(); request.current = null; }, []);
  const run = async () => {
    if (request.current || model.training) return;
    const controller = new AbortController(); request.current = controller;
    const id = ++runId.current;
    setRunning(true); setError(""); setNotice("");
    try {
      const value = await auditJepaRuntime({ signal: controller.signal, checkpoint: model.checkpoint, onStep: next => { if (!controller.signal.aborted && runId.current === id) setStep(next); } });
      if (!controller.signal.aborted && runId.current === id) {
        setReport({ version, value });
        const failures = value.checks.filter(check => !check.passed).length;
        setNotice(!value.completed ? "The audit stopped at a failed runtime step. Your model and preferences are unchanged; inspect the failure and retry." : failures ? `Audit finished with ${failures} failed check${failures === 1 ? "" : "s"}. Review the failures below; completion is not a passing result.` : "All executed browser checks passed in this run. Remote JEPA and recommendation quality were not tested or verified.");
      }
    } catch (failure) {
      if (!controller.signal.aborted) setError(failure instanceof Error ? failure.message : "Could not complete the runtime audit.");
    } finally { if (request.current === controller) { request.current = null; setRunning(false); setStep(""); } }
  };
  const cancel = () => { request.current?.abort(); request.current = null; setRunning(false); setStep(""); setNotice("Audit cancelled and test worker closed. Your checkpoint and preferences are unchanged."); };
  const exportReport = () => {
    if (!report) return;
    try {
      const url = URL.createObjectURL(new Blob([JSON.stringify(report.value, null, 2)], { type: "application/json" }));
      const link = document.createElement("a"); link.href = url; link.download = "gardenia-jepa-workflow-audit.json";
      document.body.appendChild(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
      setNotice("Audit report download requested. It contains test results, not photos, customer data or model weights.");
    } catch { setError("The report download could not be started. Results remain visible; try again."); }
  };
  return <section id="jepa-runtime-workflow" aria-labelledby="jepa-runtime-title" className="min-w-0 space-y-ds-lg scroll-mt-ds-xl">
    <div className="border border-border bg-card">
      <header className="flex flex-wrap items-start justify-between gap-ds-lg border-b border-border p-ds-lg lg:p-ds-xl"><div><p className="type-caption flex items-center gap-ds-sm text-muted-foreground"><FlaskConical size={17} aria-hidden="true" />JEPA / EXECUTABLE WORKFLOW AUDIT</p><h2 id="jepa-runtime-title" className="workspace-section-title mt-ds-sm">A real runtime. An honest boundary.</h2><p className="type-body mt-ds-md max-w-3xl text-muted-foreground">Published descriptions → local training → reviewed weights → learned metadata similarity → explanations. Browser JEPA is wired directly; it does not depend on the optional advisory-text endpoint.</p></div><Link to="/inspiration#atelier-browser-model" className="ds-button ds-button-secondary gap-ds-sm">Train & review model<ArrowUpRight size={16} aria-hidden="true" /></Link></header>
      <dl className="divide-y divide-border px-ds-lg lg:px-ds-xl">
        <div className="grid gap-ds-sm py-ds-lg lg:grid-cols-3 lg:gap-ds-xl"><dt className="type-label">1. Published metadata</dt><dd className="type-body">{model.loading ? "Loading…" : model.galleryError ? "Source error · resolve first" : `${model.corpus.documents.length} eligible training records`}</dd><dd className="type-caption text-muted-foreground">{`At least ${JEPA_CONFIG.minRecords} distinct records required. Stable sample capped at ${JEPA_CONFIG.maxRecords}; private uploads and customer records excluded.`}</dd></div>
        <div className="grid gap-ds-sm py-ds-lg lg:grid-cols-3 lg:gap-ds-xl"><dt className="type-label">2. Training & checkpoint</dt><dd className="type-body">{model.training ? model.paused ? "Run paused on this device" : "Training on this device" : !model.checkpoint ? "Not trained yet" : model.stale ? "Gallery changed · retrain" : model.usable ? "Current checkpoint available" : "Checkpoint unavailable for use"}</dd><dd className="type-caption text-muted-foreground">Trainable context encoder, latent predictor and EMA target. Pause, resume and discard affect only the unfinished run; a completed replacement requires review.</dd></div>
        <div className="grid gap-ds-sm py-ds-lg lg:grid-cols-3 lg:gap-ds-xl"><dt className="type-label">3. Recommendation wiring</dt><dd className="type-body">{model.active ? "Learned similarity enabled" : "Text matching active · learned ordering off"}</dd><dd className="type-caption text-muted-foreground">Journal featured reading and related stories, Inspiration galleries, photo curation, rental styling and Compass companions share the checked local weights. Topic matches remain the primary Journal signal. Catalog eligibility, explicit exclusions, prices and stock checks always take precedence. Staff quote reviews remain rule-based.</dd></div>
        <div className="grid gap-ds-sm py-ds-lg lg:grid-cols-3 lg:gap-ds-xl"><dt className="type-label">4. Browser connection</dt><dd className="type-body">{model.runtimeChecking ? "Checking worker transport…" : model.runtimeError ? "Needs attention · learned ordering off" : model.runtimeCheck?.checkedCheckpoint ? "Current weights executed and scorer matched" : model.runtimeCheck ? "Worker responded · no usable weights yet" : "Not checked"}</dd><dd><button type="button" onClick={model.recheckRuntime} disabled={model.runtimeChecking} className="ds-button ds-button-secondary disabled:opacity-50">Recheck local connection</button></dd></div>
        <div className="grid gap-ds-sm py-ds-lg lg:grid-cols-3 lg:gap-ds-xl"><dt className="type-label">5. Hosted JEPA service</dt><dd className="type-body">Not connected</dd><dd className="type-caption text-muted-foreground">No deployed JEPA inference or training URL has been provided. A real hosted model and browser-safe service contract are required; a valid advisory JSON response is not proof of JEPA.</dd></div>
      </dl>
      <div className="border-t border-border bg-secondary p-ds-lg lg:p-ds-xl"><h3 className="type-label">Test the complete browser path</h3><p className="type-body mt-ds-sm max-w-3xl text-muted-foreground">The audit launches the actual worker, rejects bad input, trains an isolated synthetic test model, checks pause/resume, validates weights and compares inference with the public scorer. It never installs test weights or contacts a server.</p><div className="mt-ds-lg flex flex-wrap gap-ds-sm"><button type="button" onClick={() => void run()} disabled={running || model.training} className="ds-button ds-button-primary gap-ds-sm disabled:opacity-50"><FlaskConical size={16} aria-hidden="true" />{running ? "Auditing browser JEPA…" : "Run browser workflow audit"}</button>{running && <button type="button" onClick={cancel} className="ds-button ds-button-secondary">Cancel audit</button>}{report && <button type="button" onClick={exportReport} className="ds-button ds-button-secondary gap-ds-sm"><Download size={16} aria-hidden="true" />Export results</button>}</div>{model.training && <p className="type-body mt-ds-md text-muted-foreground">Finish or discard the active training run before starting a test run.</p>}{running && <p role="status" className="type-body mt-ds-md">{step}</p>}{notice && <p role="status" className="type-body mt-ds-md">{notice}</p>}{error && <p role="alert" className="type-body mt-ds-md text-destructive">{error}</p>}</div>
      {report && <div className="border-t border-border p-ds-lg lg:p-ds-xl"><h3 className="type-label">{`${report.value.checks.filter(check => check.passed).length} of ${report.value.checks.length} executed checks passed`}</h3><p className="type-caption mt-ds-sm text-muted-foreground"><time dateTime={report.value.at}>{new Date(report.value.at).toLocaleString()}</time><span>{` · ${report.value.durationMs} ms · ${report.value.completed ? "completed" : "stopped early"}`}</span></p>{report.version !== version && <p role="status" className="type-body mt-ds-md text-warning-foreground">The gallery or checkpoint changed since this audit. Rerun it for the current model.</p>}<ul className="mt-ds-lg divide-y divide-border">{report.value.checks.map((check, index) => <li key={check.id} data-check-id={check.id} className="flex items-start gap-ds-md py-ds-md">{check.passed ? <Check size={18} aria-hidden="true" className="mt-ds-xs shrink-0 text-success-foreground" /> : <CircleAlert size={18} aria-hidden="true" className="mt-ds-xs shrink-0 text-destructive" />}<div className="min-w-0 flex-1"><h4 className="type-label">{check.label}</h4><p className="type-body mt-ds-xs break-words text-muted-foreground">{check.detail}</p></div><span className="type-caption shrink-0">{check.passed ? "Pass" : "Fail"}</span></li>)}</ul><p className="type-caption mt-ds-md text-muted-foreground">{report.value.scope}</p></div>}
      <div className="border-t border-border p-ds-lg lg:p-ds-xl"><h3 className="type-label">External advisory text is a separate connection</h3><p className="type-body mt-ds-sm max-w-3xl text-muted-foreground">{operations.endpoint ? "An advisory URL is configured. Only a reviewed request can test that route; neither configuration nor its declared model name verifies JEPA architecture or training." : "No advisory URL is configured. Browser training, local inference and recommendation explanations do not need one. Do not enter a placeholder URL to enable them."}</p><Link to="/dashboard/connections#intelligence-endpoint" className="type-label mt-ds-md inline-flex min-h-12 items-center gap-ds-sm underline underline-offset-4">Inspect optional advisory adapter<ArrowUpRight size={15} aria-hidden="true" /></Link></div>
    </div>
    <JepaInferenceProbe />
  </section>;
}
