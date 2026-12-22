import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, RefreshCw, ShieldCheck } from "lucide-react";
import { readLocal } from "../lib/studio-data";
import { siteConfig, visitsKey, type Visit } from "../lib/site-analytics";
import { groupAnalytics, readAnalyticsReports, reportsKey, type AnalyticsRow } from "../lib/analytics-reports";
import { useStudio } from "../lib/studio-store";
import { AnalyticsSettingsForm } from "../components/dashboard/AnalyticsSettingsForm";
import { AnalyticsImport } from "../components/dashboard/AnalyticsImport";
import { AnalyticsBreakdowns, AnalyticsGuidance, AnalyticsHotspots, AnalyticsTrend } from "../components/dashboard/AnalyticsVisuals";
import { WorkflowEmpty, WorkflowNotice } from "../components/dashboard/WorkflowState";
import { confirmAction } from "../components/ConfirmDialog";

export default function Analytics() {
  const studio = useStudio();
  const [settings, setSettings] = useState(siteConfig);
  const [visits, setVisits] = useState(() => readLocal<Visit[]>(visitsKey, []));
  const [reports, setReports] = useState(readAnalyticsReports);
  const [source, setSource] = useState("local");
  const [days, setDays] = useState(30);
  const [feedback, setFeedback] = useState<{ tone: "info" | "error" | "success"; detail: string } | null>(null);
  const announce = (detail: string, tone: "info" | "error" | "success" = "info") => setFeedback({ tone, detail });
  const report = reports.find(value => value.id === source);
  useEffect(() => {
    if (source === "local" || reports.some(value => value.id === source)) return;
    setSource("local"); setDays(30);
    setFeedback({ tone: "info", detail: "The selected snapshot is no longer saved in this browser. Showing browser-local activity for the last 30 days instead; no report was fetched from Google." });
  }, [source, reports]);
  const sourceName = report ? `${report.property} / imported snapshot` : "Consented activity / this browser only";
  const rows = useMemo<AnalyticsRow[]>(() => report ? report.rows : visits.map(visit => ({ date: visit.date.slice(0, 10), path: visit.path, views: 1, channel: visit.source, device: visit.device })), [report, visits]);
  const dates = rows.map(row => row.date).sort();
  const end = report ? dates[dates.length - 1] || new Date().toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10);
  const start = new Date(Date.parse(`${end}T00:00:00Z`) - (Math.max(days, 1) - 1) * 86400000).toISOString().slice(0, 10);
  const period = rows.filter(row => !days || row.date >= start && row.date <= end);
  const total = period.reduce((sum, row) => sum + row.views, 0);
  const paths = groupAnalytics(period, "path");
  const periodDates = groupAnalytics(period, "date");
  const refresh = () => { setVisits(readLocal(visitsKey, [])); setReports(readAnalyticsReports()); announce("Browser-saved activity and imported reports reloaded. No data was fetched from Google."); };
  const removeReport = async () => {
    if (!report || !(await confirmAction({ title: "Remove imported snapshot?", message: `Remove the browser-saved snapshot for ${report.property}? Google Analytics data is not affected.`, confirmLabel: "Remove snapshot", destructive: true }))) return;
    try { const next = reports.filter(value => value.id !== report.id); localStorage.setItem(reportsKey, JSON.stringify(next)); setReports(next); setSource("local"); announce("Imported snapshot removed from this browser. Nothing was deleted in Google.", "success"); }
    catch { announce("The snapshot could not be removed. Your saved reports are unchanged. Enable browser storage and try again.", "error"); }
  };
  const sitemap = () => {
    if (!settings.siteUrl) { announce("Save your confirmed production URL in Tracking configuration below, then retry the sitemap download.", "error"); return; }
    try {
      const base = new URL(settings.siteUrl); if (base.protocol !== "https:" || base.username || base.password) throw new Error();
      const pages = ["", "/about", "/services", "/gallery", "/contact", "/rentals", "/custom-pieces", "/inspiration", "/planner", "/journal"];
      const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${pages.map(page => `\n  <url><loc>${`${base.href.replace(/\/$/, "")}${page || "/"}`.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</loc></url>`).join("")}\n</urlset>`;
      const url = URL.createObjectURL(new Blob([xml], { type: "application/xml" })); const anchor = document.createElement("a"); anchor.href = url; anchor.download = "sitemap.xml"; anchor.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
      announce("Sitemap prepared for download. Publish it at your site root and submit it in Google Search Console; dynamic album and story URLs need inclusion in your production sitemap.", "success");
    } catch { announce("The sitemap could not be prepared. Check that your production URL is valid and starts with HTTPS, then retry. Nothing has been published.", "error"); }
  };
  return <main className="owner-page min-h-screen bg-muted/30 p-ds-md py-ds-xl sm:p-ds-lg lg:p-ds-xl">
    <div className="w-full min-w-0 space-y-ds-xl">
      <header className="owner-page-header flex flex-wrap items-end justify-between gap-ds-lg"><div><p className="type-caption text-muted-foreground">INSIGHTS & GUIDANCE / REPORTING</p><h1 className="owner-page-title mt-ds-md">Analytics & insights</h1><p className="type-body mt-ds-md max-w-3xl text-muted-foreground">Review browser activity or imported reports, compare audience patterns, and choose your next step. No live analytics connection is implied.</p></div><button type="button" onClick={refresh} className="ds-button ds-button-secondary min-h-12 gap-ds-sm"><RefreshCw size={16} aria-hidden="true" />Reload saved data</button></header>
      {feedback && <WorkflowNotice tone={feedback.tone} title={feedback.tone === "error" ? "Analytics action needs attention" : feedback.tone === "success" ? "Analytics action completed" : "Saved data reloaded"} detail={feedback.detail}><button type="button" onClick={() => setFeedback(null)} className="type-label min-h-11 underline underline-offset-4">Dismiss message</button></WorkflowNotice>}
      <section aria-label="Google connection status" className="grid items-center gap-ds-lg border border-border bg-primary p-ds-lg text-primary-foreground lg:grid-cols-[1fr_auto] lg:p-ds-xl"><div><p className="type-label">{studio.user ? `Studio Google account: ${studio.user.email}` : "Your Google connection, in one place."}</p><p className="type-body mt-ds-sm max-w-3xl text-primary-foreground/80">GA4 reporting is not connected. Firebase sign-in manages owner data; imported snapshots below are not live reports. A tracking measurement ID does not grant reporting access.</p></div><Link to="/dashboard/connections?view=launch" className="type-label inline-flex min-h-12 items-center gap-ds-md border-b border-primary-foreground/60 text-primary-foreground">Manage Google connection <ArrowUpRight size={16} aria-hidden="true" /></Link></section>
      <div className="grid gap-ds-lg border-b border-border pb-ds-lg md:grid-cols-[minmax(0,1fr)_auto]"><div className="ds-field"><label htmlFor="analytics-source" className="ds-field-label">Report source / property</label><select id="analytics-source" value={source} onChange={event => { setSource(event.target.value); setDays(0); }} className="ds-input min-h-12 w-full md:max-w-lg"><option value="local">This browser · consented activity</option>{reports.map((value, index) => <option key={value.id} value={value.id}>{`${value.property} · imported`}</option>)}</select></div><div className="ds-field"><label htmlFor="analytics-period" className="ds-field-label">Reporting window</label><select id="analytics-period" value={days} onChange={event => setDays(Number(event.target.value))} className="ds-input min-h-12"><option value={0}>All saved dates</option><option value={7}>Last 7 days of source</option><option value={30}>Last 30 days of source</option><option value={90}>Last 90 days of source</option></select></div></div>
      <div className="flex flex-wrap items-center justify-between gap-ds-sm"><p className="type-caption text-muted-foreground">{`${sourceName} · ${periodDates.length ? `${periodDates[0][0]} — ${periodDates[periodDates.length - 1][0]}` : "No data in this period"}`}</p>{report && <p className="type-caption text-muted-foreground">{`Imported ${new Date(report.importedAt).toLocaleString()}`}</p>}</div>
      <div className="grid border border-border bg-card sm:grid-cols-3"><section className="border-b border-border p-ds-lg sm:border-b-0 sm:border-r lg:p-ds-xl"><h2 className="type-caption text-muted-foreground">REPORTED PAGE VIEWS</h2><p className="owner-page-title mt-ds-md tabular-nums">{total.toLocaleString()}</p><p className="type-caption mt-ds-sm text-muted-foreground">Views, not unique people</p></section><section className="border-b border-border p-ds-lg sm:border-b-0 sm:border-r lg:p-ds-xl"><h2 className="type-caption text-muted-foreground">PAGES EXPLORED</h2><p className="owner-page-title mt-ds-md tabular-nums">{paths.length.toLocaleString()}</p><p className="type-caption mt-ds-sm text-muted-foreground">Distinct public paths in this period</p></section><section className="p-ds-lg lg:p-ds-xl"><h2 className="type-caption text-muted-foreground">DATES WITH DATA</h2><p className="owner-page-title mt-ds-md tabular-nums">{periodDates.length.toLocaleString()}</p><p className="type-caption mt-ds-sm text-muted-foreground">Missing days are not assumed to be zero</p></section></div>
      {period.length ? <><AnalyticsTrend rows={period} /><AnalyticsBreakdowns rows={period} /><AnalyticsHotspots rows={period} /><AnalyticsGuidance key={`${source}:${days}`} rows={period} source={sourceName} /></> : <section aria-label="Analytics report empty state" className="border border-border bg-card"><WorkflowEmpty title={rows.length ? "No report rows in this date window" : report ? "This imported snapshot has no report rows" : "No consented activity saved in this browser"} detail={rows.length ? "Expand the reporting window to inspect the available dates. Missing dates are not treated as zero activity." : "No sitewide audience data is connected. Import an aggregate GA4 report to see charts and guidance; local activity only reflects consenting visits in this browser."}>{rows.length ? <button type="button" onClick={() => setDays(0)} className="ds-button ds-button-secondary">Show all saved dates</button> : <a href="#analytics-import" className="ds-button ds-button-secondary">Import a GA4 report</a>}</WorkflowEmpty></section>}
      <AnalyticsImport reports={reports} onImported={(next, id) => { setReports(next); setSource(id); setDays(0); }} />
      <section className="border border-border bg-card p-ds-lg lg:p-ds-xl"><h2 className="workspace-section-title">Tracking, search & privacy</h2><p className="type-body mt-ds-md flex max-w-3xl items-start gap-ds-md text-muted-foreground"><ShieldCheck size={20} className="mt-ds-xs shrink-0" aria-hidden="true" />No credentials are collected by the report importer. Aggregate CSVs stay in this browser. Local activity requires consent and is capped at 1,000 views; private routes and query strings are excluded.</p><div className="mt-ds-lg flex flex-wrap gap-ds-md"><a href="https://analytics.google.com/" target="_blank" rel="noopener noreferrer" className="ds-button ds-button-secondary min-h-12">Open Google Analytics <ArrowUpRight size={15} aria-hidden="true" /></a>{report && <button type="button" onClick={() => { void removeReport(); }} className="ds-button ds-button-secondary min-h-12">Remove this imported snapshot</button>}<button type="button" onClick={() => { void confirmAction({ title: "Clear browser activity?", message: "Clear activity stored on this browser? Google Analytics and imported reports will not be affected.", confirmLabel: "Clear activity", destructive: true }).then((ok) => { if (!ok) return; try { localStorage.removeItem(visitsKey); setVisits([]); announce("Browser activity cleared. Google Analytics and imported snapshots are unchanged.", "success"); } catch { announce("Browser activity could not be cleared. Enable browser storage and try again.", "error"); } }); }} className="ds-button ds-button-secondary min-h-12">Clear browser activity</button></div><details className="mt-ds-xl border-t border-border pt-ds-md"><summary className="type-label min-h-12 cursor-pointer py-ds-sm">Browser tracking configuration & sitemap</summary><p className="type-body mt-ds-md max-w-3xl text-muted-foreground">GA4 tracking loads only after visitor consent, with advertising features disabled. These are browser-test settings, not production-wide configuration. To read live property reports, an authorized Analytics reporting service is still required.</p><AnalyticsSettingsForm settings={settings} onSaved={setSettings} /><button type="button" onClick={sitemap} className="ds-button ds-button-secondary mt-ds-lg min-h-12">Download public-page sitemap</button></details></section>
    </div>
  </main>;
}
