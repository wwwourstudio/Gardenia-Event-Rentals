import { useEffect, useRef, useState } from "react";
import { Flag, X } from "lucide-react";
import { useBrowserJepa } from "../../lib/browser-jepa";
import { useUnsavedWork } from "../../lib/use-unsaved-work";
import { confirmAction } from "../ConfirmDialog";

export function JepaRecommendationReport() {
  const model = useBrowserJepa();
  const { reportTarget, setReportTarget } = model;
  const dialog = useRef<HTMLDialogElement>(null);
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const submitted = useRef(false);
  const dirty = !!reportTarget && !done && !!(reason || note.trim());
  useUnsavedWork(dirty, "Leave this recommendation report? Your reason and note have not been added to the local queue.");
  const close = () => {
    if (!dirty) { setReportTarget(null); return; }
    void confirmAction({ title: "Discard report?", message: "Discard this unsubmitted recommendation report?", confirmLabel: "Discard report", cancelLabel: "Keep editing", destructive: true }).then((ok) => { if (ok) setReportTarget(null); });
  };
  useEffect(() => {
    if (!reportTarget) return;
    const previous = document.activeElement as HTMLElement | null;
    setReason(""); setNote(""); setError(""); setDone(false); submitted.current = false;
    dialog.current?.showModal();
    return () => { dialog.current?.close(); if (previous?.isConnected) previous.focus({ preventScroll: true }); };
  }, [reportTarget]);
  return <dialog ref={dialog} data-modal-layout="stack" aria-labelledby="jepa-report-title" aria-describedby="jepa-report-scope" onCancel={event => { event.preventDefault(); close(); }} className="m-auto w-full max-w-2xl border border-border bg-background p-0 text-foreground">
    <header className="flex shrink-0 items-start justify-between gap-ds-md border-b border-border p-ds-md sm:p-ds-lg">
      <div className="min-w-0"><p className="type-caption flex items-center gap-ds-sm text-muted-foreground"><Flag size={16} aria-hidden="true" />RECOMMENDATION REVIEW</p><h2 id="jepa-report-title" className="type-heading mt-ds-sm">Something not quite right?</h2></div>
      <button type="button" onClick={close} aria-label="Close recommendation report" className="flex size-12 shrink-0 items-center justify-center border border-input"><X size={18} aria-hidden="true" /></button>
    </header>
    <form id="jepa-report-form" data-modal-body className="space-y-ds-md p-ds-md sm:p-ds-lg" onSubmit={event => {
      event.preventDefault();
      if (!reportTarget || done || submitted.current) return;
      submitted.current = true;
      const issue = model.flagRecommendation(reportTarget, reason, note);
      setError(issue);
      if (!issue) setDone(true);
      else submitted.current = false;
    }}>
      <p id="jepa-report-scope" className="type-body text-muted-foreground">Device-local queue only. Staff can inspect this report on this browser; shared reporting and sitewide publishing are Not connected. Please leave out personal or event contact details.</p>
      <p className="type-label break-words border-l-2 border-primary bg-secondary p-ds-md">{reportTarget?.title || "Recommendation"}</p>
      {done ? <p role="status" className="type-body border border-border bg-secondary p-ds-md">{model.moderationNotice}</p> : <>
        <div className="ds-field"><label htmlFor="jepa-report-reason" className="ds-field-label">What should staff review?</label><select id="jepa-report-reason" required value={reason} onChange={event => setReason(event.target.value)} className="ds-input min-h-12 w-full"><option value="">Choose a reason</option><option value="Not my taste">Not my taste</option><option value="Explanation seems inaccurate">Explanation seems inaccurate</option><option value="Inappropriate or misleading content">Inappropriate or misleading content</option><option value="Other concern">Other concern</option></select></div>
        <div className="ds-field"><label htmlFor="jepa-report-note" className="ds-field-label">Optional context</label><textarea id="jepa-report-note" rows={3} maxLength={1000} value={note} onChange={event => setNote(event.target.value)} className="ds-input w-full" aria-describedby="jepa-report-note-hint" /><p id="jepa-report-note-hint" className="type-caption text-muted-foreground">Your explanation snapshot will be included. Reporting does not hide this item or change your quote.</p></div>
        <details className="border-t border-border"><summary className="type-label min-h-12 cursor-pointer py-ds-md">Explanation included with the report</summary><ul className="list-disc space-y-ds-sm pl-ds-lg">{reportTarget?.reasons.map((item, index) => <li key={index} className="type-body break-words text-muted-foreground">{item}</li>)}</ul></details>
      </>}
      {error && <p role="alert" className="type-body text-destructive">{error}</p>}
      {model.moderationWarning && <p role="alert" className="type-body border border-border bg-warning p-ds-md text-warning-foreground">{model.moderationWarning}</p>}
    </form>
    <footer className="flex shrink-0 flex-wrap justify-end gap-ds-sm border-t border-border p-ds-md sm:p-ds-lg">
      <button type="button" onClick={close} className="ds-button ds-button-secondary min-h-12">{done ? "Done" : "Cancel"}</button>
      {!done && <button type="submit" form="jepa-report-form" className="ds-button ds-button-primary min-h-12">Add to local review queue</button>}
    </footer>
  </dialog>;
}
