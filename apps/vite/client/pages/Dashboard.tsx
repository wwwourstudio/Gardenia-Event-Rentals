import { useEffect, useState, type KeyboardEvent } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { ArrowUpRight, CalendarDays, ChevronDown, Download, Plus, ShieldCheck } from "lucide-react";
import { DashboardMetrics } from "../components/dashboard/DashboardMetrics";
import { JepaHealthSummary } from "../components/dashboard/JepaHealthSummary";
import { RevenueOverview } from "../components/dashboard/RevenueOverview";
import { DashboardSchedule } from "../components/dashboard/DashboardSchedule";
import { BookingActivity } from "../components/dashboard/BookingActivity";
import { OperationsCockpit } from "../components/dashboard/OperationsCockpit";
import { WorkdayBrief } from "../components/dashboard/WorkdayBrief";
import { RequestInbox } from "../components/dashboard/RequestInbox";
import { WorkspaceServices } from "../components/dashboard/WorkspaceServices";
import { WorkflowDesk } from "../components/dashboard/WorkflowDesk";
import { OperationsQueue } from "../components/dashboard/OperationsQueue";
import { StudioSignalMap } from "../components/dashboard/StudioSignalMap";
import { StudioReadiness } from "../components/dashboard/StudioReadiness";
import { QuotePreflightBoard } from "../components/dashboard/QuotePreflightBoard";
import { ReviewHistory } from "../components/dashboard/ReviewHistory";
import { WorkflowNotice } from "../components/dashboard/WorkflowState";
import { ProductEditor } from "../components/ProductEditor";
import { OrderDetails } from "../components/OrderDetails";
import { downloadCsv } from "../lib/download";
import { dateAfter, displayDate, money, useRentals } from "../lib/rental-store";
import { useAdminWorkspace } from "../lib/admin-workspace";
import { useOperations } from "../lib/operations-context";
import type { Workstream } from "../lib/operations-engine";
import { MobileDisclosure } from "../components/MobileDisclosure";
import { AtelierActivityMetrics } from "../components/dashboard/AtelierActivityMetrics";

const viewDescriptions: Record<string, string> = {
  today: "Review new inquiries, upcoming bookings, and outstanding balances. Guidance is available when needed.",
  workflows: "Follow an inquiry through stock, styling, and content without losing its source details.",
  operations: "Plan around confirmed events and inspect booking details in one place.",
  reports: "Compare booking values, recorded payments, and balances. Sample records are excluded.",
  history: "Revisit owner decisions and feedback. Reviews do not train or update a live model.",
};

const viewTitles: Record<string, string> = {
  today: "Today in the studio",
  workflows: "Your studio workflows",
  operations: "Events & bookings",
  reports: "Studio performance",
  history: "Owner review history",
};

