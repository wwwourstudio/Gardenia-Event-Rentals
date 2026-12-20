import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight, ChevronLeft, ChevronRight, ClipboardList, Search, X } from "lucide-react";
import { displayDate, money, useRentals } from "../../lib/rental-store";
import { TableScrollRegion } from "./TableScrollRegion";

export function BookingActivity({ onSelect }: { onSelect: (id: string) => void }) {
  const { orders } = useRentals();
  const [status, setStatus] = useState("All");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const real = orders.filter(order => !order.sample);
  const filtered = real.filter(order => (status === "All" || order.status === status) && `${order.customer} ${order.id} ${order.email} ${order.address}`.toLowerCase().includes(query.trim().toLowerCase())).sort((a, b) => sort === "event" ? a.date.localeCompare(b.date) : sort === "balance" ? (b.status === "Cancelled" ? 0 : Math.max(0, b.total - b.paid)) - (a.status === "Cancelled" ? 0 : Math.max(0, a.total - a.paid)) : b.created.localeCompare(a.created));
  const pageCount = Math.max(1, Math.ceil(filtered.length / 5));
  const currentPage = Math.min(page, pageCount);
  const visible = filtered.slice((currentPage - 1) * 5, currentPage * 5);
  const selectStatus = (value: string) => { setStatus(value); setPage(1); };
  const clear = () => { setStatus("All"); setQuery(""); setPage(1); };

  return <section aria-labelledby="bookings-title" className="min-w-0 border border-border bg-card">
    <div className="flex flex-wrap items-center justify-between gap-ds-md border-b border-border p-ds-lg lg:px-ds-xl"><div><h2 id="bookings-title" className="type-body font-bold">The booking desk</h2><p className="type-caption mt-ds-xs text-muted-foreground">Recent requests, confirmed plans, and every next step.</p></div><Link to="/dashboard/orders" className="type-label inline-flex min-h-11 items-center gap-ds-sm hover:underline">All bookings <ArrowUpRight size={16} aria-hidden="true" /></Link></div>
    <div className="flex flex-col gap-ds-md p-ds-lg lg:px-ds-xl">
      <div className="flex flex-wrap items-center gap-ds-sm">
        <div className="relative min-w-0 flex-1 basis-64"><Search size={17} className="pointer-events-none absolute left-0 top-1/2 ml-ds-md -translate-y-1/2 text-muted-foreground" aria-hidden="true" /><label htmlFor="overview-booking-search" className="sr-only">Search bookings by client, reference, email, or venue</label><input id="overview-booking-search" type="search" value={query} onChange={event => { setQuery(event.target.value); setPage(1); }} className="ds-input min-h-11 w-full border-border pl-ds-2xl" placeholder="Search client, reference, or venue…" /></div>
        <div className="ds-field flex-1 sm:flex-none"><label htmlFor="overview-booking-sort" className="sr-only">Sort bookings</label><select id="overview-booking-sort" value={sort} onChange={event => { setSort(event.target.value); setPage(1); }} className="ds-input min-h-11 border-border"><option value="newest">Newest requests</option><option value="event">Event date: earliest</option><option value="balance">Highest balance</option></select></div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-ds-sm">
        <div className="flex flex-wrap gap-ds-xs" role="group" aria-label="Filter bookings by status">
          <button type="button" aria-pressed={status === "All"} onClick={() => selectStatus("All")} className="ds-button ds-button-secondary min-h-11 gap-ds-sm border-border aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground">All <span className="type-caption tabular-nums">{real.length}</span></button>
          <button type="button" aria-pressed={status === "Pending"} onClick={() => selectStatus("Pending")} className="ds-button ds-button-secondary min-h-11 gap-ds-sm border-border aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground">Pending <span className="type-caption tabular-nums">{real.filter(order => order.status === "Pending").length}</span></button>
          <button type="button" aria-pressed={status === "Confirmed"} onClick={() => selectStatus("Confirmed")} className="ds-button ds-button-secondary min-h-11 gap-ds-sm border-border aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground">Confirmed <span className="type-caption tabular-nums">{real.filter(order => order.status === "Confirmed").length}</span></button>
        </div>
        {(query || status !== "All") && <button type="button" onClick={clear} className="type-caption inline-flex min-h-11 items-center gap-ds-xs text-muted-foreground hover:text-foreground hover:underline"><X size={14} aria-hidden="true" /> Clear filters</button>}
      </div>
    </div>
    {visible.length > 0 && <ul aria-label="Recent booking records" className="divide-y divide-border border-t border-border sm:hidden">
      {visible.map((order, index) => <li key={order.id} data-booking-id={order.id} className={`booking-card-${index} p-ds-md`}>
        <div className="flex flex-wrap items-start justify-between gap-ds-sm"><div className="min-w-0"><p className="type-caption text-muted-foreground">{order.id}</p><h3 className="type-label mt-ds-xs break-words">{order.customer}</h3></div><span data-status={order.status} className="type-caption bg-muted px-ds-sm py-ds-xs data-[status=Confirmed]:bg-success data-[status=Confirmed]:text-success-foreground data-[status=Pending]:bg-warning data-[status=Pending]:text-warning-foreground data-[status=Cancelled]:text-destructive">{order.status}</span></div>
        <dl className="mt-ds-md grid grid-cols-2 gap-ds-md">
          <div><dt className="type-caption text-muted-foreground">Event date</dt><dd className="type-label mt-ds-xs"><time dateTime={order.date}>{displayDate(order.date)}</time></dd></div>
          <div><dt className="type-caption text-muted-foreground">Fulfillment</dt><dd className="type-label mt-ds-xs">{order.eventDetails?.fulfillment === "pickup" ? "Pickup" : "Delivery"}</dd></div>
          <div><dt className="type-caption text-muted-foreground">Balance due</dt><dd className="type-body mt-ds-xs tabular-nums">{order.status === "Cancelled" ? "—" : money(Math.max(0, order.total - order.paid))}</dd></div>
          <div><dt className="type-caption text-muted-foreground">Booking total</dt><dd className="type-body mt-ds-xs tabular-nums">{money(order.total)}</dd></div>
        </dl>
        <button type="button" onClick={() => onSelect(order.id)} aria-label={`Review booking ${order.id} for ${order.customer}`} className="ds-button ds-button-secondary mt-ds-md w-full gap-ds-sm">Review booking<ArrowUpRight size={16} aria-hidden="true" /></button>
      </li>)}
    </ul>}
    <TableScrollRegion label="Recent booking records" className="hidden sm:block">
      <table className="w-full min-w-[640px] border-collapse text-left">
        <caption className="sr-only">Bookings across all dates. Select a client or view button to review the reservation.</caption>
        <thead><tr className="border-y border-border bg-muted/35"><th scope="col" className="type-caption px-ds-lg py-ds-md text-muted-foreground lg:pl-ds-xl">Booking / client</th><th scope="col" className="type-caption px-ds-md py-ds-md text-muted-foreground">Event date</th><th scope="col" className="type-caption px-ds-md py-ds-md text-muted-foreground">Status</th><th scope="col" className="type-caption px-ds-md py-ds-md text-right text-muted-foreground">Balance</th><th scope="col" className="px-ds-md py-ds-md"><span className="sr-only">Details</span></th></tr></thead>
        <tbody>{visible.map((order, index) => <tr key={order.id} className={`dashboard-booking-${index} border-b border-border last:border-b-0 hover:bg-secondary/40`}>
          <td className="max-w-72 px-ds-lg py-ds-md lg:pl-ds-xl"><button type="button" onClick={() => onSelect(order.id)} className="type-label min-h-11 text-left hover:underline focus-visible:outline-2 focus-visible:outline-ring">{order.customer}</button><p className="type-caption text-muted-foreground">{order.id}</p></td>
          <td className="px-ds-md py-ds-md"><time dateTime={order.date} className="type-label whitespace-nowrap">{displayDate(order.date)}</time><p className="type-caption mt-ds-xs text-muted-foreground">{order.eventDetails?.fulfillment === "pickup" ? "Pickup" : "Delivery"}</p></td>
          <td className="px-ds-md py-ds-md"><span data-status={order.status} className="type-caption inline-flex items-center gap-ds-xs whitespace-nowrap bg-muted px-ds-sm py-ds-xs data-[status=Confirmed]:bg-success data-[status=Confirmed]:text-success-foreground data-[status=Pending]:bg-warning data-[status=Pending]:text-warning-foreground data-[status=Cancelled]:text-destructive">{order.status}</span></td>
          <td className="px-ds-md py-ds-md text-right"><p className="type-label whitespace-nowrap tabular-nums">{order.status === "Cancelled" ? "—" : money(Math.max(0, order.total - order.paid))}</p><p className="type-caption mt-ds-xs whitespace-nowrap text-muted-foreground">{`${money(order.total)} total`}</p></td>
          <td className="px-ds-md py-ds-md"><button type="button" onClick={() => onSelect(order.id)} aria-label={`Review booking ${order.id} for ${order.customer}`} className="flex size-11 items-center justify-center border border-border hover:bg-secondary focus-visible:outline-2 focus-visible:outline-ring"><ArrowUpRight size={16} strokeWidth={1.5} /></button></td>
        </tr>)}</tbody>
      </table>
    </TableScrollRegion>
    {!filtered.length && <div className="flex min-h-72 flex-col items-center justify-center px-ds-lg py-ds-2xl text-center"><span className="flex size-14 items-center justify-center border border-border bg-secondary/50"><ClipboardList size={25} strokeWidth={1.2} className="text-muted-foreground" aria-hidden="true" /></span><h3 className="type-body mt-ds-lg font-bold">{real.length ? "No bookings match these filters" : "Your next event starts here"}</h3><p className="type-caption mt-ds-sm max-w-sm text-muted-foreground">{real.length ? "Try another client name, reference, or status. Your other booking records are still here." : "Rental requests submitted through this browser will appear here. Review the details, check stock, and record verified payments before confirming."}</p>{real.length ? <button type="button" onClick={clear} className="ds-button ds-button-secondary mt-ds-lg min-h-11 border-border">Reset filters</button> : <Link to="/rentals" className="ds-button ds-button-secondary mt-ds-lg min-h-11 gap-ds-sm border-border">Visit rental storefront <ArrowRight size={15} aria-hidden="true" /></Link>}</div>}
    <div className="flex flex-wrap items-center justify-between gap-ds-sm border-t border-border px-ds-lg py-ds-sm lg:px-ds-xl">
      <p className="type-caption text-muted-foreground" aria-live="polite">{filtered.length ? `${(currentPage - 1) * 5 + 1}–${Math.min(currentPage * 5, filtered.length)} of ${filtered.length} bookings · USD` : "0 bookings · All dates · USD"}</p>
      <div className="flex items-center gap-ds-sm"><button type="button" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)} aria-label="Previous page of bookings" className="ds-button ds-button-secondary size-11 border-border p-0"><ChevronLeft size={16} /></button><span className="type-caption tabular-nums text-muted-foreground">{`${currentPage} / ${pageCount}`}</span><button type="button" disabled={currentPage >= pageCount} onClick={() => setPage(currentPage + 1)} aria-label="Next page of bookings" className="ds-button ds-button-secondary size-11 border-border p-0"><ChevronRight size={16} /></button></div>
    </div>
  </section>;
}
