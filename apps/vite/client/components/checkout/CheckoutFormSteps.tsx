import { Link } from "react-router-dom";
import { ArrowUpRight, Check, Info, LoaderCircle, MapPin, PackageCheck, Truck } from "lucide-react";
import { dateAfter } from "../../lib/rental-store";
import type { CheckoutFlow } from "./useCheckoutFlow";

export function CheckoutEventStep({ flow }: { flow: CheckoutFlow }) {
  const { rentals, errors, patch, pickup, checking, lookupError, location, eligible, checkAddress } = flow;
  const { eventDate, setEventDate, eventPlan, address, setAddress, settings } = rentals;
  return <section aria-label="Event and delivery details" className="space-y-ds-xl">
    <div className="grid gap-ds-lg sm:grid-cols-2">
      <div className="ds-field min-w-0">
        <label htmlFor="checkout-date" className="ds-field-label">Event date *</label>
        <input id="checkout-date" type="date" required min={dateAfter(0)} value={eventDate} onChange={event => setEventDate(event.target.value)} aria-invalid={!!errors.date} aria-describedby={errors.date ? "checkout-date-help checkout-date-error" : "checkout-date-help"} className="ds-input min-h-14 w-full min-w-0 aria-invalid:border-destructive" />
        <p id="checkout-date-help" className="type-caption mt-ds-xs text-muted-foreground">Setup and return times are confirmed separately.</p>
        {errors.date && <p id="checkout-date-error" className="type-caption text-destructive">{errors.date}</p>}
      </div>
      <div className="ds-field min-w-0">
        <label htmlFor="checkout-event-type" className="ds-field-label">Type of occasion</label>
        <select id="checkout-event-type" value={eventPlan.eventType} onChange={event => patch({ eventType: event.target.value })} className="ds-input min-h-14 w-full">
          <option>Wedding</option><option>Birthday or milestone</option><option>Shower or intimate gathering</option><option>Corporate celebration</option><option>Another lovely occasion</option>
        </select>
      </div>
    </div>
    <fieldset className="ds-radio-group">
      <legend className="type-label mb-ds-md">How would you like to receive your pieces?</legend>
      <div className="grid gap-ds-md sm:grid-cols-2">
        <label className="ds-radio relative items-start gap-ds-md border border-border p-ds-lg transition-colors has-checked:border-primary has-checked:bg-secondary">
          <input type="radio" name="checkout-fulfillment" value="delivery" checked={!pickup} onChange={() => patch({ fulfillment: "delivery" })} className="mt-ds-xs" />
          <span className="flex flex-1 flex-col gap-ds-sm"><Truck size={22} strokeWidth={1.2} aria-hidden="true" /><span className="type-label text-foreground">Local delivery</span><span className="type-caption text-muted-foreground">Within our 25-mile service area, subject to review.</span></span>
        </label>
        <label className="ds-radio relative items-start gap-ds-md border border-border p-ds-lg transition-colors has-checked:border-primary has-checked:bg-secondary">
          <input type="radio" name="checkout-fulfillment" value="pickup" checked={pickup} onChange={() => patch({ fulfillment: "pickup" })} className="mt-ds-xs" />
          <span className="flex flex-1 flex-col gap-ds-sm"><PackageCheck size={22} strokeWidth={1.2} aria-hidden="true" /><span className="type-label text-foreground">Request pickup</span><span className="type-caption text-muted-foreground">Collection and return arrangements by approval.</span></span>
        </label>
      </div>
    </fieldset>
    <div className="ds-field">
      <label htmlFor="checkout-address" className="ds-field-label">Venue / event address *</label>
      <input id="checkout-address" required maxLength={250} autoComplete="street-address" value={address} onChange={event => setAddress(event.target.value)} placeholder="Venue, street address, city, state & ZIP" aria-invalid={!!errors.address} aria-describedby={errors.address ? "checkout-address-help checkout-address-error" : "checkout-address-help"} className="ds-input min-h-14 w-full aria-invalid:border-destructive" />
      <p id="checkout-address-help" className="type-caption mt-ds-xs text-muted-foreground">{pickup ? "Your event location helps us plan suitable pieces and transport requirements." : "Delivery is measured from Gardenia’s confirmed dispatch origin, not the contact address."}</p>
      {errors.address && <p id="checkout-address-error" className="type-caption text-destructive">{errors.address}</p>}
    </div>
    {!pickup && <div className="space-y-ds-md">
      <div className="flex flex-wrap items-center justify-between gap-ds-md border-y border-border py-ds-md">
        <p className="type-caption flex items-center gap-ds-sm text-muted-foreground"><MapPin size={16} strokeWidth={1.3} aria-hidden="true" />A little logistics, beautifully handled.</p>
        <button type="button" disabled={checking || address.trim().length < 12} onClick={() => void checkAddress()} className="type-label inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4 disabled:cursor-not-allowed disabled:opacity-50">
          {checking && <LoaderCircle size={15} className="animate-spin" aria-hidden="true" />}<span>{checking ? "Checking address…" : "Check delivery area"}</span>{!checking && <ArrowUpRight size={15} aria-hidden="true" />}
        </button>
      </div>
      {(!settings.originConfirmed || !settings.deliveryOrigin) && <p className="type-caption text-muted-foreground">Delivery checking awaits studio setup. Continue with your request for a manual logistics review.</p>}
      {lookupError && <p role="alert" className="type-caption border-l-2 border-destructive pl-ds-md text-destructive">{lookupError}</p>}
      {location && <div role="status" data-eligible={eligible} className="border border-border bg-warning p-ds-lg text-warning-foreground data-[eligible=true]:bg-success data-[eligible=true]:text-success-foreground">
        <p className="type-label flex items-start gap-ds-sm">{eligible ? <Check size={18} className="shrink-0" aria-hidden="true" /> : <Info size={18} className="shrink-0" aria-hidden="true" />}<span>{eligible ? "Within the standard delivery area" : "A custom delivery arrangement is needed"}</span></p>
        <p className="type-caption mt-ds-sm">{`${location.miles.toFixed(1)} miles from dispatch · 25-mile radius`}</p>
        <p className="type-caption mt-ds-sm break-words">{location.label}</p>
        <p className="type-caption mt-ds-sm">Straight-line planning estimate only. Venue access and logistics still need studio approval.</p>
        {!eligible && <Link to="/contact" className="type-label mt-ds-sm inline-flex min-h-11 items-center gap-ds-sm underline">Discuss your venue <ArrowUpRight size={15} aria-hidden="true" /></Link>}
      </div>}
    </div>}
  </section>;
}

