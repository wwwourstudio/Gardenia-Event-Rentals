import { ArrowUpRight, Boxes, ClipboardCheck, CreditCard, Truck } from "lucide-react";
import { matchesOrderFocus, type OrderFocus } from "../../lib/order-workspace";
import type { Order } from "../../lib/rental-store";

type Props = { orders: Order[]; conflicts: Map<string, string>; focus: OrderFocus; onFocus: (value: OrderFocus) => void };

export function OrdersAttention({ orders, conflicts, focus, onFocus }: Props) {
  const review = orders.filter(order => matchesOrderFocus(order, "review", conflicts)).length;
  const minimum = orders.filter(order => matchesOrderFocus(order, "minimum", conflicts)).length;
  const logistics = orders.filter(order => matchesOrderFocus(order, "logistics", conflicts)).length;
  return <section aria-labelledby="order-attention-title" className="border border-border bg-card">
    <div className="flex flex-wrap items-center justify-between gap-ds-sm border-b border-border px-ds-lg py-ds-md">
      <h2 id="order-attention-title" className="type-label">Needs your attention</h2>
      <p className="type-caption text-muted-foreground">Select a queue to focus the register below.</p>
    </div>
    <div className="grid sm:grid-cols-2 xl:grid-cols-4">
      <button type="button" aria-pressed={focus === "review"} onClick={() => onFocus(focus === "review" ? "all" : "review")} className="group flex min-h-24 items-center gap-ds-md border-b border-border p-ds-lg text-left hover:bg-muted/50 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring aria-pressed:bg-accent sm:border-r xl:border-b-0">
        <ClipboardCheck size={20} strokeWidth={1.5} aria-hidden="true" className="shrink-0 text-muted-foreground" />
        <span className="flex-1"><span className="type-label block">Requests to review</span><span className="type-caption mt-ds-xs block text-muted-foreground">Awaiting your approval</span></span><span className="type-body font-bold tabular-nums">{review}</span><ArrowUpRight size={15} aria-hidden="true" className="text-muted-foreground" />
      </button>
      <button type="button" aria-pressed={focus === "minimum"} onClick={() => onFocus(focus === "minimum" ? "all" : "minimum")} className="flex min-h-24 items-center gap-ds-md border-b border-border p-ds-lg text-left hover:bg-muted/50 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring aria-pressed:bg-accent xl:border-b-0 xl:border-r">
        <CreditCard size={20} strokeWidth={1.5} aria-hidden="true" className="shrink-0 text-muted-foreground" />
        <span className="flex-1"><span className="type-label block">Minimum payments</span><span className="type-caption mt-ds-xs block text-muted-foreground">Required amount remaining</span></span><span className="type-body font-bold tabular-nums">{minimum}</span><ArrowUpRight size={15} aria-hidden="true" className="text-muted-foreground" />
      </button>
      <button type="button" aria-pressed={focus === "logistics"} onClick={() => onFocus(focus === "logistics" ? "all" : "logistics")} className="flex min-h-24 items-center gap-ds-md border-b border-border p-ds-lg text-left hover:bg-muted/50 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring aria-pressed:bg-accent sm:border-b-0 sm:border-r">
        <Truck size={20} strokeWidth={1.5} aria-hidden="true" className="shrink-0 text-muted-foreground" />
        <span className="flex-1"><span className="type-label block">Plan fulfillment</span><span className="type-caption mt-ds-xs block text-muted-foreground">Unscheduled upcoming events</span></span><span className="type-body font-bold tabular-nums">{logistics}</span><ArrowUpRight size={15} aria-hidden="true" className="text-muted-foreground" />
      </button>
      <button type="button" aria-pressed={focus === "conflicts"} onClick={() => onFocus(focus === "conflicts" ? "all" : "conflicts")} className="flex min-h-24 items-center gap-ds-md p-ds-lg text-left hover:bg-muted/50 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring aria-pressed:bg-accent">
        <Boxes size={20} strokeWidth={1.5} aria-hidden="true" className="shrink-0 text-muted-foreground" />
        <span className="flex-1"><span className="type-label block">Inventory conflicts</span><span className="type-caption mt-ds-xs block text-muted-foreground">Stock or item details to resolve</span></span><span data-alert={conflicts.size > 0} className="type-body font-bold tabular-nums data-[alert=true]:text-destructive">{conflicts.size}</span><ArrowUpRight size={15} aria-hidden="true" className="text-muted-foreground" />
      </button>
    </div>
  </section>;
}
