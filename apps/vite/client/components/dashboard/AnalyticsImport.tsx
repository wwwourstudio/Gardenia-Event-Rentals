import { useRef, useState, type FormEvent } from "react";
import { Download, Upload } from "lucide-react";
import { downloadAnalyticsFormat, parseAnalyticsCsv, reportsKey, type AnalyticsReport } from "../../lib/analytics-reports";
import { WorkflowNotice } from "./WorkflowState";
import { dashboardSaveError } from "../../lib/use-dashboard-form";
import { confirmAction } from "../ConfirmDialog";

export function AnalyticsImport({ reports, onImported }: { reports: AnalyticsReport[]; onImported: (reports: AnalyticsReport[], id: string) => void }) {
  const [property, setProperty] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const pending = useRef(false);
  const submit = async (event: FormEvent) => {
    event.preventDefault(); if (pending.current) return;
    const file = input.current?.files?.[0]; setError(""); setNotice("");
    if (!property.trim()) { setError("Enter a property name or GA4 property ID."); document.getElementById("report-property")?.focus(); return; }
    if (!file) { setError("Choose a CSV report to import."); input.current?.focus(); return; }
    if (file.size > 2 * 1024 * 1024) { setError("Choose a report smaller than 2 MB, with at most 20,000 rows."); return; }
    pending.current = true; setBusy(true);
    try {
      const rows = parseAnalyticsCsv(await file.text());
      const existing = reports.find(report => report.property.toLowerCase() === property.trim().toLowerCase());
      if (existing && !(await confirmAction(`Replace the imported snapshot for ${existing.property}? Reports are replaced, not merged, to avoid double-counting.`))) return;
      const report: AnalyticsReport = { id: existing?.id || crypto.randomUUID(), property: property.trim(), importedAt: new Date().toISOString(), rows };
      const next = [...reports.filter(value => value.id !== report.id), report];
      localStorage.setItem(reportsKey, JSON.stringify(next));
      onImported(next, report.id); setNotice(`${rows.length.toLocaleString()} aggregate rows imported for ${report.property}. Saved on this browser only, not synchronized with Google.`);
      setProperty(""); if (input.current) input.current.value = "";
    } catch (failure) { setError(`${dashboardSaveError(failure)} Your selected file and property name are retained. Check the CSV headers and limits below, then retry.`); }
    finally { pending.current = false; setBusy(false); }
  };
  return <section id="analytics-import" aria-labelledby="analytics-import-title" className="border border-border bg-card p-ds-lg lg:p-ds-xl">
    <div className="flex flex-wrap items-start justify-between gap-ds-md"><div><p className="type-caption text-muted-foreground">GOOGLE ANALYTICS / MANUAL REPORT HANDOFF</p><h2 id="analytics-import-title" className="workspace-section-title mt-ds-sm">Bring your properties into focus.</h2></div><span className="type-caption border border-border bg-secondary px-ds-sm py-ds-xs">Live reporting: not connected</span></div>
    <p className="type-body mt-ds-md max-w-3xl text-muted-foreground">In GA4 Explore, export an aggregate report with Date, Page path, and Views. Add Channel and Device category for richer breakdowns. Import one snapshot per property, then switch between them above. Never include client identifiers or personal data.</p>
    <form onSubmit={event => void submit(event)} aria-busy={busy} className="mt-ds-lg grid items-end gap-ds-md lg:grid-cols-[1fr_1.4fr_auto]"><div className="ds-field"><label htmlFor="report-property" className="ds-field-label">Property name or ID</label><input id="report-property" maxLength={80} value={property} onChange={event => setProperty(event.target.value)} className="ds-input min-h-12 w-full" placeholder="e.g. Gardenia website" disabled={busy} /></div><div className="ds-field"><label htmlFor="report-file" className="ds-field-label">Aggregate GA4 CSV report</label><input ref={input} id="report-file" type="file" accept=".csv,text/csv" className="ds-input min-h-12 w-full min-w-0" disabled={busy} aria-describedby="report-format-help" /></div><button type="submit" disabled={busy} className="ds-button ds-button-primary min-h-12 gap-ds-sm"><Upload size={16} aria-hidden="true" />{busy ? "Importing…" : "Import report"}</button></form>
    <p id="report-format-help" className="type-caption mt-ds-sm text-muted-foreground">YYYY-MM-DD or YYYYMMDD dates · whole-number Views · 2 MB / 20,000 rows maximum · importing the same property replaces its previous snapshot.</p>
    <button type="button" onClick={downloadAnalyticsFormat} className="type-label mt-ds-sm inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4"><Download size={15} aria-hidden="true" />Download CSV headers</button>
    {busy && <div className="mt-ds-md"><WorkflowNotice tone="loading" title="Reading your aggregate report…" detail="The report is being checked before it is saved in this browser. Nothing is being fetched from Google." /></div>}
    {error && <div className="mt-ds-md"><WorkflowNotice tone="error" title="Report import needs attention" detail={error} /></div>}{notice && <div className="mt-ds-md"><WorkflowNotice tone="success" title="Report snapshot imported" detail={notice}><a href="#analytics-source" className="type-label inline-flex min-h-11 items-center underline underline-offset-4">Review the selected report</a></WorkflowNotice></div>}
  </section>;
}
