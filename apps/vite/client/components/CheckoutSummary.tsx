import { Link } from "react-router-dom";
import { ArrowUpRight, CalendarDays, Info, PackageCheck, ShieldCheck, ShoppingBag, Truck } from "lucide-react";
import { displayDate, money, useRentals } from "../lib/rental-store";
import { DamageWaiverChoice, PricingBreakdown } from "./PricingBreakdown";

export function CheckoutSummary({ compact = false }: { compact?: boolean }) {
  const { products, cart, eventDate, total, deposit, paymentLines, rate, pricing, cartValid, eventPlan, available } = useRentals();
  const quantity = cart.reduce((sum, line) => sum + line.quantity, 0);
  const minimumConfigured = Number.isFinite(deposit) && deposit > 0;
  const pickup = eventPlan.fulfillment === "pickup";
  return <aside id="checkout-summary" aria-labelledby="checkout-summary-heading" className="scroll-mt-ds-xl border border-border bg-secondary">
    <div className="p-ds-lg md:p-ds-xl">
      <div className="mb-ds-lg flex items-center justify-between gap-ds-md">
        <p className="type-caption flex items-center gap-ds-sm text-muted-foreground"><ShoppingBag size={15} strokeWidth={1.2} aria-hidden="true" />YOUR GARDENIA COLLECTION</p>
        <span className="type-caption shrink-0 text-muted-foreground">{`${quantity} ${quantity === 1 ? "piece" : "pieces"}`}</span>
      </div>
      <h2 id="checkout-summary-heading" className="type-heading">Your estimate.</h2>
      <div className="mt-ds-lg flex flex-wrap gap-x-ds-lg gap-y-ds-sm border-b border-border pb-ds-lg">
        <p className="type-caption flex items-center gap-ds-sm text-muted-foreground"><CalendarDays size={15} strokeWidth={1.2} aria-hidden="true" /><span>{eventDate ? displayDate(eventDate) : "Select your event date"}</span></p>
        <p className="type-caption flex items-center gap-ds-sm text-muted-foreground">{pickup ? <PackageCheck size={15} strokeWidth={1.2} aria-hidden="true" /> : <Truck size={15} strokeWidth={1.2} aria-hidden="true" />}<span>{pickup ? "Pickup requested" : "Delivery requested"}</span></p>
      </div>
      {!compact && <><ul className="divide-y divide-border">
        {cart.map((line, index) => {
          const product = products.find(item => item.id === line.productId);
          const price = product ? rate(product) : 0;
          const conflict = !product?.active || line.quantity > available(line.productId);
          return <li key={line.productId} data-product-id={line.productId} className={product?.className ?? `checkout-selection-${index}`}>
            <div className="flex items-start gap-ds-md py-ds-lg">
              <Link to={product ? `/rentals/${product.id}` : "/rentals"} tabIndex={-1} aria-hidden="true" className="relative h-24 w-20 shrink-0 overflow-hidden bg-muted">
                <ShoppingBag size={20} strokeWidth={1} className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-muted-foreground/40" />
                {product?.image && <img src={product.image} alt="" loading="lazy" className="relative h-full w-full object-cover" onError={event => { event.currentTarget.hidden = true; }} />}
              </Link>
              <div className="min-w-0 flex-1">
                <h3 className="type-label"><Link to={product ? `/rentals/${product.id}` : "/rentals"} className="hover:underline underline-offset-4">{product?.name ?? "Unavailable piece"}</Link></h3>
                {product && <p className="type-caption mt-ds-xs text-muted-foreground">{product.category}</p>}
                <div className="mt-ds-md flex flex-wrap items-baseline justify-between gap-ds-sm"><p className="type-body text-muted-foreground">{`${line.quantity} × ${money(price)}`}</p><p className="type-body tabular-nums">{money(price * line.quantity)}</p></div>
                {conflict && <p className="type-caption mt-ds-sm text-destructive">Quantity or availability needs attention.</p>}
              </div>
            </div>
          </li>;
        })}
      </ul>
      <Link to="/quote#quote-items-heading" className="type-caption inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4">Edit collection <ArrowUpRight size={14} aria-hidden="true" /></Link></>}
      <DamageWaiverChoice id={compact ? "checkout-optional-waiver-compact" : "checkout-optional-waiver"} />
      <div className="mt-ds-lg border-t border-border pt-ds-xl"><PricingBreakdown quote={pricing} /></div>
      <p className="type-caption mt-ds-sm text-muted-foreground">USD · Subject to studio confirmation.</p>
    </div>
    <section className="public-inverse mx-ds-lg mb-ds-lg bg-primary p-ds-lg text-primary-foreground md:mx-ds-xl md:mb-ds-xl" aria-labelledby="checkout-reservation-plan">
      <div className="flex items-start justify-between gap-ds-md"><h3 id="checkout-reservation-plan" className="type-caption text-primary-foreground/70">YOUR RESERVATION PLAN</h3><ShieldCheck size={19} strokeWidth={1.1} aria-hidden="true" /></div>
      <div className="mt-ds-lg flex flex-wrap items-baseline justify-between gap-ds-md"><p className="type-label">Due today</p><p className="type-heading tabular-nums">{money(0)}</p></div>
      <p className="type-caption mt-ds-sm text-primary-foreground/70">No card details. No charge at this step.</p>
      <dl className="mt-ds-lg space-y-ds-md border-t border-primary-foreground/25 pt-ds-lg">
        <div className="flex flex-wrap items-baseline justify-between gap-ds-md"><dt className="type-body text-primary-foreground/85">Minimum after approval</dt><dd className="type-body text-right tabular-nums">{minimumConfigured ? money(deposit) : "Studio to confirm"}</dd></div>
        <div className="flex flex-wrap items-baseline justify-between gap-ds-md"><dt className="type-body text-primary-foreground/85">Remaining after minimum</dt><dd className="type-body text-right tabular-nums">{minimumConfigured ? money(Math.max(0, total - deposit)) : "Studio to confirm"}</dd></div>
      </dl>
    </section>
    <div className="px-ds-lg pb-ds-xl md:px-ds-xl">
      <details className="border-y border-border py-ds-sm">
        <summary className="type-caption min-h-11 cursor-pointer content-center">View minimum payment breakdown</summary>
        {minimumConfigured ? <ul className="space-y-ds-lg py-ds-lg">{paymentLines.map((line, index) => <li key={line.productId} className={line.className || `checkout-minimum-${index}`}>
          <div className="flex flex-wrap items-baseline justify-between gap-ds-md"><span className="type-body">{line.name}</span><span className="type-body shrink-0 tabular-nums">{money(line.amount)}</span></div>
          <p className="type-body mt-ds-xs text-muted-foreground">{`${line.source} · ${line.label}`}</p>
        </li>)}</ul> : <p className="type-caption py-ds-md text-muted-foreground">A reservation minimum hasn’t been configured for this estimate. The studio will confirm the required amount before asking you to pay.</p>}
        <p className="type-body pb-ds-md text-muted-foreground">Percentage minimums include a proportional share of all fees and tax. Product/category fixed minimums apply once per product; the studio’s fixed minimum is spread across the collection. Every amount is capped at its share of the total.</p>
      </details>
      {!cartValid && <p role="alert" className="type-caption mt-ds-lg border-l-2 border-destructive pl-ds-md text-destructive">Your collection has an availability conflict. <Link to="/quote" className="underline underline-offset-4">Review quantities or change your date</Link> before continuing.</p>}
      <p className="type-caption mt-ds-lg flex items-start gap-ds-sm text-muted-foreground"><Info size={15} strokeWidth={1.2} className="mt-ds-xs shrink-0" aria-hidden="true" />This estimate uses inventory saved on this device, not a shared live hold. Your date is not reserved until the studio approves and verifies payment.</p>
    </div>
  </aside>;
}
