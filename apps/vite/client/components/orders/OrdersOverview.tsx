import { Banknote, CalendarDays, CircleDollarSign, Wallet } from "lucide-react";
import { dateAfter, money, type Order } from "../../lib/rental-store";

export function OrdersOverview({ orders }: { orders: Order[] }) {
  const booked = orders.filter(order => order.status === "Confirmed" || order.status === "Completed");
  const value = booked.reduce((sum, order) => sum + order.total, 0);
  const collected = orders.filter(order => order.status !== "Cancelled").reduce((sum, order) => sum + order.paid, 0);
  const balance = booked.reduce((sum, order) => sum + Math.max(0, order.total - order.paid), 0);
  const upcoming = orders.filter(order => order.status === "Confirmed" && order.date >= dateAfter(0));
  const thisMonth = upcoming.filter(order => order.date <= dateAfter(29)).length;
  return <section aria-labelledby="orders-snapshot-title">
    <div className="mb-ds-md flex flex-wrap items-center justify-between gap-ds-sm">
      <h2 id="orders-snapshot-title" className="type-label">At a glance</h2>
      <p className="type-caption text-muted-foreground">All-time records · USD · independent of filters</p>
    </div>
    <div className="mobile-metric-strip grid gap-ds-md sm:grid-cols-2 xl:grid-cols-4" role="region" aria-label="Order metrics">
      <div className="min-w-0 bg-primary p-ds-lg text-primary-foreground xl:p-ds-xl">
        <div className="flex items-center justify-between gap-ds-md"><h3 className="type-label text-primary-foreground/80">Booked value</h3><Banknote size={19} strokeWidth={1.5} aria-hidden="true" className="text-primary-foreground/70" /></div>
        <p className="type-heading mt-ds-lg break-words font-body text-body font-bold tabular-nums sm:text-heading sm:font-normal">{money(value)}</p>
        <p className="type-caption mt-ds-lg text-primary-foreground/70">{`${booked.length} confirmed & completed ${booked.length === 1 ? "order" : "orders"}`}</p>
      </div>
      <div className="min-w-0 border border-border bg-card p-ds-lg xl:p-ds-xl">
        <div className="flex items-center justify-between gap-ds-md"><h3 className="type-label text-muted-foreground">Recorded payments</h3><CircleDollarSign size={19} strokeWidth={1.5} aria-hidden="true" className="text-muted-foreground" /></div>
        <p className="type-heading mt-ds-lg break-words font-body text-body font-bold tabular-nums sm:text-heading sm:font-normal">{money(collected)}</p>
        <p className="type-caption mt-ds-lg text-muted-foreground">Non-cancelled orders · not net payouts</p>
      </div>
      <div className="min-w-0 border border-border bg-card p-ds-lg xl:p-ds-xl">
        <div className="flex items-center justify-between gap-ds-md"><h3 className="type-label text-muted-foreground">Outstanding balance</h3><Wallet size={19} strokeWidth={1.5} aria-hidden="true" className="text-muted-foreground" /></div>
        <p className="type-heading mt-ds-lg break-words font-body text-body font-bold tabular-nums sm:text-heading sm:font-normal">{money(balance)}</p>
        <p className="type-caption mt-ds-lg text-muted-foreground">Confirmed & completed orders only</p>
      </div>
      <div className="min-w-0 border border-border bg-card p-ds-lg xl:p-ds-xl">
        <div className="flex items-center justify-between gap-ds-md"><h3 className="type-label text-muted-foreground">Upcoming events</h3><CalendarDays size={19} strokeWidth={1.5} aria-hidden="true" className="text-muted-foreground" /></div>
        <p className="type-heading mt-ds-lg font-body text-body font-bold tabular-nums sm:text-heading sm:font-normal">{upcoming.length}</p>
        <p className="type-caption mt-ds-lg text-muted-foreground">{`${thisMonth} in the next 30 days · confirmed only`}</p>
      </div>
    </div>
  </section>;
}