export function CheckoutDetailsStep({ flow }: { flow: CheckoutFlow }) {
  const { rentals: { eventPlan }, patch, phone, setPhone, errors } = flow;
  return <section aria-label="Your contact details" className="space-y-ds-xl">
    <div className="ds-field">
      <label htmlFor="customer-name" className="ds-field-label">Full name *</label>
      <input id="customer-name" required maxLength={100} autoComplete="name" placeholder="Your first and last name" value={eventPlan.clientName} onChange={event => patch({ clientName: event.target.value })} aria-invalid={!!errors.name} aria-describedby={errors.name ? "customer-name-error" : undefined} className="ds-input min-h-14 w-full aria-invalid:border-destructive" />
      {errors.name && <p id="customer-name-error" className="type-caption text-destructive">{errors.name}</p>}
    </div>
    <div className="grid gap-ds-lg sm:grid-cols-2">
      <div className="ds-field min-w-0">
        <label htmlFor="customer-email" className="ds-field-label">Email address *</label>
        <input id="customer-email" required type="email" maxLength={150} autoComplete="email" placeholder="you@example.com" value={eventPlan.email} onChange={event => patch({ email: event.target.value })} aria-invalid={!!errors.email} aria-describedby={errors.email ? "customer-email-help customer-email-error" : "customer-email-help"} className="ds-input min-h-14 w-full aria-invalid:border-destructive" />
        <p id="customer-email-help" className="type-caption mt-ds-xs text-muted-foreground">For your studio conversation and approved invoice.</p>
        {errors.email && <p id="customer-email-error" className="type-caption text-destructive">{errors.email}</p>}
      </div>
      <div className="ds-field min-w-0">
        <label htmlFor="customer-phone" className="ds-field-label">Phone number (optional)</label>
        <input id="customer-phone" type="tel" maxLength={40} autoComplete="tel" placeholder="Your preferred contact number" value={phone} onChange={event => setPhone(event.target.value)} aria-invalid={!!errors.phone} aria-describedby={errors.phone ? "customer-phone-error" : undefined} className="ds-input min-h-14 w-full aria-invalid:border-destructive" />
        {errors.phone && <p id="customer-phone-error" className="type-caption text-destructive">{errors.phone}</p>}
      </div>
    </div>
    <div className="ds-field">
      <label htmlFor="checkout-event-name" className="ds-field-label">Name your occasion (optional)</label>
      <input id="checkout-event-name" maxLength={100} value={eventPlan.eventName} onChange={event => patch({ eventName: event.target.value })} placeholder="A name for your celebration" className="ds-input min-h-14 w-full" />
    </div>
    <div className="ds-field">
      <label htmlFor="checkout-notes" className="ds-field-label">A few thoughtful details (optional)</label>
      <textarea id="checkout-notes" rows={4} maxLength={1500} value={eventPlan.notes} onChange={event => patch({ notes: event.target.value })} placeholder="Event timing, venue access, setup needs or anything you’d love us to know…" aria-describedby="checkout-notes-help" className="ds-input w-full resize-y" />
      <div className="flex items-start justify-between gap-ds-md"><p id="checkout-notes-help" className="type-caption text-muted-foreground">These details help the studio consider your request.</p><span className="type-caption shrink-0 text-muted-foreground">{`${eventPlan.notes.length}/1500`}</span></div>
    </div>
    <p className="type-caption border-l border-border pl-ds-md text-muted-foreground">Your details are used for this inquiry. Preparing a request does not subscribe you to marketing or send an email automatically.</p>
  </section>;
}

export { CheckoutReviewStep } from "./CheckoutReviewStep";
