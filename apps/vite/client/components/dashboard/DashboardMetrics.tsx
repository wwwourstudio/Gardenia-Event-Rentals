import { Link } from "react-router-dom";
import { ArrowUpRight, CalendarDays, CircleDollarSign, Wallet, WalletCards } from "lucide-react";
import { dateAfter, money, useRentals } from "../../lib/rental-store";

export function DashboardMetrics({ days }: { days: number }) {
  const { orders } = useRentals();
  const today = dateAfter(0);
  const period = orders.filter(order => !order.sample && order.created.slice(0, 10) >= dateAfter(1 - days) && order.created.slice(0, 10) <= today);
  const booked = period.filter(order => order.status === "Confirmed" || order.status === "Completed");
  const gross = booked.reduce((sum, order) => sum + order.total, 0);
  const paid = period.filter(order => order.status !== "Cancelled").reduce((sum, order) => sum + order.paid, 0);
  const balance = booked.reduce((sum, order) => sum + Math.max(0, order.total - order.paid), 0);
  const unpaid = booked.filter(order => order.total > order.paid).length;
  const upcoming = orders.filter(order => !order.sample && order.status === "Confirmed" && order.date >= today);
  const soon = upcoming.filter(order => order.date <= dateAfter(6)).length;

  return <div className="mobile-metric-strip grid gap-px overflow-hidden border border-border bg-border sm:grid-cols-2 2xl:grid-cols-4" role="region" aria-label="Business summary">
    <article className="flex min-w-0 flex-col bg-primary p-ds-lg text-primary-foreground lg:p-ds-xl">
      <div className="flex items-center justify-between gap-ds-sm"><h3 className="type-label text-primary-foreground/80">Gross bookings</h3><CircleDollarSign size={19} strokeWidth={1.5} className="text-primary-foreground/60" aria-hidden="true" /></div>
      <p className="owner-metric mt-ds-lg break-words tabular-nums">{money(gross)}</p>
      <p className="type-caption mt-ds-lg text-primary-foreground/70">{`${booked.length} confirmed or completed ${booked.length === 1 ? "booking" : "bookings"}`}</p>
    </article>
    <article className="flex min-w-0 flex-col bg-card p-ds-lg lg:p-ds-xl">
      <div className="flex items-center justify-between gap-ds-sm"><h3 className="type-label text-muted-foreground">Payments recorded</h3><Wallet size={19} strokeWidth={1.5} className="text-muted-foreground" aria-hidden="true" /></div>
      <p className="owner-metric mt-ds-lg break-words tabular-nums">{money(paid)}</p>
      <p className="type-caption mt-ds-lg text-muted-foreground">Owner-recorded · Excludes cancelled bookings</p>
    </article>
    <article className="flex min-w-0 flex-col bg-card p-ds-lg lg:p-ds-xl">
      <div className="flex items-center justify-between gap-ds-sm"><h3 className="type-label text-muted-foreground">Open balances</h3><WalletCards size={19} strokeWidth={1.5} className="text-muted-foreground" aria-hidden="true" /></div>
      <p className="owner-metric mt-ds-lg break-words tabular-nums">{money(balance)}</p>
      <Link to="/dashboard/orders" className="type-caption mt-ds-sm inline-flex min-h-11 items-center justify-between gap-ds-sm text-muted-foreground hover:text-foreground hover:underline"><span>{`${unpaid} ${unpaid === 1 ? "booking" : "bookings"} with a balance`}</span><ArrowUpRight size={14} className="shrink-0" aria-hidden="true" /></Link>
    </article>
    <article className="flex min-w-0 flex-col bg-card p-ds-lg lg:p-ds-xl">
      <div className="flex items-center justify-between gap-ds-sm"><h3 className="type-label text-muted-foreground">Upcoming events</h3><CalendarDays size={19} strokeWidth={1.5} className="text-muted-foreground" aria-hidden="true" /></div>
      <p className="owner-metric mt-ds-lg tabular-nums">{upcoming.length}</p>
      <Link to="/dashboard/calendar" className="type-caption mt-ds-sm inline-flex min-h-11 items-center justify-between gap-ds-sm text-muted-foreground hover:text-foreground hover:underline"><span>{`${soon} in the next 7 days · All future dates`}</span><ArrowUpRight size={14} className="shrink-0" aria-hidden="true" /></Link>
    </article>
  </div>;
}
