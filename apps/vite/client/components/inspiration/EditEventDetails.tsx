import { ArrowDown, CalendarDays } from "lucide-react";
import { dateAfter, useRentals } from "../../lib/rental-store";
import { isEventDate, isGuestCount } from "../../lib/public-validation";

export function EditEventDetails() {
  const { eventPlan, setEventPlan, eventDate, setEventDate, address, setAddress } = useRentals();
  const patch = (value: Partial<typeof eventPlan>) => setEventPlan(previous => ({ ...previous, ...value }));
  const toggle = (value: string) => patch({ focus: eventPlan.focus.includes(value) ? eventPlan.focus.filter(item => item !== value) : [...eventPlan.focus, value] });
  const dateError = !!eventDate && !isEventDate(eventDate);
  const guestError = !!eventPlan.guests && !isGuestCount(eventPlan.guests, 10000);
  return <aside aria-labelledby="edit-details-heading" className="min-w-0 border border-border bg-secondary p-ds-lg lg:p-ds-xl">
    <span className="type-caption text-muted-foreground">02 / THE SETTING</span>
    <h2 id="edit-details-heading" tabIndex={-1} className="type-heading mt-ds-md">Set the scene.</h2>
    <p className="type-body mt-ds-md text-muted-foreground">A few details to make your recommendations more personal.</p>
    <form className="mt-ds-xl space-y-ds-lg" noValidate onSubmit={event => {
      event.preventDefault();
      if (dateError) { document.getElementById("edit-event-date")?.focus(); return; }
      if (guestError) { document.getElementById("edit-guests")?.focus(); return; }
      document.getElementById("edit-results-heading")?.focus();
    }}>
      <div className="ds-field">
        <label htmlFor="edit-event-date" className="ds-field-label inline-flex items-center gap-ds-sm"><CalendarDays size={15} aria-hidden="true" />Event date</label>
        <input id="edit-event-date" type="date" min={dateAfter(0)} value={eventDate} onChange={event => setEventDate(event.target.value)} className="ds-input w-full min-w-0" aria-invalid={dateError} aria-describedby={dateError ? "edit-date-error" : "edit-date-help"} />
        {dateError ? <p id="edit-date-error" role="alert" className="type-caption text-destructive">Choose today or a future event date.</p> : <p id="edit-date-help" className="type-caption text-muted-foreground">Optional while exploring. Dates are needed before adding rentals; the studio confirms final availability.</p>}
      </div>
      <div className="ds-field"><label htmlFor="edit-occasion" className="ds-field-label">Occasion</label><select id="edit-occasion" className="ds-input w-full" value={eventPlan.eventType} onChange={event => patch({ eventType: event.target.value })}><option>Wedding</option><option>Birthday or milestone</option><option>Shower or intimate gathering</option><option>Corporate celebration</option><option>Another lovely occasion</option></select></div>
      <div className="grid grid-cols-2 gap-ds-md">
        <div className="ds-field"><label htmlFor="edit-guests" className="ds-field-label">Guests</label><input id="edit-guests" type="number" inputMode="numeric" min="1" max="10000" step="1" placeholder="Optional" value={eventPlan.guests} onChange={event => patch({ guests: event.target.value })} aria-invalid={guestError} aria-describedby={guestError ? "edit-guests-error" : undefined} className="ds-input w-full min-w-0" /></div>
        <div className="ds-field"><label htmlFor="edit-setting" className="ds-field-label">Setting</label><select id="edit-setting" className="ds-input w-full min-w-0" value={eventPlan.setting} onChange={event => patch({ setting: event.target.value })}><option>Indoor</option><option>Outdoor</option><option>A little of both</option></select></div>
      </div>
      {guestError && <p id="edit-guests-error" role="alert" className="type-caption text-destructive">Enter 1–10,000 guests, or leave it blank.</p>}
      {eventPlan.guests && !guestError && <p className="type-caption text-muted-foreground">Guest count guides the atmosphere, not quantities. Choose rental quantities yourself.</p>}
      <div className="ds-field"><label htmlFor="edit-venue" className="ds-field-label">Venue / event address</label><input id="edit-venue" type="text" autoComplete="street-address" maxLength={300} value={address} onChange={event => setAddress(event.target.value)} placeholder="Venue name, setting, or address" className="ds-input w-full" /><p className="type-caption text-muted-foreground">A styling cue, not a delivery eligibility check.</p></div>
      <fieldset>
        <legend className="type-label mb-ds-sm">The moments to style</legend>
        <label className="type-caption flex min-h-11 cursor-pointer items-center gap-ds-sm"><input type="checkbox" checked={eventPlan.focus.includes("Reception tables")} onChange={() => toggle("Reception tables")} className="size-4 accent-primary" />Reception tables</label>
        <label className="type-caption flex min-h-11 cursor-pointer items-center gap-ds-sm"><input type="checkbox" checked={eventPlan.focus.includes("Ceremony moment")} onChange={() => toggle("Ceremony moment")} className="size-4 accent-primary" />Ceremony moment</label>
        <label className="type-caption flex min-h-11 cursor-pointer items-center gap-ds-sm"><input type="checkbox" checked={eventPlan.focus.includes("Candlelit atmosphere")} onChange={() => toggle("Candlelit atmosphere")} className="size-4 accent-primary" />Candlelit atmosphere</label>
        <label className="type-caption flex min-h-11 cursor-pointer items-center gap-ds-sm"><input type="checkbox" checked={eventPlan.focus.includes("Entrance & displays")} onChange={() => toggle("Entrance & displays")} className="size-4 accent-primary" />Entrance & displays</label>
      </fieldset>
      {eventPlan.setting !== "Indoor" && <p className="type-body border-t border-border pt-ds-md text-muted-foreground">Ask your venue about wind, flame, and installation rules before choosing outdoor pieces.</p>}
      <button type="submit" className="ds-button ds-button-primary min-h-12 w-full justify-between gap-ds-md whitespace-normal">Explore recommendations<ArrowDown size={16} className="shrink-0" aria-hidden="true" /></button>
      <p className="type-caption text-muted-foreground">Your details carry into your quote. Nothing is reserved at this stage.</p>
    </form>
  </aside>;
}
