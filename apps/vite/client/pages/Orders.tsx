import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowDownToLine, ArrowUpRight, CalendarDays, Check, HardDrive, X } from "lucide-react";
import { OrderReviewPanel } from "../components/orders/OrderReviewPanel";
import { OrdersAttention } from "../components/orders/OrdersAttention";
import { OrdersDesk } from "../components/orders/OrdersDesk";
import { OrdersOverview } from "../components/orders/OrdersOverview";
import { OrdersRegister } from "../components/orders/OrdersRegister";
import { OrdersToolbar } from "../components/orders/OrdersToolbar";
import { WorkflowNotice } from "../components/dashboard/WorkflowState";
import { downloadCsv } from "../lib/download";
import { filterOrderRecords, initialOrderFilters, invalidOrderDates, orderDateLabels, orderFocusLabels, orderPaymentLabels, orderStockIssue, type OrderFilters, type OrderFocus } from "../lib/order-workspace";
import { dateAfter, useRentals, type Order, type OrderStatus } from "../lib/rental-store";
import { useQueryOverlay } from "../lib/use-query-overlay";

export default function Orders() {
  const { orders: storedOrders, products, blocks } = useRentals();
  const orders = useMemo(() => storedOrders.filter(order => !order.sample), [storedOrders]);
  const [params, setParams] = useSearchParams();
  const rawStatus = params.get("status");
  const status: OrderStatus | "All" = rawStatus === "Pending" || rawStatus === "Confirmed" || rawStatus === "Completed" || rawStatus === "Cancelled" ? rawStatus : "All";
  const [filters, setFilters] = useState<OrderFilters>(initialOrderFilters);
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [selectedOrder, setSelectedOrder] = useQueryOverlay("order");
  const [feedback, setFeedback] = useState<{ message: string; error: boolean } | null>(null);
  const register = useRef<HTMLElement>(null);
  const today = dateAfter(0);
  const dateError = invalidOrderDates(filters);
  const hasFilters = status !== "All" || !!filters.query.trim() || filters.payment !== "all" || filters.dates !== "all" || filters.fulfillment !== "all" || filters.focus !== "all";
  const conflicts = useMemo(() => {
    const result = new Map<string, string>();
    orders.forEach(order => { const issue = orderStockIssue(order, orders, products, blocks); if (issue) result.set(order.id, issue); });
    return result;
  }, [orders, products, blocks]);
  const filtered = useMemo(() => filterOrderRecords(orders, filters, status, conflicts).sort((a, b) => {
    if (sort === "event-asc") return a.date.localeCompare(b.date) || a.id.localeCompare(b.id);
    if (sort === "event-desc") return b.date.localeCompare(a.date) || a.id.localeCompare(b.id);
    if (sort === "balance") return (b.status === "Cancelled" ? 0 : Math.max(0, b.total - b.paid)) - (a.status === "Cancelled" ? 0 : Math.max(0, a.total - a.paid)) || b.created.localeCompare(a.created);
    if (sort === "value") return b.total - a.total || b.created.localeCompare(a.created);
    if (sort === "client") return a.customer.localeCompare(b.customer);
    return b.created.localeCompare(a.created) || b.id.localeCompare(a.id);
  }), [orders, filters, status, conflicts, sort]);
  const currentPage = Math.min(page, Math.max(1, Math.ceil(filtered.length / pageSize)));
  const visible = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const selected = filtered.filter(order => selectedIds.has(order.id));
  const count = (value: OrderStatus) => orders.filter(order => order.status === value).length;

  useEffect(() => { setPage(1); setSelectedIds(new Set()); }, [status]);
  useEffect(() => {
    setSelectedIds(previous => {
      const next = new Set([...previous].filter(id => filtered.some(order => order.id === id)));
      return next.size === previous.size ? previous : next;
    });
  }, [filtered]);
  const updateFilters = (patch: Partial<OrderFilters>) => { setFilters(previous => ({ ...previous, ...patch })); setPage(1); setSelectedIds(new Set()); };
  const setStatus = (value: OrderStatus | "All") => {
    setParams(previous => { const next = new URLSearchParams(previous); if (value === "All") next.delete("status"); else next.set("status", value); return next; });
    setPage(1); setSelectedIds(new Set());
  };
  const reset = () => { setStatus("All"); setFilters(initialOrderFilters); setSort("newest"); setPage(1); setSelectedIds(new Set()); };
  const moveToRegister = () => { register.current?.scrollIntoView({ block: "start" }); register.current?.focus({ preventScroll: true }); };
  const focusOrders = (focus: OrderFocus) => { reset(); setFilters({ ...initialOrderFilters, focus }); moveToRegister(); };
  const toggleOrder = (id: string) => setSelectedIds(previous => { const next = new Set(previous); if (next.has(id)) next.delete(id); else next.add(id); return next; });
  const togglePage = () => setSelectedIds(previous => {
    const next = new Set(previous);
    const remove = visible.every(order => next.has(order.id));
    visible.forEach(order => { if (remove) next.delete(order.id); else next.add(order.id); });
    return next;
  });
  const tabKeys = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    const tabs = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]'));
    const index = tabs.indexOf(document.activeElement as HTMLButtonElement);
    const next = event.key === "Home" ? 0 : event.key === "End" ? tabs.length - 1 : (index + (event.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length;
    event.preventDefault(); tabs[next]?.focus(); tabs[next]?.click();
  };
  const exportOrders = (records: Order[], selection = false) => {
    if (!records.length || dateError) return;
    try {
      downloadCsv(`gardenia-${selection ? "selected-" : ""}orders-${today}.csv`, [
        ["Gardenia Event Decor — Orders & payments"], ["Exported", today, "Currency", "USD"],
        ["Scope", selection ? "Selected orders in the current view" : "Current filtered view, all pages", "Source", "Device-local records; not a payment processor statement."],
        ["Status", status, "Search", filters.query, "Payment", orderPaymentLabels[filters.payment], "Event dates", orderDateLabels[filters.dates], "From", filters.from, "Through", filters.to, "Fulfillment", filters.fulfillment, "Queue", orderFocusLabels[filters.focus]], [],
        ["Order", "Client", "Email", "Phone", "Created", "Event date", "Status", "Order total", "Minimum payment", "Recorded payments", "Balance excluding cancelled", "Minimum remaining excluding cancelled", "Venue", "Fulfillment", "Logistics", "Inventory issue"],
        ...records.map(order => [order.id, order.customer, order.email, order.phone || "", order.created, order.date, order.status, order.total.toFixed(2), order.deposit.toFixed(2), order.paid.toFixed(2), (order.status === "Cancelled" ? 0 : Math.max(0, order.total - order.paid)).toFixed(2), (order.status === "Cancelled" ? 0 : Math.max(0, order.deposit - order.paid)).toFixed(2), order.address, order.eventDetails?.fulfillment || "Not specified", order.logistics || "Unscheduled", conflicts.get(order.id) || ""])
      ]);
      setFeedback({ message: `${records.length} ${records.length === 1 ? "order" : "orders"} prepared for CSV download${selection ? " from your selection" : ", including every page in this view"}.`, error: false });
    } catch { setFeedback({ message: "The export could not be prepared. Try again; your order records have not changed.", error: true }); }
  };

  return <main id="owner-main" className="owner-page min-h-screen bg-muted/30 px-ds-md py-ds-xl font-body text-foreground sm:px-ds-lg lg:p-ds-2xl">
    <div className="flex w-full min-w-0 flex-col gap-ds-xl">
      <header className="owner-page-header">
        <div className="mb-ds-lg flex flex-wrap items-center justify-between gap-ds-sm">
          <p className="type-caption flex items-center gap-ds-sm text-muted-foreground"><CalendarDays size={14} strokeWidth={1.5} aria-hidden="true" /><time dateTime={today}>{new Date(`${today}T12:00:00`).toLocaleDateString("en-US", { weekday: "short", month: "long", day: "numeric", year: "numeric" })}</time></p>
        </div>
        <div className="flex flex-wrap items-end justify-between gap-ds-lg">
          <div><h1 className="owner-page-title">Orders & payments</h1><p className="type-body mt-ds-md max-w-2xl text-muted-foreground">A clear view of every booking, from the first request to the final balance.</p></div>
          <div className="owner-actions flex flex-wrap gap-ds-sm"><Link to="/dashboard/calendar" className="ds-button ds-button-secondary min-h-12 gap-ds-sm border-border bg-card"><CalendarDays size={17} strokeWidth={1.5} aria-hidden="true" />View calendar</Link><button type="button" onClick={() => exportOrders(filtered)} disabled={!filtered.length || dateError} aria-describedby={!filtered.length || dateError ? "orders-export-help" : undefined} className="ds-button ds-button-primary min-h-12 gap-ds-sm disabled:cursor-not-allowed disabled:opacity-40"><ArrowDownToLine size={16} aria-hidden="true" />Export view</button></div>
        </div>
        {(!filtered.length || dateError) && <p id="orders-export-help" className="type-caption mt-ds-sm text-muted-foreground lg:text-right">{dateError ? "Correct the date range to enable export." : "CSV export is available when this view contains orders."}</p>}
      </header>

      {feedback && <div data-error={feedback.error} className="flex items-center justify-between gap-ds-md border border-border bg-success px-ds-lg py-ds-sm text-success-foreground data-[error=true]:bg-warning data-[error=true]:text-warning-foreground"><p role={feedback.error ? "alert" : "status"} className="type-label flex items-center gap-ds-sm">{!feedback.error && <Check size={16} aria-hidden="true" />}<span>{feedback.message}</span></p><button type="button" onClick={() => setFeedback(null)} aria-label="Dismiss notification" className="flex size-11 shrink-0 items-center justify-center focus-visible:outline-2 focus-visible:outline-ring"><X size={17} aria-hidden="true" /></button></div>}

      {selectedOrder && !storedOrders.some(order => order.id === selectedOrder) && <WorkflowNotice title="Booking not found in this workspace" detail="This reference is not in this browser’s saved orders. It may have been removed or saved on another device. No booking or payment was changed."><button type="button" onClick={() => { setSelectedOrder(null, { replace: true }); moveToRegister(); }} className="ds-button ds-button-secondary">Return to booking register</button></WorkflowNotice>}
      <OrdersOverview orders={orders} />
      <OrdersAttention orders={orders} conflicts={conflicts} focus={filters.focus} onFocus={focusOrders} />

      <div className="owner-orders-grid grid items-start gap-ds-lg 2xl:grid-cols-[minmax(0,1fr)_320px]">
        <section ref={register} tabIndex={-1} aria-labelledby="order-register-title" className="owner-order-register min-w-0 scroll-mt-ds-lg border border-border bg-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
          <div className="flex flex-wrap items-center justify-between gap-ds-md px-ds-lg pb-ds-md pt-ds-lg">
            <div><h2 id="order-register-title" className="type-label text-xl">Booking register</h2><p className="type-caption mt-ds-xs text-muted-foreground">One place for clients, event details, and payment records.</p></div>
            <span className="type-caption rounded-full border border-border px-ds-md py-ds-xs text-muted-foreground">{`${orders.length} total ${orders.length === 1 ? "order" : "orders"}`}</span>
          </div>
          <div className="ds-tabs px-ds-lg">
            <div role="tablist" aria-label="Booking status" onKeyDown={tabKeys} className="ds-tab-list overflow-x-auto whitespace-nowrap">
              <button type="button" role="tab" id="orders-tab-all" aria-controls="order-results" tabIndex={status === "All" ? 0 : -1} aria-selected={status === "All"} onClick={() => { setStatus("All"); updateFilters({ focus: "all" }); }} className="ds-tab inline-flex min-h-12 shrink-0 items-center gap-ds-sm">All orders <span className="type-caption rounded-sm bg-muted px-ds-sm tabular-nums">{orders.length}</span></button>
              <button type="button" role="tab" id="orders-tab-Pending" aria-controls="order-results" tabIndex={status === "Pending" ? 0 : -1} aria-selected={status === "Pending"} onClick={() => { setStatus("Pending"); updateFilters({ focus: "all" }); }} className="ds-tab inline-flex min-h-12 shrink-0 items-center gap-ds-sm">Pending <span className="type-caption rounded-sm bg-muted px-ds-sm tabular-nums">{count("Pending")}</span></button>
              <button type="button" role="tab" id="orders-tab-Confirmed" aria-controls="order-results" tabIndex={status === "Confirmed" ? 0 : -1} aria-selected={status === "Confirmed"} onClick={() => { setStatus("Confirmed"); updateFilters({ focus: "all" }); }} className="ds-tab inline-flex min-h-12 shrink-0 items-center gap-ds-sm">Confirmed <span className="type-caption rounded-sm bg-muted px-ds-sm tabular-nums">{count("Confirmed")}</span></button>
              <button type="button" role="tab" id="orders-tab-Completed" aria-controls="order-results" tabIndex={status === "Completed" ? 0 : -1} aria-selected={status === "Completed"} onClick={() => { setStatus("Completed"); updateFilters({ focus: "all" }); }} className="ds-tab inline-flex min-h-12 shrink-0 items-center gap-ds-sm">Completed <span className="type-caption rounded-sm bg-muted px-ds-sm tabular-nums">{count("Completed")}</span></button>
              <button type="button" role="tab" id="orders-tab-Cancelled" aria-controls="order-results" tabIndex={status === "Cancelled" ? 0 : -1} aria-selected={status === "Cancelled"} onClick={() => { setStatus("Cancelled"); updateFilters({ focus: "all" }); }} className="ds-tab inline-flex min-h-12 shrink-0 items-center gap-ds-sm">Cancelled <span className="type-caption rounded-sm bg-muted px-ds-sm tabular-nums">{count("Cancelled")}</span></button>
            </div>
          </div>
          <OrdersToolbar filters={filters} sort={sort} hasFilters={hasFilters} onChange={updateFilters} onSort={value => { setSort(value); setPage(1); }} onReset={reset} />
          <div id="order-results" role="tabpanel" tabIndex={0} aria-labelledby={`orders-tab-${status === "All" ? "all" : status}`} className="ds-tab-panel text-foreground focus-visible:outline-2 focus-visible:outline-ring">
            <OrdersRegister orders={visible} total={filtered.length} hasRecords={orders.length > 0} hasFilters={hasFilters} dateError={dateError} page={currentPage} pageSize={pageSize} selectedIds={new Set(selected.map(order => order.id))} conflicts={conflicts} onToggle={toggleOrder} onTogglePage={togglePage} onClearSelection={() => setSelectedIds(new Set())} onExportSelection={() => exportOrders(selected, true)} onPage={value => { setPage(value); moveToRegister(); }} onPageSize={value => { setPageSize(value); setPage(1); }} onSelect={setSelectedOrder} onReset={reset} />
          </div>
          <p className="type-caption border-t border-border bg-muted/20 px-ds-lg py-ds-md text-muted-foreground">Stock indicators are a current snapshot. Inventory and payment requirements are checked again before confirmation.</p>
        </section>
        <OrdersDesk orders={orders} onSelect={setSelectedOrder} onUpcoming={() => { reset(); setStatus("Confirmed"); setFilters({ ...initialOrderFilters, dates: "upcoming" }); setSort("event-asc"); moveToRegister(); }} />
      </div>

      <footer className="flex flex-wrap items-center justify-between gap-ds-md border-t border-border pt-ds-lg">
        <p className="type-caption flex max-w-3xl items-start gap-ds-sm text-muted-foreground"><HardDrive size={16} strokeWidth={1.5} aria-hidden="true" className="mt-ds-xs shrink-0" /><span>Orders and payment records are saved in this browser. Keep a backup, and verify transactions with your payment provider.</span></p>
        <Link to="/dashboard/data" className="type-label inline-flex min-h-11 items-center gap-ds-sm text-muted-foreground hover:text-foreground hover:underline">Manage studio data <ArrowUpRight size={15} aria-hidden="true" /></Link>
      </footer>
    </div>
    <OrderReviewPanel orderId={selectedOrder} onClose={() => setSelectedOrder(null)} />
  </main>;
}
