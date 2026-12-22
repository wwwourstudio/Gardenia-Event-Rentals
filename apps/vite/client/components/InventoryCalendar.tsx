import { useId, useRef, useState } from "react";
import { AlertTriangle, CalendarDays, Check, ChevronLeft, ChevronRight, LockKeyhole, Search, Trash2 } from "lucide-react";
import { dateAfter, displayDate, money, useRentals } from "../lib/rental-store";
import { calendarRange, dateKey, inventoryUsage, parseDay, shiftDay, type CalendarView } from "../lib/inventory-calendar";
import { FulfillmentBoard } from "./FulfillmentBoard";
import { InventoryHoldForm } from "./InventoryHoldForm";
import { OrderDetails } from "./OrderDetails";
import { TableScrollRegion } from "./dashboard/TableScrollRegion";
import { dashboardSaveError } from "../lib/use-dashboard-form";
import { hasUnreturnedGoods, orderReservesOnDate } from "../lib/inventory-allocation";
import { orderStockIssue } from "../lib/order-workspace";
import { confirmAction } from "./ConfirmDialog";

export function InventoryCalendar({ productId, compact = false }: { productId?: string; compact?: boolean }) {
  const { products, orders: storedOrders, blocks, setBlocks } = useRentals();
  const orders = storedOrders.filter(order => !order.sample);
  const id = useId();
  const calendar = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState(dateAfter(0));
  const [view, setView] = useState<CalendarView>("month");
  const [filter, setFilter] = useState(productId ?? "all");
  const [category, setCategory] = useState("all");
  const [status, setStatus] = useState("active");
  const [query, setQuery] = useState("");
  const [showConflicts, setShowConflicts] = useState(true);
  const [orderId, setOrderId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ error: boolean; message: string } | null>(null);
  const visibleProducts = products.filter(product => (productId ? product.id === productId : (filter === "all" || product.id === filter) && (category === "all" || product.category === category)));
  const categories = Array.from(new Set(products.map(product => product.category)));
  const visibleIds = new Set(visibleProducts.map(product => product.id));
  const dates = calendarRange(selected, view);
  const first = dates[0];
  const last = dates[dates.length - 1];
  const matches = (order: typeof orders[number]) => (status === "all" || (status === "active" ? order.status !== "Cancelled" : order.status === status)) && order.lines.some(line => visibleIds.has(line.productId)) && `${order.customer} ${order.id} ${order.address} ${order.lines.map(line => products.find(product => product.id === line.productId)?.name ?? "").join(" ")}`.toLowerCase().includes(query.trim().toLowerCase());
  const periodOrders = orders.filter(order => order.date >= first && order.date <= last && matches(order));
  const periodBlocks = blocks.filter(block => visibleIds.has(block.productId) && block.start <= last && block.end >= first);
  const conflicts = dates.flatMap(date => visibleProducts.flatMap(product => {
    const usage = inventoryUsage(product, date, orders, blocks);
    return usage.needsReview || usage.excess > 0 ? [{ date, product, ...usage }] : [];
  }));
  const conflictDays = new Set(conflicts.map(conflict => conflict.date)).size;
  const units = periodOrders.filter(order => order.status === "Confirmed").reduce((sum, order) => sum + order.lines.filter(line => visibleIds.has(line.productId)).reduce((count, line) => count + line.quantity, 0), 0);
  const dailyOrders = orders.filter(order => order.date === selected && matches(order));
  const outstanding = orders.filter(order => hasUnreturnedGoods(order) && orderReservesOnDate(order, selected) && order.lines.some(line => visibleIds.has(line.productId)));
  const dailyBlocks = blocks.filter(block => visibleIds.has(block.productId) && block.start <= selected && block.end >= selected);
  const month = parseDay(selected);
  const monthFirst = new Date(month.getFullYear(), month.getMonth(), 1);
  const cells = view === "month" ? Array.from({ length: Math.ceil((monthFirst.getDay() + dates.length) / 7) * 7 }, (_, index) => shiftDay(dateKey(monthFirst), index - monthFirst.getDay())) : dates;
  const title = view === "month" ? month.toLocaleDateString("en-US", { month: "long", year: "numeric" }) : view === "day" ? displayDate(selected) : `${displayDate(first)} – ${displayDate(last)}`;
  const navigate = (direction: number) => {
    if (view !== "month") { setSelected(shiftDay(selected, direction * (view === "week" ? 7 : 1))); return; }
    const next = new Date(month.getFullYear(), month.getMonth() + direction, 1);
    const max = new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate();
    next.setDate(Math.min(month.getDate(), max)); setSelected(dateKey(next));
  };
  const reset = () => { setFilter("all"); setCategory("all"); setStatus("active"); setQuery(""); };
  const removeBlock = async (blockId: string) => {
    if (!(await confirmAction({ title: "Release inventory hold?", message: "Release this inventory hold? These pieces will become available again unless already booked.", confirmLabel: "Release hold", destructive: true }))) return;
    setFeedback(null);
    try { setBlocks(previous => previous.filter(block => block.id !== blockId)); setFeedback({ error: false, message: "Inventory hold released on this device." }); }
    catch (failure) { setFeedback({ error: true, message: dashboardSaveError(failure) }); }
  };

  return <div className="owner-calendar-workspace space-y-ds-xl">
    {feedback && <p role={feedback.error ? "alert" : "status"} data-error={feedback.error} className="type-body border border-border bg-card p-ds-lg data-[error=true]:border-destructive data-[error=true]:text-destructive">{feedback.message}</p>}
    <dl className="owner-calendar-metrics grid grid-cols-2 border-l border-t border-border xl:grid-cols-4">
      <div className="border-b border-r border-border p-ds-lg"><dt className="type-caption text-muted-foreground">Events in view</dt><dd className="owner-metric mt-ds-sm tabular-nums">{periodOrders.length}</dd></div>
      <div className="border-b border-r border-border p-ds-lg"><dt className="type-caption text-muted-foreground">Confirmed units in view</dt><dd className="owner-metric mt-ds-sm tabular-nums">{units}</dd></div>
      <div className="border-b border-r border-border p-ds-lg"><dt className="type-caption text-muted-foreground">Inventory holds</dt><dd className="owner-metric mt-ds-sm tabular-nums">{periodBlocks.length}</dd></div>
      <div data-conflict={conflictDays > 0} className="border-b border-r border-border p-ds-lg data-[conflict=true]:bg-warning"><dt className="type-caption text-muted-foreground">Days needing stock review</dt><dd className="owner-metric mt-ds-sm tabular-nums">{conflictDays}</dd></div>
    </dl>

    <section aria-label="Calendar controls" className="border border-border">
      <div className="owner-calendar-controls flex flex-wrap items-center justify-between gap-ds-lg border-b border-border p-ds-lg">
        <div className="flex min-w-0 flex-wrap items-center gap-ds-sm">
          <button type="button" aria-label={`Previous ${view}`} className="ds-button ds-button-secondary size-11" onClick={() => navigate(-1)}><ChevronLeft size={18} /></button>
          <button type="button" aria-label={`Next ${view}`} className="ds-button ds-button-secondary size-11" onClick={() => navigate(1)}><ChevronRight size={18} /></button>
          <button type="button" className="ds-button ds-button-secondary min-h-11" onClick={() => setSelected(dateAfter(0))}>Today</button>
          <h2 aria-live="polite" className="type-label order-first w-full sm:order-none sm:ml-ds-sm sm:w-auto">{title}</h2>
        </div>
        <div role="group" aria-label="Calendar view" className="flex border border-border">
          <button type="button" aria-pressed={view === "day"} onClick={() => setView("day")} className="type-label min-h-11 bg-background px-ds-lg aria-pressed:bg-primary aria-pressed:text-primary-foreground">Day</button>
          <button type="button" aria-pressed={view === "week"} onClick={() => setView("week")} className="type-label min-h-11 border-x border-border bg-background px-ds-lg aria-pressed:bg-primary aria-pressed:text-primary-foreground">Week</button>
          <button type="button" aria-pressed={view === "month"} onClick={() => setView("month")} className="type-label min-h-11 bg-background px-ds-lg aria-pressed:bg-primary aria-pressed:text-primary-foreground">Month</button>
        </div>
      </div>
      <div className="owner-calendar-filters grid gap-ds-md p-ds-lg sm:grid-cols-2 xl:grid-cols-4">
        {!productId && <div className="ds-field"><label htmlFor={`${id}-category`} className="ds-field-label">Category</label><select id={`${id}-category`} value={category} onChange={event => { setCategory(event.target.value); setFilter("all"); }} className="ds-input min-h-12"><option value="all">All categories</option>{categories.map((item, index) => <option key={item}>{item}</option>)}</select></div>}
        {!productId && <div className="ds-field"><label htmlFor={`${id}-product`} className="ds-field-label">Product</label><select id={`${id}-product`} value={filter} onChange={event => setFilter(event.target.value)} className="ds-input min-h-12"><option value="all">All rental products</option>{products.filter(product => category === "all" || product.category === category).map((product, index) => <option key={product.id} value={product.id}>{product.name}</option>)}</select></div>}
        <div className="ds-field"><label htmlFor={`${id}-status`} className="ds-field-label">Reservation status</label><select id={`${id}-status`} value={status} onChange={event => setStatus(event.target.value)} className="ds-input min-h-12"><option value="active">All except cancelled</option><option value="all">All statuses</option><option>Pending</option><option>Confirmed</option><option>Completed</option><option>Cancelled</option></select></div>
        <div className="ds-field"><label htmlFor={`${id}-search`} className="ds-field-label flex items-center gap-ds-sm"><Search size={14} />Find a booking</label><input id={`${id}-search`} value={query} onChange={event => setQuery(event.target.value)} placeholder="Client, reference, venue or piece" className="ds-input min-h-12" /></div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-ds-md border-t border-border px-ds-lg py-ds-sm"><p className="type-caption text-muted-foreground">Inventory warnings include all confirmed commitments and unreturned goods, regardless of search or status.</p><button type="button" onClick={reset} className="type-caption min-h-11 underline">Reset filters</button></div>
    </section>

    <section aria-label="Inventory conflict warnings" data-warning={conflicts.length > 0} className="border border-border bg-success p-ds-lg data-[warning=true]:border-warning-foreground/30 data-[warning=true]:bg-warning">
      <div className="flex flex-wrap items-center justify-between gap-ds-md">
        <h2 className="type-label flex items-center gap-ds-sm">{conflicts.length ? <AlertTriangle size={18} /> : <Check size={18} />}<span>{conflicts.length ? `${conflicts.length} product / date checks need attention` : "No conflicts detected in the local records for this range"}</span></h2>
        {!!conflicts.length && <button type="button" aria-expanded={showConflicts} aria-controls={`${id}-conflicts`} onClick={() => setShowConflicts(!showConflicts)} className="type-caption min-h-11 underline">{showConflicts ? "Hide details" : "Review conflicts"}</button>}
      </div>
      {!!conflicts.length && showConflicts && <ul id={`${id}-conflicts`} className="mt-ds-md divide-y divide-warning-foreground/20">{conflicts.map((conflict, index) => <li key={`${conflict.date}-${conflict.product.id}`} className="calendar-conflict flex flex-wrap items-center justify-between gap-ds-md py-ds-md"><div><p className="type-label">{`${conflict.product.name} · ${displayDate(conflict.date)}`}</p><p className="type-caption mt-ds-xs">{conflict.needsReview ? "Invalid saved stock, booking or hold data; availability is not verified." : `${conflict.booked} allocated + ${conflict.blocked} held / ${conflict.product.stock} owned · ${conflict.excess} over capacity`}</p></div><button type="button" onClick={() => { setSelected(conflict.date); document.getElementById(`${id}-day`)?.scrollIntoView({ block: "start" }); }} className="ds-button ds-button-secondary min-h-11">Review day</button></li>)}</ul>}
    </section>

    {!!outstanding.length && <section aria-labelledby={`${id}-unreturned-title`} className="border border-border bg-warning p-ds-lg"><h2 id={`${id}-unreturned-title`} className="type-label text-warning-foreground">Goods without a recorded physical return</h2><p className="type-body mt-ds-sm text-warning-foreground">These records consume stock on the selected day, including past or closed events. Search and status filters do not hide this warning. Confirm custody before recording a return; inspect and isolate damage separately.</p><ul className="mt-ds-md divide-y divide-warning-foreground/20">{outstanding.map((order, index) => <li key={order.id} className="flex flex-wrap items-center justify-between gap-ds-md py-ds-sm"><p className="type-caption text-warning-foreground">{`${order.id} · ${displayDate(order.date)} · ${order.logistics} · ${order.status}`}</p><button type="button" onClick={() => setOrderId(order.id)} className="ds-button ds-button-secondary">Review custody record</button></li>)}</ul></section>}

    {view !== "day" && <p className="type-caption text-muted-foreground sm:hidden">{view === "month" ? "Select a date to explore its bookings and inventory below. Counts include events and holds." : "Swipe across the week to see every day, or choose Day for a focused view."}</p>}
    {view !== "day" && <TableScrollRegion label={`${view} inventory calendar; use arrow keys to choose a date`} className="mobile-calendar-scroll border-l border-t border-border">
      <div ref={calendar} data-view={view} className="mobile-calendar-grid min-w-[490px] data-[view=week]:min-w-[840px]">
        <div className="grid grid-cols-7 bg-secondary">
          <abbr title="Sunday" className="type-caption border-b border-r border-border py-ds-sm text-center no-underline"><span className="sm:hidden">S</span><span className="hidden sm:inline">Sunday</span></abbr>
          <abbr title="Monday" className="type-caption border-b border-r border-border py-ds-sm text-center no-underline"><span className="sm:hidden">M</span><span className="hidden sm:inline">Monday</span></abbr>
          <abbr title="Tuesday" className="type-caption border-b border-r border-border py-ds-sm text-center no-underline"><span className="sm:hidden">T</span><span className="hidden sm:inline">Tuesday</span></abbr>
          <abbr title="Wednesday" className="type-caption border-b border-r border-border py-ds-sm text-center no-underline"><span className="sm:hidden">W</span><span className="hidden sm:inline">Wednesday</span></abbr>
          <abbr title="Thursday" className="type-caption border-b border-r border-border py-ds-sm text-center no-underline"><span className="sm:hidden">T</span><span className="hidden sm:inline">Thursday</span></abbr>
          <abbr title="Friday" className="type-caption border-b border-r border-border py-ds-sm text-center no-underline"><span className="sm:hidden">F</span><span className="hidden sm:inline">Friday</span></abbr>
          <abbr title="Saturday" className="type-caption border-b border-r border-border py-ds-sm text-center no-underline"><span className="sm:hidden">S</span><span className="hidden sm:inline">Saturday</span></abbr>
        </div>
        <div className="grid grid-cols-7">{cells.map((date, index) => {
          const day = parseDay(date);
          const bookings = orders.filter(order => order.date === date && matches(order));
          const holds = blocks.filter(block => visibleIds.has(block.productId) && block.start <= date && block.end >= date);
          const conflict = visibleProducts.some(product => { const usage = inventoryUsage(product, date, orders, blocks); return usage.needsReview || usage.excess > 0; });
          return <div key={date} data-outside={view === "month" && day.getMonth() !== month.getMonth()} data-conflict={conflict} className="calendar-day min-w-0 border-b border-r border-border bg-background data-[outside=true]:bg-muted/50 data-[conflict=true]:bg-warning/50">
            <button type="button" data-calendar-date={date} tabIndex={selected === date ? 0 : -1} aria-pressed={selected === date} aria-label={`${displayDate(date)}, ${bookings.length} events, ${holds.length} holds${conflict ? ", inventory conflict" : ""}`} onClick={() => setSelected(date)} onKeyDown={event => {
              const offset = event.key === "ArrowLeft" ? -1 : event.key === "ArrowRight" ? 1 : event.key === "ArrowUp" ? -7 : event.key === "ArrowDown" ? 7 : event.key === "Home" ? -day.getDay() : event.key === "End" ? 6 - day.getDay() : null;
              if (offset === null) return;
              event.preventDefault();
              const next = shiftDay(date, offset);
              setSelected(next);
              requestAnimationFrame(() => calendar.current?.querySelector<HTMLButtonElement>(`button[data-calendar-date="${next}"]`)?.focus());
            }} className="flex min-h-11 w-full items-center justify-between gap-ds-xs px-ds-sm aria-pressed:bg-primary aria-pressed:text-primary-foreground">
              <span data-today={date === dateAfter(0)} className="type-label underline-offset-4 data-[today=true]:underline">{day.getDate()}</span>{date === dateAfter(0) && <span className="type-caption hidden sm:inline">Today</span>}{conflict && <AlertTriangle size={14} className="shrink-0" />}
            </button>
            {view === "month" && <p className="type-caption pb-ds-sm text-center text-muted-foreground sm:hidden" aria-label={`${bookings.length} events and ${holds.length} holds`}>{bookings.length + holds.length || "–"}</p>}
            <div className={view === "week" ? "min-h-64 space-y-ds-sm p-ds-sm" : "hidden min-h-24 space-y-ds-xs p-ds-sm sm:block"}>
              {(view === "week" ? bookings : bookings.slice(0, compact ? 1 : 2)).map((order, orderIndex) => <button type="button" key={order.id} data-status={order.status} onClick={() => { setSelected(date); setOrderId(order.id); }} className="calendar-event block w-full border-l-2 border-primary bg-secondary p-ds-sm text-left data-[status=Pending]:border-input data-[status=Pending]:bg-muted data-[status=Cancelled]:opacity-50">
                <span className="type-caption block truncate font-bold">{order.customer}</span>
                {!compact && <span className="type-caption block truncate text-muted-foreground">{`${order.status} · ${order.eventDetails?.fulfillment === "pickup" ? "Pickup" : "Delivery"}`}</span>}
                {view === "week" && <span className="type-caption mt-ds-xs block">{order.logistics ?? "Unscheduled"}</span>}
              </button>)}
              {view === "month" && bookings.length > (compact ? 1 : 2) && <button type="button" className="type-caption min-h-11 underline" onClick={() => { setSelected(date); setView("day"); }}>{`+${bookings.length - (compact ? 1 : 2)} more`}</button>}
              {!!holds.length && <button type="button" className="type-caption flex min-h-11 items-center gap-ds-xs text-left text-muted-foreground" onClick={() => { setSelected(date); document.getElementById(`${id}-day`)?.scrollIntoView({ block: "start" }); }}><LockKeyhole size={12} /><span>{`${holds.length} inventory hold${holds.length === 1 ? "" : "s"}`}</span></button>}
              {!bookings.length && !holds.length && <span className="type-caption text-muted-foreground">—</span>}
            </div>
          </div>;
        })}</div>
      </div>
    </TableScrollRegion>}

    <div id={`${id}-day`} className="owner-calendar-day-grid scroll-mt-ds-xl grid items-start gap-ds-xl xl:grid-cols-[1.2fr_0.8fr]">
      <section className="border border-border">
        <div className="flex flex-wrap items-center justify-between gap-ds-md border-b border-border bg-secondary/50 p-ds-lg"><div><p className="type-caption text-muted-foreground">SELECTED DAY</p><h2 className="type-label mt-ds-sm flex items-center gap-ds-sm"><CalendarDays size={18} />{displayDate(selected)}</h2></div><label className="type-caption flex items-center gap-ds-sm">Jump to date<input type="date" aria-label="Jump to calendar date" value={selected} onChange={event => { if (/^\d{4}-\d{2}-\d{2}$/.test(event.target.value)) setSelected(event.target.value); }} className="ds-input min-h-11 min-w-0" /></label></div>
        <div className="p-ds-lg">
          {!dailyOrders.length && <p className="type-body border border-dashed border-border p-ds-lg text-muted-foreground">No bookings match this day and your filters. Try another date or reset the filters.</p>}
          <ul className="divide-y divide-border">{dailyOrders.map((order, index) => {
            const atRisk = order.status === "Pending" && !!orderStockIssue(order, orders, products, blocks);
            return <li key={order.id} className="day-booking py-ds-lg"><div className="flex flex-wrap items-start justify-between gap-ds-md"><div><button type="button" onClick={() => setOrderId(order.id)} className="type-label min-h-11 text-left underline underline-offset-4">{order.customer}</button><p className="type-caption text-muted-foreground">{`${order.id} · ${order.status}${order.sample ? " · Sample" : ""}`}</p></div><span className="type-label">{money(order.total)}</span></div><p className="type-caption mt-ds-md">{`${order.eventDetails?.fulfillment === "pickup" ? "Pickup" : "Delivery"} · ${order.logistics ?? "Unscheduled"} · ${order.address}`}</p><ul className="mt-ds-sm space-y-ds-xs">{order.lines.map((line, lineIndex) => <li key={line.productId} className="type-caption text-muted-foreground">{`${line.quantity} × ${products.find(product => product.id === line.productId)?.name ?? line.productId}`}</li>)}</ul>{atRisk && <p className="type-caption mt-ds-md flex items-start gap-ds-sm bg-warning p-ds-sm text-warning-foreground"><AlertTriangle size={15} className="shrink-0" />This pending request exceeds current availability. Resolve before confirmation.</p>}</li>;
          })}</ul>
          {!!dailyBlocks.length && <div className="mt-ds-lg border-t border-border pt-ds-lg"><h3 className="type-label flex items-center gap-ds-sm"><LockKeyhole size={16} />Inventory holds</h3><ul className="mt-ds-sm divide-y divide-border">{dailyBlocks.map((block, index) => <li key={block.id} className="inventory-hold flex items-center justify-between gap-ds-md py-ds-md"><div><p className="type-label">{`${block.quantity} × ${products.find(product => product.id === block.productId)?.name ?? block.productId}`}</p><p className="type-caption mt-ds-xs text-muted-foreground">{block.reason}</p><p className="type-caption mt-ds-xs text-muted-foreground">{`${displayDate(block.start)} – ${displayDate(block.end)}`}</p></div><button type="button" aria-label={`Release hold: ${block.reason}`} onClick={() => { void removeBlock(block.id); }} className="flex size-11 shrink-0 items-center justify-center text-destructive"><Trash2 size={17} /></button></li>)}</ul></div>}
        </div>
      </section>
      <section className="border border-border p-ds-lg"><h2 className="type-label">Pieces & availability</h2><p className="type-caption mt-ds-sm text-muted-foreground">Local commitments for the selected day. Pending quotes do not hold stock. Dispatched or collected goods remain unavailable until a saved return; returned pieces still occupy their confirmed event date.</p><ul className="mt-ds-md divide-y divide-border">{visibleProducts.map((product, index) => { const usage = inventoryUsage(product, selected, orders, blocks); return <li key={product.id} data-conflict={usage.needsReview || usage.excess > 0} className="product-availability py-ds-md data-[conflict=true]:text-destructive"><div className="flex flex-wrap items-center justify-between gap-ds-md"><span className="type-label">{product.name}</span><span className="type-label whitespace-nowrap">{usage.needsReview ? "Availability not verified" : `${usage.remaining} / ${product.stock} free`}</span></div><p className="type-caption mt-ds-xs text-muted-foreground">{usage.needsReview ? "Recover invalid inventory records before relying on stock." : `${usage.booked} allocated · ${usage.unreturned} of these unreturned · ${usage.blocked} held${usage.excess ? ` · ${usage.excess} OVER CAPACITY` : ""}`}</p></li>; })}</ul>{!visibleProducts.length && <p className="type-caption mt-ds-md text-muted-foreground">No products in this filter.</p>}</section>
    </div>
    {!compact && <FulfillmentBoard bookings={periodOrders} onOpen={setOrderId} />}
    <InventoryHoldForm key={productId ?? "all"} productId={productId} selected={selected} onSaved={setSelected} />
    <p className="type-caption text-muted-foreground">Calendar dates represent event days, not full delivery, return or turnaround intervals. Unreturned goods conservatively block later dates until a physical return is saved; this does not certify inspection or QC. All changes are browser-local.</p>
    <OrderDetails orderId={orderId} onClose={() => setOrderId(null)} />
  </div>;
}
