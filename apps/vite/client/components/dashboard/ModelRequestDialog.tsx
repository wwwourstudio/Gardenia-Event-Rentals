import { useEffect, useRef, useState } from "react";
import { lockPageScroll } from "../../lib/page-scroll-lock";
import { Link } from "react-router-dom";
import { ArrowUpRight, Network, ShieldCheck, X } from "lucide-react";
import { useOperations } from "../../lib/operations-context";

export function ModelRequestDialog() {
  const ops = useOperations();
  const dialog = useRef<HTMLDialogElement>(null);
  const [consent, setConsent] = useState(false);
  const fingerprint = ops.requestBody;
  useEffect(() => { setConsent(false); }, [fingerprint, ops.endpoint, ops.contextVersion]);
  useEffect(() => {
    if (!ops.modelRequestOpen) return;
    const previous = document.activeElement as HTMLElement | null;
    setConsent(false); dialog.current?.showModal(); const releaseScroll = lockPageScroll();
    return () => { dialog.current?.close(); releaseScroll(); if (previous?.isConnected) previous.focus({ preventScroll: true }); };
  }, [ops.modelRequestOpen]);
  return <dialog ref={dialog} onCancel={() => ops.setModelRequestOpen(false)} aria-labelledby="model-request-title" className="workspace-dialog m-auto w-full max-w-2xl overflow-y-auto border border-border bg-background p-0 text-foreground">
    <header className="flex items-start justify-between gap-ds-lg border-b border-border p-ds-lg md:p-ds-xl"><div><p className="type-caption flex items-center gap-ds-sm text-muted-foreground"><Network size={16} aria-hidden="true" />EXTERNAL ADVISORY REQUEST</p><h2 id="model-request-title" className="workspace-section-title mt-ds-md">A perspective, not permission.</h2></div><button type="button" onClick={() => ops.setModelRequestOpen(false)} aria-label="Close model request" className="flex size-11 shrink-0 items-center justify-center border border-border"><X size={18} aria-hidden="true" /></button></header>
    <div className="space-y-ds-lg p-ds-lg md:p-ds-xl">
      <p className="type-body text-muted-foreground">The deployed service receives the shared snapshot below. Returned advice is validated against current signal IDs and shown for your review; it cannot book, publish, send, or update records.</p>
      {ops.endpoint ? <p className="type-label break-all border border-border bg-secondary p-ds-md">{ops.endpoint}</p> : <p role="status" className="type-body border border-border bg-warning p-ds-lg text-warning-foreground">No deployed model endpoint is configured. Local rules remain available across the workspace.</p>}
      <details className="border border-border"><summary className="type-label cursor-pointer p-ds-md">Review the exact outgoing request</summary><pre tabIndex={0} className="type-caption max-h-64 overflow-auto border-t border-border bg-muted p-ds-md"><code>{fingerprint || "No valid request is ready."}</code></pre></details>
      {ops.requestValidationError && <p role="alert" className="type-body text-destructive">{ops.requestValidationError}</p>}
      <p className="type-body flex items-start gap-ds-sm text-muted-foreground"><ShieldCheck size={19} className="mt-ds-xs shrink-0" aria-hidden="true" />Includes aggregate counts, product IDs/names/categories, and signal summaries. Excludes customer identities, venue addresses, messages, payment values, and exact event dates.</p>
      <label className="type-body flex items-start gap-ds-md"><input type="checkbox" checked={consent} disabled={!ops.endpoint || ops.running || !!ops.requestValidationError} onChange={event => setConsent(event.target.checked)} className="mt-ds-sm size-4 shrink-0" /><span>I authorize this snapshot to be sent to the configured endpoint for advisory processing.</span></label>
      {ops.modelError && <p role="alert" className="type-body text-destructive">{ops.modelError}</p>}
      {ops.remote && <p role="status" className="type-body border border-border bg-success p-ds-md text-success-foreground">{`${ops.remote.result.suggestions.length} suggestions received in ${ops.remote.duration} ms. Open linked checks to review them. Model identity and training are not verified.`}</p>}
      {ops.remoteStale && <p role="status" className="type-body text-warning-foreground">Source records changed. Previous advice is hidden until you review and send the updated snapshot.</p>}
    </div>
    <footer className="flex flex-wrap justify-between gap-ds-md border-t border-border p-ds-lg md:px-ds-xl"><Link to="/dashboard/connections#intelligence-endpoint" onClick={() => ops.setModelRequestOpen(false)} className="ds-button ds-button-secondary gap-ds-sm">Connection settings<ArrowUpRight size={15} aria-hidden="true" /></Link>{ops.running ? <button type="button" onClick={() => ops.cancelModel()} className="ds-button ds-button-secondary">Cancel request</button> : <button type="button" disabled={!consent || !ops.endpoint || ops.accessBlocked || !!ops.requestValidationError} onClick={() => { setConsent(false); void ops.runModel(); }} className="ds-button ds-button-primary">Request perspective</button>}</footer>
  </dialog>;
}
