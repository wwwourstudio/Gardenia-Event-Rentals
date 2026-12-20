import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { dateAfter, displayDate, money, useRentals } from "../../lib/rental-store";
import { rentalRate } from "../../lib/quote";
import { useGardeniaEdit } from "../../lib/gardenia-edit";
import { editMoods, type EditMood } from "../../lib/gardenia-matching";
import { isEventDate, isGuestCount } from "../../lib/public-validation";
import { useCompassSourcePath } from "./useCompassSourcePath";

export function CompassScenarioStep() {
  const { mood, chooseMood } = useGardeniaEdit();
  const sourcePath = useCompassSourcePath();
  const { eventPlan, setEventPlan, eventDate, setEventDate, cart, products, available } = useRentals();
  const [draft, setDraft] = useState({ mood, date: eventDate, guests: eventPlan.guests, setting: eventPlan.setting });
  const [message, setMessage] = useState("");
  const dateError = !!draft.date && !isEventDate(draft.date);
  const guestError = !!draft.guests && !isGuestCount(draft.guests, 10000);
  const subtotal = cart.reduce((sum, line) => { const product = products.find(item => item.id === line.productId); return sum + (product ? rentalRate(product, draft.date) * line.quantity : 0); }, 0);
  const conflicts = cart.filter(line => { const product = products.find(item => item.id === line.productId); return !product?.active || !Number.isSafeInteger(line.quantity) || line.quantity < 1 || (isEventDate(draft.date) && line.quantity > available(line.productId, draft.date)); }).length;
  const change = (patch: Partial<typeof draft>) => { setDraft(previous => ({ ...previous, ...patch })); setMessage(""); };
  return <section aria-labelledby="compass-step-title">
    <span className="type-caption text-muted-foreground">A LITTLE WHAT-IF / OPTIONAL</span>
    <h3 id="compass-step-title" tabIndex={-1} className="compass-step-title type-heading mt-ds-sm">Try another possibility.</h3>
    <p className="type-body mt-ds-sm max-w-xl text-muted-foreground">Your current plan stays untouched until you choose to apply.</p>
    <p className="type-caption mt-ds-md border-l border-border pl-ds-md text-muted-foreground">{`Current: ${editMoods[mood].title} · ${isEventDate(eventDate) ? displayDate(eventDate) : "date open"} · ${eventPlan.guests || "unconfirmed"} guests`}</p>
    <div className="compass-field-grid mt-ds-lg grid grid-cols-2 gap-ds-md">
      <div className="ds-field"><label className="ds-field-label" htmlFor="compass-scenario-mood">Another direction</label><select id="compass-scenario-mood" value={draft.mood} onChange={event => change({ mood: event.target.value as EditMood })} className="ds-input min-h-12 w-full"><option value="romantic">Timeless romance</option><option value="garden">Garden poetry</option><option value="sculptural">Sculpted simplicity</option><option value="candlelit">After the last light</option></select></div>
      <div className="ds-field"><label className="ds-field-label" htmlFor="compass-scenario-date">Another date</label><input id="compass-scenario-date" type="date" min={dateAfter(0)} value={draft.date} onChange={event => change({ date: event.target.value })} aria-invalid={dateError} aria-describedby={dateError ? "compass-scenario-date-error" : undefined} className="ds-input min-h-12 w-full min-w-0" />{dateError && <p id="compass-scenario-date-error" role="alert" className="type-caption text-destructive">Choose a future date or clear the field.</p>}</div>
      <div className="ds-field"><label className="ds-field-label" htmlFor="compass-scenario-guests">Guests</label><input id="compass-scenario-guests" type="number" min="1" max="10000" step="1" value={draft.guests} onChange={event => change({ guests: event.target.value })} aria-invalid={guestError} aria-describedby={guestError ? "compass-scenario-guests-error" : undefined} className="ds-input min-h-12 w-full min-w-0" />{guestError && <p id="compass-scenario-guests-error" role="alert" className="type-caption text-destructive">Enter 1–10,000, or leave blank.</p>}</div>
      <div className="ds-field"><label className="ds-field-label" htmlFor="compass-scenario-setting">Setting</label><select id="compass-scenario-setting" value={draft.setting} onChange={event => change({ setting: event.target.value })} className="ds-input min-h-12 w-full"><option>Indoor</option><option>Outdoor</option><option>A little of both</option></select></div>
    </div>
    {!dateError && !guestError && <p className="type-caption mt-ds-md text-muted-foreground">{`${money(subtotal)} rental subtotal for your unchanged selection · ${conflicts ? `${conflicts} selection(s) need review` : isEventDate(draft.date) ? "local calendar checked; studio confirmation needed" : "availability unchecked without a date"}. Not a prediction.`}</p>}
    <div className="mt-ds-md flex flex-wrap items-center gap-ds-md"><button type="button" disabled={dateError || guestError} onClick={() => { if (dateError || guestError) return; chooseMood(draft.mood); setEventDate(draft.date); setEventPlan(previous => ({ ...previous, style: editMoods[draft.mood].style, guests: draft.guests, setting: draft.setting })); setMessage("Applied to your event plan. Pieces and quantities are unchanged; review availability."); }} className="ds-button ds-button-secondary min-h-12">Apply to my plan</button><Link to={`/compass-tools?tool=simulate&from=${encodeURIComponent(sourcePath)}`} className="type-label inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4">Full comparison & saved scenarios<ArrowUpRight size={15} aria-hidden="true" /></Link></div>
    <p role="status" className="type-caption mt-ds-sm text-muted-foreground">{message}</p>
  </section>;
}