export default function Dashboard() {
  const { orders } = useRentals();
  const { preferences } = useAdminWorkspace();
  const ops = useOperations();
  const location = useLocation();
  const [params, setParams] = useSearchParams();
  const requestedView = params.get("view") || "today";
  const view = ["today", "workflows", "operations", "reports", "history"].includes(requestedView) ? requestedView : "today";
  const areaParam = params.get("area");
  const area: Workstream | "All" = areaParam === "Sales" || areaParam === "Operations" || areaParam === "Collection" || areaParam === "Publishing" || areaParam === "Systems" ? areaParam : "All";
  const requestedDays = Number(params.get("days") || 30);
  const days = [7, 30, 90].includes(requestedDays) ? requestedDays : 30;
  const updateView = (key: string, value: string) => setParams(previous => { const next = new URLSearchParams(previous); next.set(key, value); return next; }, { preventScrollReset: true });
  useEffect(() => {
    if (!location.hash) return;
    const frame = requestAnimationFrame(() => document.getElementById(location.hash.slice(1))?.scrollIntoView({ block: "start" }));
    return () => cancelAnimationFrame(frame);
  }, [view, location.hash]);
  const [selected, setSelected] = useState<string | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [feedbackError, setFeedbackError] = useState(false);
  const today = dateAfter(0);
  const from = dateAfter(1 - days);
  const period = orders.filter(order => !order.sample && order.created.slice(0, 10) >= from && order.created.slice(0, 10) <= today);
  const exportReport = () => {
    setFeedback(""); setFeedbackError(false);
    try { downloadCsv(`gardenia-report-${from}-${today}.csv`, [
      ["Gardenia Event Decor — Booking report"], ["Period", from, today],
      ["Source", "Device-local owner records. Payments are attributed to booking creation dates, not transaction dates. Not a payment processor statement."],
      ["Currency", "USD"], [],
      ["Booking", "Client", "Created", "Event date", "Status", "Booking value", "Recorded payments", "Outstanding", "Venue"],
      ...period.map(order => [order.id, order.customer, order.created, order.date, order.status, order.total.toFixed(2), order.paid.toFixed(2), (order.status === "Cancelled" ? 0 : Math.max(0, order.total - order.paid)).toFixed(2), order.address]),
    ]);
    setFeedback(`${period.length} booking records prepared for download for the selected period. This is a device-local report, not a payment processor statement.`);
    } catch { setFeedbackError(true); setFeedback("The booking report couldn’t be prepared. Your records are unchanged. Try the export again, or use Data & access to back up this device."); }
  };
  const navigateTabs = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const tabs = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]'));
    const index = tabs.indexOf(document.activeElement as HTMLButtonElement);
    const next = event.key === "Home" ? 0 : event.key === "End" ? tabs.length - 1 : (index + (event.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length;
    tabs[next]?.click(); tabs[next]?.focus();
    tabs[next]?.scrollIntoView({ block: "nearest", inline: "nearest" });
  };
  return <main id="owner-main" className="owner-page min-h-screen bg-muted/30 px-ds-md py-ds-xl text-foreground sm:px-ds-lg lg:p-ds-xl">
    <div className="flex w-full min-w-0 flex-col gap-ds-xl">
      <header className="owner-page-header flex flex-wrap items-end justify-between gap-ds-lg">
        <div>
          <p className="type-caption flex items-center gap-ds-sm text-muted-foreground"><CalendarDays size={14} aria-hidden="true" /><time dateTime={today}>{new Date(`${today}T12:00:00`).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}</time></p>
          <h1 className="owner-page-title mt-ds-md">{viewTitles[view]}</h1>
          <p className="type-body mt-ds-sm max-w-3xl text-muted-foreground">{view === "today" ? preferences.name ? `${preferences.name}, here’s your sales and booking overview.` : "Open inquiries, upcoming bookings, and collection activity. One place to begin." : viewDescriptions[view]}</p>
        </div>
        <div className="owner-actions flex flex-wrap items-center gap-ds-sm"><button type="button" onClick={() => setEditorOpen(true)} className="ds-button ds-button-secondary gap-ds-sm bg-card"><Plus size={16} aria-hidden="true" />Add product</button><Link to="/dashboard/quotes" className="ds-button ds-button-primary gap-ds-lg">Open quote desk<ArrowUpRight size={16} aria-hidden="true" /></Link></div>
      </header>
      {feedback && <WorkflowNotice tone={feedbackError ? "error" : "success"} title={feedbackError ? "Report export needs attention" : "Studio action completed"} detail={feedback}><button type="button" onClick={() => setFeedback("")} className="type-label min-h-11 underline underline-offset-4">Dismiss message</button></WorkflowNotice>}
      <p className="type-caption text-muted-foreground">Saved studio records · Payment amounts are owner-recorded, not verified processor totals.</p>
      <MobileDisclosure label={`${ops.counts.fresh} new inquiries · Studio snapshot`} variant="inline"><section className="owner-overview-signals grid gap-px border border-border bg-border min-[480px]:grid-cols-2 xl:grid-cols-4" aria-label="Current studio signals">
        <Link to="/dashboard/quotes?stage=New" className="bg-primary p-ds-lg text-primary-foreground hover:bg-primary/90"><h2 className="type-label flex items-center justify-between gap-ds-md text-primary-foreground/80">New inquiries<ArrowUpRight size={16} className="shrink-0" aria-hidden="true" /></h2><p className="owner-metric mt-ds-md tabular-nums text-primary-foreground">{ops.counts.fresh}</p><p className="type-caption mt-ds-sm text-primary-foreground/80">Waiting for a first review</p></Link>
        <Link to="/dashboard/calendar" className="bg-card p-ds-lg hover:bg-secondary"><h2 className="type-label flex items-center justify-between gap-ds-md text-muted-foreground">Upcoming events<ArrowUpRight size={16} className="shrink-0" aria-hidden="true" /></h2><p className="owner-metric mt-ds-md tabular-nums">{ops.counts.upcoming}</p><p className="type-caption mt-ds-sm text-muted-foreground">Confirmed · from today onward</p></Link>
        <Link to="/dashboard/products" className="bg-card p-ds-lg hover:bg-secondary"><h2 className="type-label flex items-center justify-between gap-ds-md text-muted-foreground">Collection pieces<ArrowUpRight size={16} className="shrink-0" aria-hidden="true" /></h2><p className="owner-metric mt-ds-md tabular-nums">{ops.counts.products}</p><p className="type-caption mt-ds-sm text-muted-foreground">Active owner-managed products</p></Link>
        <Link to="/dashboard/orders" className="bg-card p-ds-lg hover:bg-secondary"><h2 className="type-label flex items-center justify-between gap-ds-md text-muted-foreground">Upcoming balance<ArrowUpRight size={16} className="shrink-0" aria-hidden="true" /></h2><p className="owner-metric mt-ds-md tabular-nums">{money(ops.counts.balances)}</p><p className="type-caption mt-ds-sm text-muted-foreground">Pending + confirmed · owner records</p></Link>
      </section></MobileDisclosure>
      <div className="ds-tabs">
        <div role="tablist" aria-label="Studio overview views" onKeyDown={navigateTabs} className="owner-view-tabs ds-tab-list gap-ds-lg overflow-x-auto border border-border bg-card px-ds-lg lg:gap-ds-xl">
          <button id="dashboard-tab-today" type="button" role="tab" aria-selected={view === "today"} tabIndex={view === "today" ? 0 : -1} aria-controls="dashboard-view" onClick={() => updateView("view", "today")} className="ds-tab shrink-0">Today’s focus</button>
          <button id="dashboard-tab-workflows" type="button" role="tab" aria-selected={view === "workflows"} tabIndex={view === "workflows" ? 0 : -1} aria-controls="dashboard-view" onClick={() => updateView("view", "workflows")} className="ds-tab shrink-0">Workflows</button>
          <button id="dashboard-tab-operations" type="button" role="tab" aria-selected={view === "operations"} tabIndex={view === "operations" ? 0 : -1} aria-controls="dashboard-view" onClick={() => updateView("view", "operations")} className="ds-tab shrink-0">Events & bookings</button>
          <button id="dashboard-tab-reports" type="button" role="tab" aria-selected={view === "reports"} tabIndex={view === "reports" ? 0 : -1} aria-controls="dashboard-view" onClick={() => updateView("view", "reports")} className="ds-tab shrink-0">Performance</button>
          <button id="dashboard-tab-history" type="button" role="tab" aria-selected={view === "history"} tabIndex={view === "history" ? 0 : -1} aria-controls="dashboard-view" onClick={() => updateView("view", "history")} className="ds-tab shrink-0">Review history</button>
        </div>
        <p id="dashboard-view-help" className="type-caption mb-ds-md mt-ds-sm max-w-3xl text-muted-foreground">{viewDescriptions[view]}</p>
        <div id="dashboard-view" role="tabpanel" tabIndex={0} aria-labelledby={`dashboard-tab-${view}`} aria-describedby="dashboard-view-help" className="ds-tab-panel text-foreground">
          {view === "today" && <div className="space-y-ds-xl">
            <div className="dashboard-focus-grid grid items-start gap-ds-xl xl:grid-cols-[minmax(0,1.6fr)_minmax(350px,1fr)]">
              <div className="min-w-0"><RequestInbox /></div>
              <aside className="dashboard-context-grid grid min-w-0 items-start gap-ds-xl" aria-label="Schedule and service context"><DashboardSchedule onSelect={setSelected} /><WorkspaceServices /></aside>
            </div>
            <details open={location.hash === "#operations-queue" ? true : undefined} className="group/guidance border border-border bg-card">
              <summary className="type-label flex min-h-12 cursor-pointer items-center gap-ds-md p-ds-lg"><span className="flex-1">Optional guidance & operational checks</span><span className="type-caption text-muted-foreground">{ops.signals.filter(signal => signal.priority === "Critical").length} critical checks</span><ChevronDown size={16} className="shrink-0 group-open/guidance:rotate-180" aria-hidden="true" /></summary>
              <div className="space-y-ds-xl border-t border-border p-ds-lg"><WorkdayBrief /><div id="operations-queue"><OperationsQueue workstream={area} onWorkstreamChange={next => updateView("area", next)} /></div></div>
            </details>
          </div>}
          {view === "workflows" && <div className="space-y-ds-xl"><WorkflowDesk /><div id="quote-preflight"><QuotePreflightBoard /></div><details className="border border-border bg-card"><summary className="type-label min-h-12 cursor-pointer p-ds-lg">Compass workstream explorer</summary><div className="border-t border-border p-ds-lg"><OperationsCockpit area={area} onAreaChange={next => updateView("area", next)} /></div></details><details className="border border-border bg-card"><summary className="type-label cursor-pointer p-ds-lg">Inspect the source map & studio readiness</summary><div className="dashboard-source-grid grid items-start gap-ds-xl border-t border-border p-ds-lg xl:grid-cols-[minmax(0,1.4fr)_minmax(300px,0.8fr)]"><StudioSignalMap /><StudioReadiness /></div></details></div>}
          {view === "operations" && <div className="dashboard-operations-grid grid items-start gap-ds-xl xl:grid-cols-[minmax(320px,0.8fr)_minmax(0,1.4fr)]"><DashboardSchedule onSelect={setSelected} /><BookingActivity onSelect={setSelected} /></div>}
          {view === "reports" && <section aria-labelledby="performance-title" className="space-y-ds-xl"><header className="flex flex-wrap items-center justify-between gap-ds-md"><div><h2 id="performance-title" className="workspace-section-title">The business at a glance</h2><p className="type-caption mt-ds-sm text-muted-foreground">{`${displayDate(from)} – ${displayDate(today)} · USD · Device-local records`}</p></div><div className="flex flex-wrap items-center gap-ds-md"><label htmlFor="dashboard-period" className="sr-only">Reporting period</label><select id="dashboard-period" className="ds-input bg-card" value={days} onChange={event => updateView("days", event.target.value)}><option value={7}>Last 7 days</option><option value={30}>Last 30 days</option><option value={90}>Last 90 days</option></select><button type="button" onClick={exportReport} className="ds-button ds-button-secondary gap-ds-sm"><Download size={15} aria-hidden="true" />Export report</button></div></header><DashboardMetrics days={days} /><RevenueOverview key={days} days={days} /></section>}
          {view === "history" && <ReviewHistory />}
        </div>
      </div>
      <details className="border border-border bg-card">
        <summary className="type-label min-h-12 cursor-pointer p-ds-lg">Design activity & model health</summary>
        <div className="space-y-ds-lg border-t border-border p-ds-lg"><AtelierActivityMetrics /><JepaHealthSummary /></div>
      </details>
      <p className="type-caption flex items-start gap-ds-sm border-t border-border pt-ds-lg text-muted-foreground"><ShieldCheck size={15} className="shrink-0" aria-hidden="true" />JEPA-inspired local rules, not a trained JEPA model. Requests remain quotes; inventory, pricing, payments, publishing, and launch decisions stay with you.</p>
    </div>
    <ProductEditor product={null} open={editorOpen} onClose={() => setEditorOpen(false)} onSaved={product => { setFeedbackError(false); setFeedback(`“${product.name}” was added to your collection on this device.`); }} />
    <OrderDetails orderId={selected} onClose={() => setSelected(null)} />
  </main>;
}
