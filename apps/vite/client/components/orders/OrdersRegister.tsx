import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight, CalendarDays, Check, ChevronLeft, ChevronRight, CircleAlert, Download, Package, SearchX, ShoppingBag, X } from "lucide-react";
import { displayDate, money, type Order } from "../../lib/rental-store";
import { TableScrollRegion } from "../dashboard/TableScrollRegion";

type Props = {
  orders: Order[];
  total: number;
  hasRecords: boolean;
  hasFilters: boolean;
  dateError: boolean;
  page: number;
  pageSize: number;
  selectedIds: Set<string>;
  conflicts: Map<string, string>;
  onToggle: (id: string) => void;
  onTogglePage: () => void;
  onClearSelection: () => void;
  onExportSelection: () => void;
  onPage: (page: number) => void;
  onPageSize: (size: number) => void;
  onSelect: (id: string) => void;
  onReset: () => void;
};

export function OrdersRegister({ orders, total, hasRecords, hasFilters, dateError, page, pageSize, selectedIds, conflicts, onToggle, onTogglePage, onClearSelection, onExportSelection, onPage, onPageSize, onSelect, onReset }: Props) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const selectPage = useRef<HTMLInputElement>(null);
  const allSelected = orders.length > 0 && orders.every(order => selectedIds.has(order.id));
  const someSelected = orders.some(order => selectedIds.has(order.id));
  useEffect(() => { if (selectPage.current) selectPage.current.indeterminate = someSelected && !allSelected; }, [someSelected, allSelected]);

  return <>
    {selectedIds.size > 0 && <div className="flex flex-wrap items-center justify-between gap-ds-md border-t border-border bg-accent px-ds-lg py-ds-sm text-accent-foreground">
      <p role="status" className="type-label">{`${selectedIds.size} ${selectedIds.size === 1 ? "order" : "orders"} selected`}</p>
      <div className="flex items-center gap-ds-md"><button type="button" onClick={onExportSelection} className="ds-button ds-button-secondary min-h-11 gap-ds-sm border-accent-foreground/30 text-accent-foreground"><Download size={15} aria-hidden="true" />Export selected</button><button type="button" onClick={onClearSelection} className="flex size-11 items-center justify-center focus-visible:outline-2 focus-visible:outline-ring" aria-label="Clear order selection"><X size={17} aria-hidden="true" /></button></div>
    </div>}
    {!orders.length ? <div className="border-t border-border">
      <div aria-hidden="true" className="hidden grid-cols-5 gap-ds-lg border-b border-border bg-muted/30 px-ds-lg py-ds-md md:grid"><span className="type-caption text-muted-foreground">Order & client</span><span className="type-caption text-muted-foreground">Event details</span><span className="type-caption text-muted-foreground">Booking status</span><span className="type-caption text-right text-muted-foreground">Order total</span><span className="type-caption text-right text-muted-foreground">Balance due</span></div>
      <div className="flex min-h-[420px] flex-col items-center justify-center bg-muted/10 px-ds-lg py-ds-2xl text-center">
        <div className="flex size-16 items-center justify-center border border-border bg-card">{hasFilters || hasRecords ? <SearchX size={27} strokeWidth={1.2} aria-hidden="true" /> : <ShoppingBag size={27} strokeWidth={1.2} aria-hidden="true" />}</div>
        <h3 className="type-body mt-ds-lg font-bold">{dateError ? "Let’s correct the date range" : hasFilters || hasRecords ? "No orders in this view" : "No booking records on this device yet"}</h3>
        <p className="type-body mt-ds-sm max-w-md text-muted-foreground">{dateError ? "The end date is before the start date. Open Filters to update the range, or reset your view." : hasFilters || hasRecords ? "Try a different client name, expand your event dates, or clear the filters to see all orders." : "Start in the quote desk to review inquiries. A quote is not a booking; confirm the details and follow your studio’s booking process before recording an order."}</p>
        {hasFilters || hasRecords ? <button type="button" onClick={onReset} className="ds-button ds-button-secondary mt-ds-lg min-h-12 gap-ds-sm">Reset view <ArrowRight size={16} aria-hidden="true" /></button> : <div className="mt-ds-lg flex flex-wrap justify-center gap-ds-sm"><Link to="/dashboard/quotes" className="ds-button ds-button-primary min-h-12 gap-ds-sm">Open quote desk<ArrowUpRight size={16} aria-hidden="true" /></Link><Link to="/dashboard/products" className="ds-button ds-button-secondary min-h-12 border-border">Manage inventory</Link><Link to="/rentals" className="type-label inline-flex min-h-12 items-center underline underline-offset-4">View rental collection</Link></div>}
        {!hasRecords && !hasFilters && <p className="type-caption mt-ds-lg text-muted-foreground">Your real bookings only. No sample orders or simulated payments.</p>}
      </div>
    </div> : <>
      <TableScrollRegion label="Orders register" className="owner-orders-table hidden border-t border-border lg:block">
        <table className="w-full min-w-[960px] border-collapse text-left">
          <caption className="sr-only">Rental orders, clients, event details, inventory checks, recorded payments, and balances in US dollars</caption>
          <thead><tr className="border-b border-border bg-muted/30">
            <th scope="col" className="pl-ds-md"><label className="flex size-11 items-center justify-center"><input ref={selectPage} type="checkbox" checked={allSelected} aria-checked={someSelected && !allSelected ? "mixed" : allSelected} onChange={onTogglePage} className="size-4 accent-primary" /><span className="sr-only">Select all orders on this page</span></label></th>
            <th scope="col" className="type-caption whitespace-nowrap px-ds-md py-ds-md text-muted-foreground">Order & client</th>
            <th scope="col" className="type-caption whitespace-nowrap px-ds-md py-ds-md text-muted-foreground">Event details</th>
            <th scope="col" className="type-caption whitespace-nowrap px-ds-md py-ds-md text-muted-foreground">Booking status</th>
            <th scope="col" className="type-caption whitespace-nowrap px-ds-md py-ds-md text-right text-muted-foreground">Order total</th>
            <th scope="col" className="type-caption whitespace-nowrap px-ds-md py-ds-md text-right text-muted-foreground">Balance due</th>
            <th scope="col" className="px-ds-md"><span className="sr-only">Review order</span></th>
          </tr></thead>
          <tbody>{orders.map((order, index) => {
            const balance = Math.max(0, order.total - order.paid);
            const minimum = Math.max(0, order.deposit - order.paid);
            const pieces = order.lines.reduce((sum, line) => sum + line.quantity, 0);
            const issue = conflicts.get(order.id);
            return <tr key={order.id} data-order-id={order.id} data-selected={selectedIds.has(order.id)} className={`order-register-row-${index} border-b border-border last:border-b-0 hover:bg-secondary/40 focus-within:bg-secondary/40 data-[selected=true]:bg-accent/60`}>
              <td className="pl-ds-md align-top pt-ds-lg"><label className="flex size-11 items-center justify-center"><input type="checkbox" checked={selectedIds.has(order.id)} onChange={() => onToggle(order.id)} className="size-4 accent-primary" /><span className="sr-only">{`Select order ${order.id} for ${order.customer}`}</span></label></td>
              <td className="px-ds-md py-ds-lg align-top">
                <p className="type-caption tabular-nums text-muted-foreground">{order.id}</p>
                <button type="button" onClick={() => onSelect(order.id)} className="type-label block min-h-11 max-w-56 text-left underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring">{order.customer || "Unnamed client"}</button>
                {order.email ? <a href={`mailto:${encodeURIComponent(order.email.trim())}`} className="type-caption block max-w-48 truncate text-muted-foreground hover:text-foreground hover:underline" title={order.email}>{order.email}</a> : <span className="type-caption block max-w-48 truncate text-muted-foreground">Email not provided</span>}
                <p className="type-caption mt-ds-sm flex items-center gap-ds-xs text-muted-foreground"><Package size={13} strokeWidth={1.5} aria-hidden="true" /><span>{`${pieces} ${pieces === 1 ? "piece" : "pieces"}`}</span></p>
              </td>
              <td className="px-ds-md py-ds-lg align-top">
                <p className="type-label flex items-center gap-ds-sm whitespace-nowrap"><CalendarDays size={14} strokeWidth={1.5} aria-hidden="true" /><time dateTime={order.date}>{displayDate(order.date)}</time></p>
                <p className="type-caption mt-ds-sm max-w-52 truncate text-muted-foreground" title={order.address}>{order.address || "Venue to confirm"}</p>
                <p className="type-caption mt-ds-sm text-muted-foreground">{order.eventDetails?.fulfillment === "pickup" ? "Pickup" : order.eventDetails?.fulfillment === "delivery" ? "Delivery" : "Fulfillment to confirm"}</p>
                <p data-unscheduled={order.status === "Confirmed" && (!order.logistics || order.logistics === "Unscheduled")} className="type-caption mt-ds-xs text-muted-foreground data-[unscheduled=true]:text-warning-foreground">{order.logistics || "Unscheduled"}</p>
              </td>
              <td className="px-ds-md py-ds-lg align-top">
                <span data-status={order.status} className="type-caption inline-flex items-center gap-ds-sm whitespace-nowrap rounded-sm bg-muted px-ds-sm py-ds-xs text-muted-foreground data-[status=Pending]:bg-warning data-[status=Pending]:text-warning-foreground data-[status=Confirmed]:bg-success data-[status=Confirmed]:text-success-foreground data-[status=Cancelled]:text-destructive"><span aria-hidden="true" className="size-1 rounded-full bg-current" /><span>{order.status}</span></span>
                {(order.status === "Pending" || order.status === "Confirmed") && <button type="button" onClick={() => onSelect(order.id)} title={issue || "Current stock covers this order. Pending requests do not hold inventory."} aria-label={issue ? `Review inventory issue: ${issue}` : `Review ${order.id}. Stock currently available; confirmation rechecks inventory.`} data-issue={!!issue} className="type-caption mt-ds-sm flex min-h-11 items-center gap-ds-xs text-muted-foreground underline-offset-4 hover:underline data-[issue=true]:text-destructive">{issue ? <CircleAlert size={13} aria-hidden="true" /> : <Check size={13} aria-hidden="true" />}<span>{issue ? "Inventory conflict" : "Stock available"}</span></button>}
                {order.status === "Pending" && <p className="type-caption mt-ds-xs text-muted-foreground">Inventory not held</p>}
              </td>
              <td className="px-ds-md py-ds-lg text-right align-top"><p className="type-label whitespace-nowrap tabular-nums">{money(order.total)}</p><p className="type-caption mt-ds-sm whitespace-nowrap tabular-nums text-muted-foreground">{`${money(order.paid)} recorded`}</p></td>
              <td className="px-ds-md py-ds-lg text-right align-top"><p className="type-label whitespace-nowrap tabular-nums">{order.status === "Cancelled" ? "—" : money(balance)}</p><p data-due={minimum > 0.005 && order.status !== "Cancelled"} className="type-caption mt-ds-sm max-w-40 text-muted-foreground data-[due=true]:text-warning-foreground">{order.status === "Cancelled" ? "Excluded from balances" : balance <= 0.005 ? "Paid in full" : minimum > 0.005 ? `${money(minimum)} minimum due` : "Minimum payment met"}</p></td>
              <td className="px-ds-md py-ds-lg align-top"><button type="button" onClick={() => onSelect(order.id)} aria-label={`Review order ${order.id} for ${order.customer}`} className="flex size-11 items-center justify-center border border-border bg-card hover:border-primary hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"><ArrowUpRight size={17} strokeWidth={1.5} aria-hidden="true" /></button></td>
            </tr>;
          })}</tbody>
        </table>
      </TableScrollRegion>
      <ul className="owner-orders-cards divide-y divide-border border-t border-border lg:hidden">{orders.map((order, index) => {
        const balance = Math.max(0, order.total - order.paid);
        const minimum = Math.max(0, order.deposit - order.paid);
        return <li key={order.id} data-order-id={order.id} data-selected={selectedIds.has(order.id)} className={`order-mobile-row-${index} p-ds-lg data-[selected=true]:bg-accent/60`}>
          <div className="flex items-start justify-between gap-ds-sm"><div className="min-w-0"><p className="type-caption text-muted-foreground">{order.id}</p><button type="button" onClick={() => onSelect(order.id)} className="type-body min-h-11 text-left font-bold underline-offset-4 hover:underline">{order.customer || "Unnamed client"}</button></div><label className="flex size-11 shrink-0 items-center justify-center"><input type="checkbox" checked={selectedIds.has(order.id)} onChange={() => onToggle(order.id)} className="size-4 accent-primary" /><span className="sr-only">{`Select order ${order.id}`}</span></label></div>
          <span data-status={order.status} className="type-caption inline-flex rounded-sm bg-muted px-ds-sm py-ds-xs text-muted-foreground data-[status=Pending]:bg-warning data-[status=Pending]:text-warning-foreground data-[status=Confirmed]:bg-success data-[status=Confirmed]:text-success-foreground data-[status=Cancelled]:text-destructive">{order.status}</span>
          <p className="type-label mt-ds-md flex items-center gap-ds-sm"><CalendarDays size={15} aria-hidden="true" /><time dateTime={order.date}>{displayDate(order.date)}</time></p>
          <p className="type-caption mt-ds-xs break-words text-muted-foreground">{order.address || "Venue to confirm"}</p>{order.email ? <a href={`mailto:${encodeURIComponent(order.email.trim())}`} className="type-caption mt-ds-sm inline-flex min-h-11 items-center break-all underline underline-offset-4">{order.email}</a> : <p className="type-caption mt-ds-sm text-muted-foreground">Email not provided</p>}
          <p className="type-caption mt-ds-sm text-muted-foreground">{`${order.eventDetails?.fulfillment === "pickup" ? "Pickup" : order.eventDetails?.fulfillment === "delivery" ? "Delivery" : "Fulfillment to confirm"} · ${order.logistics || "Unscheduled"}`}</p>
          {conflicts.has(order.id) && <p className="type-caption mt-ds-sm flex items-start gap-ds-sm text-destructive"><CircleAlert size={14} aria-hidden="true" className="mt-ds-xs shrink-0" /><span>{conflicts.get(order.id)}</span></p>}
          <dl className="mt-ds-md grid grid-cols-2 gap-ds-md border-t border-border pt-ds-md"><div><dt className="type-caption text-muted-foreground">Order total</dt><dd className="type-label mt-ds-xs tabular-nums">{money(order.total)}</dd><dd className="type-caption mt-ds-xs text-muted-foreground">{`${money(order.paid)} recorded`}</dd></div><div className="text-right"><dt className="type-caption text-muted-foreground">Balance due</dt><dd className="type-label mt-ds-xs tabular-nums">{order.status === "Cancelled" ? "—" : money(balance)}</dd><dd className="type-caption mt-ds-xs text-muted-foreground">{order.status === "Cancelled" ? "Cancelled order" : minimum > 0.005 ? `${money(minimum)} minimum due` : balance <= 0.005 ? "Paid in full" : "Minimum met"}</dd></div></dl>
          <button type="button" onClick={() => onSelect(order.id)} className="ds-button ds-button-secondary mt-ds-lg min-h-12 w-full gap-ds-sm border-border">Review order <ArrowUpRight size={16} aria-hidden="true" /></button>
        </li>;
      })}</ul>
    </>}
    <div className="flex flex-wrap items-center justify-between gap-ds-md border-t border-border px-ds-lg py-ds-md">
      <p className="type-caption text-muted-foreground" role="status">{total ? `Showing ${(page - 1) * pageSize + 1}–${Math.min(page * pageSize, total)} of ${total} orders` : "0 orders in this view"}</p>
      <div className="flex flex-wrap items-center gap-ds-sm">
        <label htmlFor="orders-page-size" className="type-caption text-muted-foreground">Rows per page</label><select id="orders-page-size" value={pageSize} onChange={event => onPageSize(Number(event.target.value))} className="ds-input min-h-11 border-border"><option value={10}>10</option><option value={25}>25</option><option value={50}>50</option></select>
        <span className="type-caption px-ds-sm text-muted-foreground">{`${page} of ${pages}`}</span>
        <button type="button" disabled={page <= 1} onClick={() => onPage(page - 1)} className="flex size-11 items-center justify-center border border-border hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-40" aria-label="Previous page"><ChevronLeft size={16} aria-hidden="true" /></button><button type="button" disabled={page >= pages} onClick={() => onPage(page + 1)} className="flex size-11 items-center justify-center border border-border hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-40" aria-label="Next page"><ChevronRight size={16} aria-hidden="true" /></button>
      </div>
    </div>
  </>;
}
