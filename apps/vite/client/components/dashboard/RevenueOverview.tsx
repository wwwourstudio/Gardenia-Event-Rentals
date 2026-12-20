import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, BarChart3, ChevronDown, Info } from "lucide-react";
import { dateAfter, money, useRentals } from "../../lib/rental-store";

export function RevenueOverview({ days }: { days: number }) {
  const { orders } = useRentals();
  const [metric, setMetric] = useState<"booked" | "paid">("booked");
  const [selectedBucket, setSelectedBucket] = useState<number | null>(null);
  const count = days === 7 ? 7 : 6;
  const start = new Date(`${dateAfter(1 - days)}T12:00:00`);
  const dateKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  const eligible = orders.filter(order => !order.sample && (metric === "booked" ? order.status === "Confirmed" || order.status === "Completed" : order.status !== "Cancelled"));
  const buckets = Array.from({ length: count }, (_, index) => {
    const from = new Date(start); from.setDate(start.getDate() + Math.floor(index * days / count));
    const to = new Date(start); to.setDate(start.getDate() + Math.floor((index + 1) * days / count) - 1);
    const matching = eligible.filter(order => order.created.slice(0, 10) >= dateKey(from) && order.created.slice(0, 10) <= dateKey(to));
    return { from, to, value: matching.reduce((sum, order) => sum + (metric === "booked" ? order.total : order.paid), 0), className: `performance-bucket-${index}` };
  });
  const total = buckets.reduce((sum, bucket) => sum + bucket.value, 0);
  const previous = eligible.filter(order => order.created.slice(0, 10) >= dateAfter(1 - days * 2) && order.created.slice(0, 10) <= dateAfter(-days)).reduce((sum, order) => sum + (metric === "booked" ? order.total : order.paid), 0);
  const change = previous > 0 ? (total - previous) / previous * 100 : null;
  const max = Math.max(...buckets.map(bucket => bucket.value), 1);
  const magnitude = Math.pow(10, Math.floor(Math.log10(max)));
  const ceiling = Math.ceil(max / magnitude) * magnitude;
  const activeBucket = selectedBucket === null ? null : buckets[selectedBucket];
  const compactMoney = (value: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", notation: "compact", maximumFractionDigits: 1 }).format(value);
  const bucketLabel = (from: Date, to: Date) => from.toLocaleDateString("en-US", { month: "short", day: "numeric" }) + (dateKey(from) === dateKey(to) ? "" : ` – ${to.toLocaleDateString("en-US", { month: "short", day: "numeric" })}`);

  return <section aria-labelledby="performance-chart-title" className="min-w-0 border border-border bg-card">
    <div className="flex flex-wrap items-start justify-between gap-ds-md border-b border-border p-ds-lg lg:px-ds-xl">
      <div><h2 id="performance-chart-title" className="type-body font-bold">Booking performance</h2><p className="type-caption mt-ds-xs text-muted-foreground">Compare booking value and recorded payments.</p></div>
      <div className="flex gap-ds-xs" role="group" aria-label="Performance metric">
        <button type="button" aria-pressed={metric === "booked"} onClick={() => { setMetric("booked"); setSelectedBucket(null); }} className="ds-button ds-button-secondary min-h-11 border-border aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground">Bookings</button>
        <button type="button" aria-pressed={metric === "paid"} onClick={() => { setMetric("paid"); setSelectedBucket(null); }} className="ds-button ds-button-secondary min-h-11 border-border aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground">Payments</button>
      </div>
    </div>
    <div className="p-ds-lg lg:p-ds-xl">
      <div className="flex flex-wrap items-center justify-between gap-ds-lg">
        <div><p className="type-caption text-muted-foreground">{metric === "booked" ? "Confirmed & completed booking value" : "Payments against this period’s bookings"}</p><p className="type-heading mt-ds-sm break-words font-body tabular-nums">{money(total)}</p></div>
        <div className="sm:text-right"><p data-direction={change === null ? "none" : change < 0 ? "down" : "up"} className="type-label tabular-nums data-[direction=up]:text-success-foreground">{change === null ? "No prior-period value" : `${change > 0 ? "+" : ""}${change.toFixed(1)}%`}</p><p className="type-caption mt-ds-xs text-muted-foreground">{`vs. the previous ${days} days${previous > 0 ? ` · ${money(previous)}` : ""}`}</p></div>
      </div>

      <div className="mt-ds-xl grid grid-cols-[auto_minmax(0,1fr)] gap-ds-md">
        <div className="flex h-56 flex-col justify-between pb-ds-xs" aria-hidden="true"><span className="type-caption text-muted-foreground">{total > 0 ? compactMoney(ceiling) : "—"}</span><span className="type-caption text-muted-foreground">{total > 0 ? compactMoney(ceiling / 2) : "—"}</span><span className="type-caption text-muted-foreground">$0</span></div>
        <div className="min-w-0">
          <div className="relative h-56 border-b border-border">
            <div className="pointer-events-none absolute inset-0 flex flex-col justify-between pb-ds-xs" aria-hidden="true"><div className="border-t border-dashed border-border" /><div className="border-t border-dashed border-border" /><div /></div>
            {total > 0 ? <div className="relative z-10 grid h-full grid-flow-col auto-cols-fr gap-ds-sm px-ds-sm sm:gap-ds-lg sm:px-ds-md" role="group" aria-label="Select a reporting interval">
              {buckets.map((bucket, index) => <button key={dateKey(bucket.from)} type="button" aria-pressed={selectedBucket === index} aria-label={`${bucketLabel(bucket.from, bucket.to)}: ${money(bucket.value)}`} title={`${bucketLabel(bucket.from, bucket.to)}: ${money(bucket.value)}`} onClick={() => setSelectedBucket(value => value === index ? null : index)} className={`group/bar flex min-h-11 items-end justify-center border-b-2 border-transparent px-ds-xs hover:bg-secondary/60 focus-visible:outline-2 focus-visible:outline-ring aria-pressed:border-primary aria-pressed:bg-secondary ${bucket.className}`}><span aria-hidden="true" className="pointer-events-none block w-full max-w-16 bg-primary/75 group-hover/bar:bg-primary group-aria-pressed/bar:bg-primary" style={{ height: `${bucket.value / ceiling * 100}%` }} /></button>)}
            </div> : <div className="relative z-10 flex h-full flex-col items-center justify-center text-center"><span className="flex size-11 items-center justify-center border border-border bg-card"><BarChart3 size={20} strokeWidth={1.4} className="text-muted-foreground" aria-hidden="true" /></span><h3 className="type-label mt-ds-md bg-card px-ds-sm">{metric === "booked" ? "No booking value in this period" : "No payments recorded in this period"}</h3><p className="type-caption mt-ds-xs max-w-xs bg-card px-ds-sm text-muted-foreground">{metric === "booked" ? "Confirmed and completed bookings will appear here. Try a wider reporting period." : "Record independently verified payments in the booking details to see them here."}</p><Link to="/dashboard/orders" className="type-caption mt-ds-sm inline-flex min-h-11 items-center gap-ds-sm bg-card px-ds-sm underline underline-offset-4">Review bookings <ArrowUpRight size={14} aria-hidden="true" /></Link></div>}
          </div>
          <div className="mt-ds-sm grid grid-flow-col auto-cols-fr gap-ds-xs">{buckets.map((bucket, index) => <span key={dateKey(bucket.from)} className={`type-caption text-center text-muted-foreground ${bucket.className}`}>{bucket.from.toLocaleDateString("en-US", { month: "numeric", day: "numeric" })}</span>)}</div>
        </div>
      </div>
      <div className="mt-ds-md flex min-h-11 flex-wrap items-center justify-between gap-ds-sm border-t border-border pt-ds-md">
        <p className="type-caption inline-flex items-center gap-ds-sm text-muted-foreground"><span className="size-2 bg-primary" aria-hidden="true" />{metric === "booked" ? "Gross booking value" : "Owner-recorded payments"}</p>
        <output aria-live="polite" className="type-caption text-muted-foreground">{activeBucket ? `${bucketLabel(activeBucket.from, activeBucket.to)} · ${money(activeBucket.value)}` : `Last ${days} days · By booking creation date`}</output>
      </div>
      <details className="mt-ds-sm">
        <summary className="type-caption flex min-h-11 cursor-pointer list-none items-center justify-between gap-ds-md text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring">View period breakdown <ChevronDown size={14} aria-hidden="true" /></summary>
        <table className="w-full border-collapse text-left"><caption className="sr-only">{`${metric === "booked" ? "Booking value" : "Recorded payments"} by reporting interval`}</caption><thead><tr className="border-y border-border"><th scope="col" className="type-label py-ds-sm">Interval</th><th scope="col" className="type-label py-ds-sm text-right">Amount</th></tr></thead><tbody>{buckets.map((bucket, index) => <tr key={dateKey(bucket.from)} className={`border-b border-border ${bucket.className}`}><th scope="row" className="type-caption py-ds-sm text-muted-foreground">{bucketLabel(bucket.from, bucket.to)}</th><td className="type-caption py-ds-sm text-right tabular-nums">{money(bucket.value)}</td></tr>)}</tbody></table>
      </details>
    </div>
    <p className="type-caption flex items-start gap-ds-sm border-t border-border bg-muted/25 px-ds-lg py-ds-md text-muted-foreground lg:px-ds-xl"><Info size={14} className="mt-ds-xs shrink-0" aria-hidden="true" /><span>Payments are owner-recorded, not a bank feed. Amounts follow booking creation dates, not payment transaction dates.</span></p>
  </section>;
}
