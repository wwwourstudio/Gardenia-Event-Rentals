import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight, CalendarDays, ChevronRight, ShieldCheck } from "lucide-react";
import { dateAfter, displayDate, money, type Order } from "../../lib/rental-store";
type Props = { orders: Order[]; onSelect: (id: string) => void; onUpcoming?: () => void };

export function OrdersDesk({ orders, onSelect, onUpcoming }: Props) {
  const next = orders.filter(order => order.status === "Confirmed" && order.date >= dateAfter(0)).sort((a, b) => a.date.localeCompare(b.date) || a.customer.localeCompare(b.customer)).slice(0, 3);
  return <aside aria-label="Upcoming events and booking guidance" className="grid content-start gap-ds-lg md:grid-cols-2 2xl:grid-cols-1">
    <section className="border border-border bg-card">
      <div className="flex items-center justify-between gap-ds-md border-b border-border p-ds-lg">
        <div><h2 className="type-body font-bold">On the horizon</h2><p className="type-caption mt-ds-xs text-muted-foreground">Your next confirmed occasions.</p></div>
        <CalendarDays size={20} strokeWidth={1.5} aria-hidden="true" className="shrink-0 text-muted-foreground" />
      </div>
      {next.length > 0 ? <ol className="divide-y divide-border px-ds-lg">{next.map((order, index) => {
        const date = new Date(`${order.date}T12:00:00`);
        return <li key={order.id} data-event-id={order.id} data-featured={index === 0} className="py-ds-lg">
          <div className="flex items-start gap-ds-md">
            <time dateTime={order.date} aria-label={displayDate(order.date)} className="flex size-14 shrink-0 flex-col items-center justify-center border border-border bg-secondary">
              <span className="type-caption uppercase text-muted-foreground">{date.toLocaleDateString("en-US", { month: "short" })}</span><span className="type-body font-bold tabular-nums">{date.getDate()}</span>
            </time>
            <div className="min-w-0 flex-1"><button type="button" onClick={() => onSelect(order.id)} className="type-label flex min-h-11 w-full items-center justify-between gap-ds-sm text-left hover:underline focus-visible:outline-2 focus-visible:outline-ring"><span className="break-words">{order.customer || "Unnamed client"}</span><ArrowUpRight size={16} aria-hidden="true" className="shrink-0 text-muted-foreground" /></button><p className="type-caption break-words text-muted-foreground">{order.address || "Venue to confirm"}</p></div>
          </div>
          <div className="mt-ds-md flex flex-wrap items-center justify-between gap-ds-sm"><span data-unscheduled={!order.logistics || order.logistics === "Unscheduled"} className="type-caption rounded-sm bg-muted px-ds-sm py-ds-xs text-muted-foreground data-[unscheduled=true]:bg-warning data-[unscheduled=true]:text-warning-foreground">{order.logistics || "Unscheduled"}</span><span className="type-caption tabular-nums text-muted-foreground">{`${money(Math.max(0, order.total - order.paid))} balance`}</span></div>
        </li>;
      })}</ol> : <div className="px-ds-lg py-ds-2xl text-center">
        <CalendarDays size={30} strokeWidth={1} aria-hidden="true" className="mx-auto text-muted-foreground" />
        <h3 className="type-label mt-ds-lg">The calendar is open</h3><p className="type-caption mx-auto mt-ds-sm max-w-xs text-muted-foreground">Once a booking is confirmed, its event date and fulfillment plan will appear here.</p>
      </div>}
      {onUpcoming && next.length > 0 ? <button type="button" onClick={onUpcoming} className="type-label flex min-h-12 w-full items-center justify-between gap-ds-sm border-t border-border px-ds-lg py-ds-md hover:bg-muted/40">View upcoming orders <ArrowRight size={16} aria-hidden="true" /></button> : <Link to="/dashboard/calendar" className="type-label flex min-h-12 items-center justify-between gap-ds-sm border-t border-border px-ds-lg py-ds-md hover:bg-muted/40">Open inventory calendar <ArrowUpRight size={16} aria-hidden="true" /></Link>}
    </section>
    <section className="border border-border bg-secondary/60 p-ds-lg">
      <p className="type-caption mb-ds-sm uppercase text-muted-foreground">The booking workflow</p><h2 className="type-body font-bold">Every detail, accounted for.</h2>
      <ol className="mt-ds-lg space-y-ds-lg">
        <li className="flex items-start gap-ds-md"><span aria-hidden="true" className="type-caption flex size-7 shrink-0 items-center justify-center rounded-full border border-border">01</span><div><h3 className="type-label">Review the request</h3><p className="type-caption mt-ds-xs text-muted-foreground">Check the date, rental quantities, venue, and current stock.</p></div></li>
        <li className="flex items-start gap-ds-md"><span aria-hidden="true" className="type-caption flex size-7 shrink-0 items-center justify-center rounded-full border border-border">02</span><div><h3 className="type-label">Verify the essentials</h3><p className="type-caption mt-ds-xs text-muted-foreground">Verify payment with your provider and approve delivery or pickup eligibility.</p></div></li>
        <li className="flex items-start gap-ds-md"><span aria-hidden="true" className="type-caption flex size-7 shrink-0 items-center justify-center rounded-full border border-border">03</span><div><h3 className="type-label">Confirm the occasion</h3><p className="type-caption mt-ds-xs text-muted-foreground">Open the order to confirm. Pending requests do not reserve inventory.</p></div></li>
      </ol>
      <Link to="/dashboard/settings" className="type-label mt-ds-lg flex min-h-11 items-center justify-between gap-ds-sm border-t border-border pt-ds-md hover:underline">Payment & delivery settings <ChevronRight size={16} aria-hidden="true" /></Link>
    </section>
    <p className="type-caption flex items-start gap-ds-sm text-muted-foreground md:col-span-2 2xl:col-span-1"><ShieldCheck size={16} aria-hidden="true" className="mt-ds-xs shrink-0" /><span>Recording a payment here does not charge a card, issue a refund, or verify a provider transaction.</span></p>
  </aside>;
}
