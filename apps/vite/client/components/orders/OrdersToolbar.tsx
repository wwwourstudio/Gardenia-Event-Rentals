import { useRef, useState } from "react";
import { ChevronDown, Search, SlidersHorizontal, X } from "lucide-react";
import { invalidOrderDates, orderDateLabels, orderFocusLabels, orderPaymentLabels, type OrderFilters } from "../../lib/order-workspace";

type Props = { filters: OrderFilters; sort: string; hasFilters: boolean; onChange: (patch: Partial<OrderFilters>) => void; onSort: (value: string) => void; onReset: () => void };

export function OrdersToolbar({ filters, sort, hasFilters, onChange, onSort, onReset }: Props) {
  const [open, setOpen] = useState(false);
  const search = useRef<HTMLInputElement>(null);
  const count = Number(filters.payment !== "all") + Number(filters.dates !== "all") + Number(filters.fulfillment !== "all");
  const dateError = invalidOrderDates(filters);
  return <div>
    <div className="owner-toolbar flex flex-wrap items-end gap-ds-md px-ds-lg py-ds-lg">
      <div className="ds-field min-w-0 flex-1 basis-72">
        <label htmlFor="order-search" className="ds-field-label">Search bookings</label>
        <div className="relative">
          <Search size={18} strokeWidth={1.5} aria-hidden="true" className="pointer-events-none absolute left-0 top-1/2 ml-ds-md -translate-y-1/2 text-muted-foreground" />
          <input ref={search} id="order-search" type="search" value={filters.query} onChange={event => onChange({ query: event.target.value })} placeholder="Search client, order number, or venue…" className="ds-input min-h-12 w-full border-border bg-background pl-ds-2xl" />
        </div>
      </div>
      <button type="button" aria-expanded={open} aria-controls="orders-filter-panel" onClick={() => setOpen(value => !value)} className="ds-button ds-button-secondary min-h-12 gap-ds-sm border-border aria-expanded:bg-muted">
        <SlidersHorizontal size={16} aria-hidden="true" /><span>{count ? `Filters · ${count}` : "Filters"}</span><ChevronDown size={14} aria-hidden="true" data-open={open} className="data-[open=true]:rotate-180" />
      </button>
      <div className="ds-field grow sm:grow-0">
        <label htmlFor="orders-sort" className="ds-field-label">Sort orders</label>
        <select id="orders-sort" value={sort} onChange={event => onSort(event.target.value)} className="ds-input min-h-12 w-full border-border">
          <option value="newest">Newest requests</option><option value="event-asc">Event date: soonest</option><option value="event-desc">Event date: latest</option><option value="balance">Highest balance</option><option value="value">Highest order value</option><option value="client">Client: A–Z</option>
        </select>
      </div>
    </div>
    {open && <div id="orders-filter-panel" className="border-t border-border bg-muted/30 p-ds-lg">
      <div className="mb-ds-md flex items-center justify-between gap-ds-md"><h3 className="type-label">Refine your view</h3><button type="button" onClick={() => setOpen(false)} className="type-caption min-h-11 px-ds-sm text-muted-foreground underline underline-offset-4">Close filters</button></div>
      <div className="grid gap-ds-lg sm:grid-cols-2 xl:grid-cols-3">
        <div className="ds-field"><label htmlFor="orders-payment" className="ds-field-label">Payment state</label><select id="orders-payment" value={filters.payment} onChange={event => onChange({ payment: event.target.value })} className="ds-input min-h-12 w-full border-border"><option value="all">All payment states</option><option value="minimum">Minimum payment due</option><option value="balance">Balance remaining</option><option value="paid">Paid in full</option><option value="unpaid">No payment recorded</option></select></div>
        <div className="ds-field"><label htmlFor="orders-dates" className="ds-field-label">Event dates</label><select id="orders-dates" value={filters.dates} onChange={event => onChange({ dates: event.target.value })} className="ds-input min-h-12 w-full border-border"><option value="all">All event dates</option><option value="today">Today</option><option value="upcoming">Today & upcoming</option><option value="month">Next 30 days</option><option value="past">Past events</option><option value="custom">Custom date range</option></select></div>
        <div className="ds-field"><label htmlFor="orders-fulfillment" className="ds-field-label">Fulfillment</label><select id="orders-fulfillment" value={filters.fulfillment} onChange={event => onChange({ fulfillment: event.target.value })} className="ds-input min-h-12 w-full border-border"><option value="all">Delivery & pickup</option><option value="delivery">Delivery</option><option value="pickup">Pickup</option></select></div>
        {filters.dates === "custom" && <>
          <div className="ds-field"><label htmlFor="orders-from" className="ds-field-label">From date</label><input id="orders-from" type="date" value={filters.from} onChange={event => onChange({ from: event.target.value })} aria-invalid={dateError} aria-describedby={dateError ? "orders-range-error" : undefined} className="ds-input min-h-12 w-full border-border" /></div>
          <div className="ds-field"><label htmlFor="orders-to" className="ds-field-label">Through date</label><input id="orders-to" type="date" value={filters.to} min={filters.from || undefined} onChange={event => onChange({ to: event.target.value })} aria-invalid={dateError} aria-describedby={dateError ? "orders-range-error" : undefined} className="ds-input min-h-12 w-full border-border" /></div>
        </>}
      </div>
      <p className="type-caption mt-ds-md text-muted-foreground">Payment filters exclude cancelled orders. Event date ranges include both the start and end date.</p>
    </div>}
    {dateError && <p id="orders-range-error" role="alert" className="type-label border-t border-border bg-warning px-ds-lg py-ds-md text-warning-foreground">The end date must be on or after the start date. Correct the range to see results or export orders.</p>}
    {hasFilters && <div className="flex flex-wrap items-center gap-ds-sm border-t border-border px-ds-lg py-ds-sm">
      <span className="type-caption text-muted-foreground">Active view</span>
      {filters.focus !== "all" && <button type="button" onClick={() => onChange({ focus: "all" })} className="type-caption inline-flex min-h-11 items-center gap-ds-sm bg-accent px-ds-md text-accent-foreground"><span>{orderFocusLabels[filters.focus]}</span><X size={13} aria-hidden="true" /><span className="sr-only">Remove follow-up filter</span></button>}
      {filters.query.trim() && <button type="button" onClick={() => { onChange({ query: "" }); search.current?.focus(); }} className="type-caption inline-flex min-h-11 max-w-xs items-center gap-ds-sm bg-muted px-ds-md"><span className="truncate">{`Search: ${filters.query}`}</span><X size={13} className="shrink-0" aria-hidden="true" /><span className="sr-only">Remove search</span></button>}
      {filters.payment !== "all" && <button type="button" onClick={() => onChange({ payment: "all" })} className="type-caption inline-flex min-h-11 items-center gap-ds-sm bg-muted px-ds-md"><span>{orderPaymentLabels[filters.payment]}</span><X size={13} aria-hidden="true" /><span className="sr-only">Remove payment filter</span></button>}
      {filters.dates !== "all" && <button type="button" onClick={() => onChange({ dates: "all", from: "", to: "" })} className="type-caption inline-flex min-h-11 items-center gap-ds-sm bg-muted px-ds-md"><span>{filters.dates === "custom" ? `${filters.from || "Any start"} – ${filters.to || "Any end"}` : orderDateLabels[filters.dates]}</span><X size={13} aria-hidden="true" /><span className="sr-only">Remove date filter</span></button>}
      {filters.fulfillment !== "all" && <button type="button" onClick={() => onChange({ fulfillment: "all" })} className="type-caption inline-flex min-h-11 items-center gap-ds-sm bg-muted px-ds-md"><span>{filters.fulfillment === "pickup" ? "Pickup" : "Delivery"}</span><X size={13} aria-hidden="true" /><span className="sr-only">Remove fulfillment filter</span></button>}
      <button type="button" onClick={onReset} className="type-label ml-auto min-h-11 px-ds-sm underline underline-offset-4">Reset view</button>
    </div>}
  </div>;
}
