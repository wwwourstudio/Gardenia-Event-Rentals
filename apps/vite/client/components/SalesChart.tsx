import { money, type Order } from "../lib/rental-store";

export function SalesChart({ orders, days }: { orders: Order[]; days: number }) {
  const now = new Date(); now.setHours(23, 59, 59, 999);
  const bucketSize = Math.max(1, Math.ceil(days / 6));
  const buckets = Array.from({ length: 6 }, (_, index) => {
    const end = new Date(now); end.setDate(end.getDate() - (5 - index) * bucketSize);
    const start = new Date(end); start.setDate(start.getDate() - bucketSize); start.setHours(23, 59, 59, 999);
    const value = orders.filter(o => o.status !== "Pending" && o.status !== "Cancelled" && new Date(`${o.created}T12:00:00`) > start && new Date(`${o.created}T12:00:00`) <= end).reduce((sum, o) => sum + o.total, 0);
    return { date: end, value, className: `sales-period-${index}` };
  });
  const max = Math.max(1000, Math.ceil(Math.max(...buckets.map(b => b.value)) / 1000) * 1000);
  const points = buckets.map((b, i) => `${i * 124 + 10},${180 - b.value / max * 160}`);
  return <div className="mt-ds-xl"><div className="grid grid-cols-[auto_1fr] gap-ds-md"><div className="flex h-48 flex-col justify-between pb-ds-md type-caption text-muted-foreground"><span>{money(max)}</span><span>{money(max / 2)}</span><span>$0</span></div><svg className="h-48 w-full overflow-visible" viewBox="0 0 640 192" preserveAspectRatio="none" role="img" aria-label={`Booked revenue over the last ${days} days`}><title>Booked revenue by period. Only confirmed and completed reservations are included.</title><line x1="0" x2="640" y1="20" y2="20" stroke="var(--border)" strokeDasharray="4 5" /><line x1="0" x2="640" y1="100" y2="100" stroke="var(--border)" strokeDasharray="4 5" /><line x1="0" x2="640" y1="180" y2="180" stroke="var(--border)" /><path d={`M10 180 L${points.join(" L")} L630 180 Z`} fill="var(--accent)" className="pointer-events-none" /><polyline points={points.join(" ")} fill="none" stroke="var(--primary)" strokeWidth="2" strokeLinejoin="round" />{buckets.map((bucket, index) => <circle key={index} className={bucket.className} cx={index * 124 + 10} cy={180 - bucket.value / max * 160} r="3.5" fill="var(--primary)"><title>{`${bucket.date.toLocaleDateString()}: ${money(bucket.value)}`}</title></circle>)}</svg></div><div className="ml-ds-3xl mt-ds-sm flex justify-between gap-ds-xs">{buckets.map((bucket, index) => <span className="type-caption text-muted-foreground" key={index}>{bucket.date.toLocaleDateString("en-US", { month: "short", day: "numeric" })}</span>)}</div><p className="type-caption mt-ds-lg text-muted-foreground">Booking value by creation date, grouped into {bucketSize}-day periods. Sample data.</p></div>;
}
