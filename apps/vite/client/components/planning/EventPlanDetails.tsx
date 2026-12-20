import { CalendarDays, MapPin } from "lucide-react";
import { dateAfter, useRentals } from "../../lib/rental-store";
import { isEventDate, isGuestCount } from "../../lib/public-validation";

export function EventPlanDetails() {
  const { eventDate, setEventDate, address, setAddress, eventPlan, setEventPlan } = useRentals();
  const patch = (value: Partial<typeof eventPlan>) => setEventPlan(previous => ({ ...previous, ...value }));
  const dateError = !!eventDate && !isEventDate(eventDate);
  const guestError = !!eventPlan.guests && !isGuestCount(eventPlan.guests, 10000);
  return <section aria-labelledby="plan-details-title" className="min-w-0 border border-border bg-background p-ds-lg sm:p-ds-xl">
    <span className="type-caption text-muted-foreground">01 / THE OCCASION</span>
    <h2 id="plan-details-title" className="type-heading mt-ds-sm">Your day, in detail.</h2>
    <p className="type-body mt-ds-md max-w-xl text-muted-foreground">One starting point for your rental quote and Inspiration styling guide. Refine these details as your plans unfold.</p>
    <div className="mt-ds-xl grid gap-ds-lg sm:grid-cols-2">
      <div className="ds-field"><label htmlFor="planner-name" className="ds-field-label">Celebration name <span className="type-caption text-muted-foreground">(optional)</span></label><input id="planner-name" className="ds-input planning-input" maxLength={120} value={eventPlan.eventName} placeholder="A name for your occasion" onChange={event => patch({ eventName: event.target.value })} /></div>
      <div className="ds-field"><label htmlFor="planner-occasion" className="ds-field-label">Occasion</label><select id="planner-occasion" className="ds-input planning-input" value={eventPlan.eventType} onChange={event => patch({ eventType: event.target.value })}><option>Wedding</option><option>Birthday or milestone</option><option>Shower or intimate gathering</option><option>Corporate celebration</option><option>Another lovely occasion</option></select></div>
      <div className="ds-field"><label htmlFor="planner-date" className="ds-field-label flex items-center gap-ds-sm"><CalendarDays size={15} aria-hidden="true" />Event date</label><input id="planner-date" type="date" min={dateAfter(0)} className="ds-input planning-input" value={eventDate} onChange={event => setEventDate(event.target.value)} aria-invalid={dateError} aria-describedby={dateError ? "planner-date-error" : undefined} />{dateError && <p id="planner-date-error" className="type-caption text-destructive" role="alert">Choose today or a future date.</p>}</div>
      <div className="ds-field"><label htmlFor="planner-guests" className="ds-field-label">Expected guests</label><input id="planner-guests" type="number" min="1" max="10000" step="1" inputMode="numeric" className="ds-input planning-input" value={eventPlan.guests} onChange={event => patch({ guests: event.target.value })} placeholder="Still taking shape? Leave blank" aria-invalid={guestError} aria-describedby={guestError ? "planner-guests-error" : undefined} />{guestError && <p id="planner-guests-error" className="type-caption text-destructive" role="alert">Enter 1–10,000 whole guests.</p>}</div>
      <div className="ds-field sm:col-span-2"><label htmlFor="planner-venue" className="ds-field-label flex items-center gap-ds-sm"><MapPin size={15} aria-hidden="true" />Venue / event address</label><input id="planner-venue" className="ds-input planning-input" maxLength={300} autoComplete="street-address" value={address} onChange={event => setAddress(event.target.value)} placeholder="Venue name or address" aria-describedby="planner-venue-help" /><p id="planner-venue-help" className="type-caption text-muted-foreground">Delivery eligibility and venue suitability require studio confirmation.</p></div>
      <div className="ds-field"><label htmlFor="planner-setting" className="ds-field-label">Setting</label><select id="planner-setting" className="ds-input planning-input" value={eventPlan.setting} onChange={event => patch({ setting: event.target.value })}><option>Indoor</option><option>Outdoor</option><option>A little of both</option></select></div>
      <div className="ds-field"><label htmlFor="planner-fulfillment" className="ds-field-label">Preferred service</label><select id="planner-fulfillment" className="ds-input planning-input" value={eventPlan.fulfillment} onChange={event => patch({ fulfillment: event.target.value as "delivery" | "pickup" })}><option value="delivery">Delivery</option><option value="pickup">Pickup</option></select></div>
      <div className="ds-field sm:col-span-2"><label htmlFor="planner-notes" className="ds-field-label">Notes for your celebration</label><textarea id="planner-notes" rows={3} maxLength={3000} className="ds-input w-full resize-y" value={eventPlan.notes} onChange={event => patch({ notes: event.target.value })} placeholder="A palette, a favorite detail, a question for the studio…" /></div>
    </div>
    <p className="type-caption mt-ds-lg border-t border-border pt-ds-md text-muted-foreground">A browser-based draft, not a reservation or a submitted inquiry. Download a copy to keep your plans.</p>
  </section>;
}
