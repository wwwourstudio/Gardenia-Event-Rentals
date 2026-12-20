import { Link } from "react-router-dom";
import { ArrowRight, CheckCircle2, ChevronRight, ClipboardCheck, PackageCheck, Truck } from "lucide-react";
import { dateAfter, useRentals } from "../../lib/rental-store";
import { hasUnreturnedGoods } from "../../lib/inventory-allocation";
import { orderStockIssue } from "../../lib/order-workspace";

export function DashboardPriorities({ onSelect }: { onSelect: (id: string) => void }) {
  const { orders, products, blocks } = useRentals();
  const real = orders.filter(order => !order.sample);
  const pending = real.filter(order => order.status === "Pending").sort((a, b) => a.created.localeCompare(b.created));
  const upcoming = real.filter(order => order.status === "Confirmed" && order.date >= dateAfter(0));
  const unscheduled = upcoming.filter(order => !order.logistics || order.logistics === "Unscheduled").sort((a, b) => a.date.localeCompare(b.date));
  const conflicts = upcoming.filter(order => !!orderStockIssue(order, orders, products, blocks));
  const outstanding = real.filter(order => hasUnreturnedGoods(order) && order.date < dateAfter(0)).sort((a, b) => a.date.localeCompare(b.date));
  const affected = new Set([...pending, ...unscheduled, ...conflicts, ...outstanding].map(order => order.id)).size;

  return <section aria-labelledby="dashboard-focus-title" className="border border-border bg-card">
    <div className="flex flex-wrap items-center justify-between gap-ds-sm border-b border-border px-ds-lg py-ds-md">
      <div className="flex items-center gap-ds-sm"><h2 id="dashboard-focus-title" className="type-body font-bold">Today’s focus</h2><span data-clear={affected === 0} className="type-caption bg-warning px-ds-sm py-ds-xs text-warning-foreground data-[clear=true]:bg-success data-[clear=true]:text-success-foreground">{affected ? `${affected} ${affected === 1 ? "booking needs" : "bookings need"} attention` : "No booking actions waiting"}</span></div>
      <Link to="/dashboard/orders" className="type-caption inline-flex min-h-11 items-center gap-ds-sm text-muted-foreground hover:text-foreground hover:underline">Manage bookings <ArrowRight size={14} aria-hidden="true" /></Link>
    </div>
    <div className="grid lg:grid-cols-3">
      <button type="button" onClick={() => pending[0] && onSelect(pending[0].id)} disabled={!pending.length} className="group flex min-w-0 items-center gap-ds-md border-b border-border p-ds-lg text-left hover:bg-secondary/50 focus-visible:outline-2 focus-visible:outline-ring disabled:cursor-default disabled:hover:bg-card lg:border-b-0 lg:border-r">
        <ClipboardCheck size={22} strokeWidth={1.4} className="shrink-0 text-muted-foreground" aria-hidden="true" />
        <div className="min-w-0 flex-1"><span className="type-label block">Requests to review</span><span className="type-caption mt-ds-xs block text-muted-foreground">{pending.length ? "Open the oldest pending request" : "New requests will appear here"}</span></div>
        <span className="type-body font-bold tabular-nums">{pending.length}</span>{pending.length > 0 ? <ChevronRight size={15} aria-hidden="true" /> : <CheckCircle2 size={16} className="text-muted-foreground" aria-hidden="true" />}
      </button>
      <Link to="/dashboard/calendar" className="flex min-w-0 items-center gap-ds-md border-b border-border p-ds-lg hover:bg-secondary/50 focus-visible:outline-2 focus-visible:outline-ring lg:border-b-0 lg:border-r">
        <PackageCheck size={22} strokeWidth={1.4} className="shrink-0 text-muted-foreground" aria-hidden="true" />
        <div className="min-w-0 flex-1"><span className="type-label block">Inventory conflicts</span><span className="type-caption mt-ds-xs block text-muted-foreground">{conflicts.length ? "Resolve stock overlaps in the calendar" : "No conflicts in confirmed events"}</span></div>
        <span data-alert={conflicts.length > 0} className="type-body font-bold tabular-nums data-[alert=true]:text-destructive">{conflicts.length}</span><ChevronRight size={15} className="text-muted-foreground" aria-hidden="true" />
      </Link>
      <Link to="/dashboard/calendar" className="flex min-w-0 items-center gap-ds-md p-ds-lg hover:bg-secondary/50 focus-visible:outline-2 focus-visible:outline-ring">
        <Truck size={22} strokeWidth={1.4} className="shrink-0 text-muted-foreground" aria-hidden="true" />
        <div className="min-w-0 flex-1"><span className="type-label block">Logistics to arrange</span><span className="type-caption mt-ds-xs block text-muted-foreground">{unscheduled.length ? "Schedule delivery or pickup" : "No unscheduled confirmed events"}</span></div>
        <span className="type-body font-bold tabular-nums">{unscheduled.length}</span><ChevronRight size={15} className="text-muted-foreground" aria-hidden="true" />
      </Link>
    </div>
    {!!outstanding.length && <div className="flex flex-wrap items-center justify-between gap-ds-md border-t border-border bg-warning p-ds-lg"><p className="type-body text-warning-foreground">{`${outstanding.length} past-event records still show goods out. Those units remain unavailable until their physical return is recorded; inspect damage separately.`}</p><button type="button" onClick={() => onSelect(outstanding[0].id)} className="ds-button ds-button-secondary">Review unreturned goods</button></div>}
  </section>;
}
