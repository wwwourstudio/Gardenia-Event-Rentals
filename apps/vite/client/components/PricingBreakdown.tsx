import { money, useRentals } from "../lib/rental-store";
import type { RentalPricingSnapshot } from "../lib/quote";
import { chargePolicyIssue, defaultChargePolicy } from "../lib/rental-charge-policy";

// Every estimate surface consumes the engine output, never recomputes charges.
export function PricingBreakdown({ quote, compact = false, showPayment = false }: { quote: RentalPricingSnapshot; compact?: boolean; showPayment?: boolean }) {
  const policy = quote.policy;
  const valid = Number.isFinite(quote.total);
  return <div className="space-y-ds-md">
    <dl className="space-y-ds-md">
      <div className="flex items-baseline justify-between gap-ds-md"><dt className="type-body text-muted-foreground">Rental items subtotal</dt><dd className="type-body shrink-0 tabular-nums">{money(quote.subtotal)}</dd></div>
      {valid && policy.weekendMultiplier > 1 && <div className="flex items-baseline justify-between gap-ds-md"><dt className="type-body text-muted-foreground">{quote.weekendMultiplier > 1 ? `Weekend adjustment · ×${quote.weekendMultiplier.toFixed(2)}` : !quote.eventDate ? "Weekend adjustment · date needed" : "Weekend adjustment · not applicable"}</dt><dd className="type-body shrink-0 tabular-nums">{money(quote.weekendAdjustment)}</dd></div>}
      {valid && quote.weekendAdjustment > 0 && <div className="flex items-baseline justify-between gap-ds-md"><dt className="type-body text-muted-foreground">Adjusted rentals</dt><dd className="type-body shrink-0 tabular-nums">{money(quote.rentalSubtotal)}</dd></div>}
      {valid && policy.waiverMode !== "off" && <div className="flex items-baseline justify-between gap-ds-md"><dt className="type-body text-muted-foreground">{quote.waiverApplied ? policy.waiverType === "percent" ? `Damage waiver · ${policy.waiverValue}% of rentals` : "Damage waiver · flat fee" : "Optional waiver · not selected"}</dt><dd className="type-body shrink-0 tabular-nums">{money(quote.damageWaiver)}</dd></div>}
      <div className="flex items-baseline justify-between gap-ds-md"><dt className="type-body text-muted-foreground">{quote.fulfillment === "pickup" ? "Pickup · no delivery fee" : "Delivery · flat fee"}</dt><dd className="type-body shrink-0 tabular-nums">{money(quote.delivery)}</dd></div>
      {valid && policy.laborFee > 0 && <div className="flex items-baseline justify-between gap-ds-md"><dt className="type-body text-muted-foreground">{quote.fulfillment === "pickup" && policy.laborScope === "delivery" ? "Labor · delivery only, not applied" : "Labor · flat event fee"}</dt><dd className="type-body shrink-0 tabular-nums">{money(quote.labor)}</dd></div>}
      <div className="flex items-baseline justify-between gap-ds-md"><dt className="type-body text-muted-foreground">{valid ? `Tax · ${quote.taxRate}% on ${money(quote.taxable)}` : "Estimated tax"}</dt><dd className="type-body shrink-0 tabular-nums">{money(quote.tax)}</dd></div>
      <div className="flex flex-wrap items-baseline justify-between gap-ds-md border-t border-border pt-ds-lg"><dt className="type-label">Estimated total · USD</dt><dd className={compact ? "type-body font-bold tabular-nums" : "type-heading tabular-nums"} aria-live="polite" aria-atomic="true">{money(quote.total)}</dd></div>
      {showPayment && <>
        <div className="flex items-baseline justify-between gap-ds-md"><dt className="type-body text-muted-foreground">Minimum payment after approval</dt><dd className="type-body shrink-0 tabular-nums">{valid && quote.deposit === 0 ? "Studio to confirm" : money(quote.deposit)}</dd></div>
        <div className="flex items-baseline justify-between gap-ds-md"><dt className="type-body text-muted-foreground">Balance after minimum payment</dt><dd className="type-body shrink-0 tabular-nums">{valid && quote.deposit === 0 ? "Studio to confirm" : money(quote.balance)}</dd></div>
      </>}
    </dl>
    {quote.pricingIssue && <p role="status" className="type-body border border-border bg-warning p-ds-md text-warning-foreground">{quote.pricingIssue}</p>}
    {valid && quote.orderMinimum > 0 && <div data-met={quote.minimumMet} className="border border-border bg-warning p-ds-md text-warning-foreground data-[met=true]:bg-accent data-[met=true]:text-accent-foreground">
      <p className="type-label">{`${money(quote.orderMinimum)} ${quote.fulfillment} rental minimum${quote.minimumMet ? " · met" : " · not yet met"}`}</p>
      <p className="type-body mt-ds-xs">{quote.minimumMet ? "Based on adjusted rentals only; fees and tax do not count toward the order minimum." : `Add ${money(quote.minimumShortfall)} in adjusted rentals to continue, or contact Gardenia for a custom inquiry. No minimum-order surcharge is added.`}</p>
    </div>}
    {valid && policy.weekendMultiplier > 1 && <p className="type-caption text-muted-foreground">Unit prices include any date-specific product rate; the weekend adjustment is added once to the rental items subtotal, not to service fees.</p>}
    {valid && quote.waiverApplied && <div className="border-t border-border pt-ds-md"><p className="type-label">Damage waiver terms · owner supplied</p><p className="type-body mt-ds-xs whitespace-pre-wrap break-words text-muted-foreground">{policy.waiverTerms}</p><p className="type-caption mt-ds-sm text-muted-foreground">A waiver fee, not a refundable security deposit. Coverage and exclusions require studio confirmation; no insurance is implied.</p></div>}
  </div>;
}

export function DamageWaiverChoice({ id }: { id: string }) {
  const { settings, eventPlan, setEventPlan } = useRentals();
  const policy = settings.pricing ?? defaultChargePolicy();
  if (chargePolicyIssue(settings.pricing) || policy.waiverMode !== "optional") return null;
  return <fieldset className="my-ds-lg min-w-0 border border-border bg-background p-ds-md">
    <legend className="type-label px-ds-xs">Optional damage waiver</legend>
    <label htmlFor={id} className="type-body flex min-h-11 cursor-pointer items-start gap-ds-md"><input id={id} type="checkbox" checked={eventPlan.damageWaiver === true} onChange={event => setEventPlan(previous => ({ ...previous, damageWaiver: event.target.checked }))} className="mt-ds-xs size-5 shrink-0 accent-primary" /><span>{policy.waiverType === "percent" ? `Include waiver · ${policy.waiverValue}% of adjusted rentals` : `Include waiver · ${money(policy.waiverValue)} flat fee`}</span></label>
    <p className="type-body mt-ds-sm whitespace-pre-wrap break-words text-muted-foreground">{policy.waiverTerms}</p>
    <p className="type-caption mt-ds-sm text-muted-foreground">Optional and excluded unless selected. Not a refundable deposit; no insurance is implied. Any configured tax is itemized below.</p>
  </fieldset>;
}
