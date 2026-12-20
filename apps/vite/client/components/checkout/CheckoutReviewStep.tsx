import { Check, CreditCard, Pencil } from "lucide-react";
import { displayDate, money } from "../../lib/rental-store";
import { QuoteReviewRentals } from "../QuoteReviewRentals";
import type { CheckoutFlow } from "./useCheckoutFlow";
import { InspirationBrief } from "../inspiration/InspirationBrief";
import { DamageWaiverChoice, PricingBreakdown } from "../PricingBreakdown";

export function CheckoutReviewStep({ flow }: { flow: CheckoutFlow }) {
  const { rentals: { eventDate, eventPlan, address, pricing, total, deposit, cartValid }, phone, pickup, go, minimumConfigured, accepted, setAccepted, errors, location, eligible } = flow;
  return <section aria-label="Review your rental request" className="checkout-refined-review space-y-ds-xl">
    <section aria-labelledby="checkout-review-rentals" className="border-t border-border pt-ds-lg">
      <h3 id="checkout-review-rentals" className="type-label mb-ds-sm">01 / Your selected pieces</h3>
      <QuoteReviewRentals date={eventDate} idPrefix="checkout-review" onEditDate={() => go(1)} />
      {!cartValid && <p role="alert" className="type-body mt-ds-md text-destructive">Adjust the flagged pieces before continuing. Your other details are kept.</p>}
    </section>

    <section aria-labelledby="checkout-review-event" className="border-t border-border pt-ds-lg">
      <div className="mb-ds-md flex flex-wrap items-center justify-between gap-ds-sm">
        <h3 id="checkout-review-event" className="type-label">02 / Your occasion</h3>
        <button type="button" onClick={() => go(1)} className="type-caption inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4"><Pencil size={13} aria-hidden="true" />Edit event</button>
      </div>
      <dl className="grid gap-x-ds-xl gap-y-ds-lg sm:grid-cols-2">
        <div><dt className="type-caption text-muted-foreground">Celebration</dt><dd className="type-body mt-ds-xs break-words">{eventPlan.eventName || eventPlan.eventType}</dd></div>
        <div><dt className="type-caption text-muted-foreground">Event date</dt><dd className="type-body mt-ds-xs">{displayDate(eventDate)}</dd></div>
        <div className="sm:col-span-2"><dt className="type-caption text-muted-foreground">Venue / event address</dt><dd className="type-body mt-ds-xs break-words">{address}</dd></div>
        <div><dt className="type-caption text-muted-foreground">Arrangements</dt><dd className="type-body mt-ds-xs">{pickup ? "Pickup requested" : "Local delivery requested"}</dd></div>
        {eventPlan.guests && <div><dt className="type-caption text-muted-foreground">Guest count</dt><dd className="type-body mt-ds-xs">{eventPlan.guests}</dd></div>}
      </dl>
      <p className="type-body mt-ds-lg border-l border-border pl-ds-md text-muted-foreground">{pickup ? "The studio will confirm collection and return arrangements; pickup is not yet approved." : eligible && location ? `Address check: ${location.miles.toFixed(1)} miles from the configured dispatch origin. Delivery, access and timing still need studio approval.` : "Delivery is pending review of the 25-mile service area, venue access and timing."}</p>
    </section>

    <section aria-labelledby="checkout-review-contact" className="border-t border-border pt-ds-lg">
      <div className="mb-ds-md flex flex-wrap items-center justify-between gap-ds-sm">
        <h3 id="checkout-review-contact" className="type-label">03 / Your contact details</h3>
        <button type="button" onClick={() => go(2)} className="type-caption inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4"><Pencil size={13} aria-hidden="true" />Edit details</button>
      </div>
      <dl className="grid gap-x-ds-xl gap-y-ds-lg sm:grid-cols-2">
        <div><dt className="type-caption text-muted-foreground">Prepared for</dt><dd className="type-body mt-ds-xs break-words">{eventPlan.clientName}</dd></div>
        <div><dt className="type-caption text-muted-foreground">Email</dt><dd className="type-body mt-ds-xs break-words">{eventPlan.email}</dd></div>
        {phone && <div><dt className="type-caption text-muted-foreground">Phone</dt><dd className="type-body mt-ds-xs">{phone}</dd></div>}
      </dl>
      {eventPlan.notes && <div className="mt-ds-lg"><p className="type-caption text-muted-foreground">Notes for the studio</p><p className="type-body mt-ds-sm whitespace-pre-wrap break-words">{eventPlan.notes}</p></div>}
      <InspirationBrief disabled={flow.preparingRequest} />
    </section>

    <section id="checkout-review-costs" aria-labelledby="checkout-payment-heading" className="border border-border bg-secondary p-ds-lg lg:hidden">
      <div className="flex items-center justify-between gap-ds-md"><h3 id="checkout-payment-heading" className="type-label">Your estimate</h3><CreditCard size={21} strokeWidth={1.2} aria-hidden="true" /></div>
      <DamageWaiverChoice id="checkout-review-optional-waiver" />
      <div className="mt-ds-lg"><PricingBreakdown quote={pricing} compact /></div>
      <dl className="mt-ds-lg space-y-ds-md">
        <div className="flex justify-between gap-ds-md"><dt className="type-caption text-muted-foreground">Minimum after approval</dt><dd className="type-label shrink-0 tabular-nums">{minimumConfigured ? money(deposit) : "To be confirmed"}</dd></div>
        <div className="flex justify-between gap-ds-md"><dt className="type-caption text-muted-foreground">Balance after minimum</dt><dd className="type-caption shrink-0 tabular-nums">{minimumConfigured ? money(total - deposit) : "To be confirmed"}</dd></div>
      </dl>
      <p className="type-body mt-ds-lg text-muted-foreground">Final charges need studio approval. A zero charge does not confirm free delivery or tax exemption.</p>
    </section>

    <div data-confirmed={accepted} className="border border-border bg-background p-ds-lg data-[confirmed=true]:border-primary data-[confirmed=true]:bg-accent">
      <label className="type-body flex min-h-12 cursor-pointer items-start gap-ds-md" htmlFor="checkout-terms">
        <input id="checkout-terms" required type="checkbox" checked={accepted} onChange={event => setAccepted(event.target.checked)} aria-invalid={!!errors.terms} aria-describedby={`checkout-confirmation-help${errors.terms ? " checkout-terms-error" : ""}`} className="mt-ds-xs size-5 shrink-0 accent-primary" />
        <span>I’ve reviewed my event, selected pieces, quantities and arrangements.</span>
      </label>
      <p id="checkout-confirmation-help" className="type-body mt-ds-sm text-muted-foreground">Next, prepare your request and choose how to send it. No payment now; booking requires studio approval and verified payment.</p>
      {errors.terms && <p id="checkout-terms-error" className="type-caption mt-ds-sm text-destructive">{errors.terms}</p>}
      <p role="status" aria-live="polite" className="type-caption mt-ds-md flex items-center gap-ds-sm text-muted-foreground">{accepted && <Check size={15} className="shrink-0" aria-hidden="true" />}<span>{accepted ? "Details confirmed. Ready to prepare your request." : "Changes to your request clear this confirmation."}</span></p>
    </div>
  </section>;
}
