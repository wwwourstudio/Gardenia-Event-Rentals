import { Check } from "lucide-react";
import { dateAfter, useRentals } from "../../lib/rental-store";
import { useGardeniaEdit } from "../../lib/gardenia-edit";
import { editMoods } from "../../lib/gardenia-matching";
import { isEventDate, isGuestCount } from "../../lib/public-validation";
import type { VenueRules } from "../../lib/celebration-notebook";

export function OccasionStep() {
  const { eventPlan, setEventPlan, eventDate, setEventDate } = useRentals();
  const patch = (value: Partial<typeof eventPlan>) => setEventPlan(previous => ({ ...previous, ...value }));
  const dateError = !!eventDate && !isEventDate(eventDate);
  const guestError = !!eventPlan.guests && !isGuestCount(eventPlan.guests, 10000);
  return <section aria-labelledby="compass-step-title">
    <span className="type-caption text-muted-foreground">01 / THE OCCASION</span>
    <h3 id="compass-step-title" tabIndex={-1} className="compass-step-title type-heading mt-ds-sm">Let’s start with your day.</h3>
    <p className="type-body mt-ds-sm max-w-xl text-muted-foreground">Start with what you know. You can leave the rest open and edit any detail later.</p>
    <div className="compass-field-grid mt-ds-xl grid grid-cols-2 gap-ds-lg">
      <div className="ds-field"><label htmlFor="compass-occasion" className="ds-field-label">What are you celebrating?</label><select id="compass-occasion" className="ds-input min-h-12 w-full" value={eventPlan.eventType} onChange={event => patch({ eventType: event.target.value })}><option>Wedding</option><option>Birthday or milestone</option><option>Shower or intimate gathering</option><option>Corporate celebration</option><option>Another lovely occasion</option></select></div>
      <div className="ds-field"><label htmlFor="compass-plan-date" className="ds-field-label">Event date <span className="type-caption text-muted-foreground">· optional</span></label><input id="compass-plan-date" type="date" min={dateAfter(0)} value={eventDate} onChange={event => setEventDate(event.target.value)} aria-invalid={dateError} aria-describedby={dateError ? "compass-date-error" : "compass-date-hint"} className="ds-input min-h-12 w-full min-w-0" />{dateError && <p id="compass-date-error" className="type-caption text-destructive" role="alert">Choose today or a future date, or clear this field.</p>}</div>
      <div className="ds-field"><label htmlFor="compass-guests" className="ds-field-label">Guest count <span className="type-caption text-muted-foreground">· optional</span></label><input id="compass-guests" type="number" inputMode="numeric" min="1" max="10000" step="1" placeholder="An estimate is lovely" value={eventPlan.guests} onChange={event => patch({ guests: event.target.value })} aria-invalid={guestError} aria-describedby={guestError ? "compass-guests-error" : undefined} className="ds-input min-h-12 w-full min-w-0" />{guestError && <p id="compass-guests-error" className="type-caption text-destructive" role="alert">Enter 1–10,000 guests, or leave it blank.</p>}</div>
      <div className="ds-field"><label htmlFor="compass-fulfillment" className="ds-field-label">Rental preference</label><select id="compass-fulfillment" value={eventPlan.fulfillment} onChange={event => patch({ fulfillment: event.target.value as typeof eventPlan.fulfillment })} className="ds-input min-h-12 w-full"><option value="delivery">Delivery</option><option value="pickup">Studio pickup</option></select></div>
    </div>
    <div className="mt-ds-xl border-l border-border pl-ds-md">
      <span className="type-label block">Still finding your date? That’s perfectly fine.</span>
      <p id="compass-date-hint" className="type-body mt-ds-xs max-w-xl text-muted-foreground">Keep exploring without one. A date is only needed to add rentals; the studio confirms availability and delivery.</p>
    </div>
  </section>;
}

export function DirectionStep() {
  const { mood, chooseMood, sourceAlbum, image, ideas } = useGardeniaEdit();
  return <section aria-labelledby="compass-step-title">
    <span className="type-caption text-muted-foreground">02 / YOUR DIRECTION</span>
    <h3 id="compass-step-title" tabIndex={-1} className="compass-step-title type-heading mt-ds-sm">What feels like you?</h3>
    <p className="type-body mt-ds-sm max-w-xl text-muted-foreground">Choose the feeling you’re drawn to. It guides your rental suggestions, not a final decision.</p>
    <fieldset className="mt-ds-lg">
      <legend className="sr-only">Choose your celebration’s mood</legend>
      <div className="compass-mood-grid grid grid-cols-2 gap-ds-md">
        <button type="button" aria-pressed={mood === "romantic"} onClick={() => chooseMood("romantic")} className="compass-mood-choice relative flex min-h-24 items-center gap-ds-md border border-input bg-background p-ds-sm text-left text-foreground hover:bg-secondary aria-pressed:border-primary aria-pressed:bg-secondary"><img src={editMoods.romantic.image} alt="" className="size-16 shrink-0 bg-muted object-cover" onError={event => { event.currentTarget.hidden = true; }} /><span className="min-w-0 pr-ds-md"><span className="type-label block">Timeless romance</span><span className="type-caption mt-ds-xs block text-muted-foreground">Soft layers. Quiet grandeur.</span></span>{mood === "romantic" && <Check size={15} className="absolute right-ds-sm top-ds-sm" aria-hidden="true" />}</button>
        <button type="button" aria-pressed={mood === "garden"} onClick={() => chooseMood("garden")} className="compass-mood-choice relative flex min-h-24 items-center gap-ds-md border border-input bg-background p-ds-sm text-left text-foreground hover:bg-secondary aria-pressed:border-primary aria-pressed:bg-secondary"><img src={editMoods.garden.image} alt="" className="size-16 shrink-0 bg-muted object-cover" onError={event => { event.currentTarget.hidden = true; }} /><span className="min-w-0 pr-ds-md"><span className="type-label block">Garden poetry</span><span className="type-caption mt-ds-xs block text-muted-foreground">Natural texture. Airy flowers.</span></span>{mood === "garden" && <Check size={15} className="absolute right-ds-sm top-ds-sm" aria-hidden="true" />}</button>
        <button type="button" aria-pressed={mood === "sculptural"} onClick={() => chooseMood("sculptural")} className="compass-mood-choice relative flex min-h-24 items-center gap-ds-md border border-input bg-background p-ds-sm text-left text-foreground hover:bg-secondary aria-pressed:border-primary aria-pressed:bg-secondary"><img src={editMoods.sculptural.image} alt="" className="size-16 shrink-0 bg-muted object-cover" onError={event => { event.currentTarget.hidden = true; }} /><span className="min-w-0 pr-ds-md"><span className="type-label block">Sculpted simplicity</span><span className="type-caption mt-ds-xs block text-muted-foreground">Clean lines. Room to breathe.</span></span>{mood === "sculptural" && <Check size={15} className="absolute right-ds-sm top-ds-sm" aria-hidden="true" />}</button>
        <button type="button" aria-pressed={mood === "candlelit"} onClick={() => chooseMood("candlelit")} className="compass-mood-choice relative flex min-h-24 items-center gap-ds-md border border-input bg-background p-ds-sm text-left text-foreground hover:bg-secondary aria-pressed:border-primary aria-pressed:bg-secondary"><img src={editMoods.candlelit.image} alt="" className="size-16 shrink-0 bg-muted object-cover" onError={event => { event.currentTarget.hidden = true; }} /><span className="min-w-0 pr-ds-md"><span className="type-label block">After the last light</span><span className="type-caption mt-ds-xs block text-muted-foreground">Candlelight. Warm reflections.</span></span>{mood === "candlelit" && <Check size={15} className="absolute right-ds-sm top-ds-sm" aria-hidden="true" />}</button>
      </div>
    </fieldset>
    <p className="type-caption mt-ds-lg text-muted-foreground">{sourceAlbum ? `Your gallery reference: ${sourceAlbum.title}.` : image ? `Your uploaded palette is also considered: ${image.palette.direction}.` : ideas.length ? `${ideas.length} saved notebook references also inform your suggestions.` : "A starting suggestion is selected. Change your mind at any time."}</p>
  </section>;
}

export function VenueStep() {
  const { eventPlan, setEventPlan, address, setAddress } = useRentals();
  const { venueRules, setVenueRules } = useGardeniaEdit();
  return <section aria-labelledby="compass-step-title">
    <span className="type-caption text-muted-foreground">03 / YOUR SETTING</span>
    <h3 id="compass-step-title" tabIndex={-1} className="compass-step-title type-heading mt-ds-sm">Where it comes together.</h3>
    <p className="type-body mt-ds-sm max-w-xl text-muted-foreground">A little context helps. “Not yet known” is a useful answer, too.</p>
    <div className="compass-field-grid mt-ds-lg grid grid-cols-2 gap-ds-md">
      <div className="ds-field col-span-2"><label htmlFor="compass-venue" className="ds-field-label">Venue name / event address <span className="type-caption text-muted-foreground">· optional</span></label><input id="compass-venue" type="text" autoComplete="street-address" maxLength={300} placeholder="Where are you imagining your celebration?" value={address} onChange={event => setAddress(event.target.value)} className="ds-input min-h-12 w-full" /></div>
      <div className="ds-field"><label htmlFor="compass-setting" className="ds-field-label">Setting</label><select id="compass-setting" value={eventPlan.setting} onChange={event => setEventPlan(previous => ({ ...previous, setting: event.target.value }))} className="ds-input min-h-12 w-full"><option>Indoor</option><option>Outdoor</option><option>A little of both</option></select></div>
      <div className="ds-field"><label htmlFor="compass-flame" className="ds-field-label">Open flames</label><select id="compass-flame" value={venueRules.flame} onChange={event => setVenueRules({ ...venueRules, flame: event.target.value as VenueRules["flame"] })} className="ds-input min-h-12 w-full"><option value="unknown">Not yet known</option><option value="permitted">Venue permits</option><option value="restricted">Restricted</option></select></div>
      <div className="ds-field"><label htmlFor="compass-access" className="ds-field-label">Venue access</label><select id="compass-access" value={venueRules.access} onChange={event => setVenueRules({ ...venueRules, access: event.target.value as VenueRules["access"] })} className="ds-input min-h-12 w-full"><option value="unknown">Not yet known</option><option value="level">Level access</option><option value="restricted">Steps / narrow access</option></select></div>
      <div className="ds-field"><label htmlFor="compass-weather" className="ds-field-label">Weather backup</label><select id="compass-weather" value={venueRules.weather} onChange={event => setVenueRules({ ...venueRules, weather: event.target.value as VenueRules["weather"] })} className="ds-input min-h-12 w-full"><option value="unknown">Not yet known</option><option value="covered">Covered backup</option><option value="exposed">No cover</option></select></div>
    </div>
    <p className="type-body mt-ds-lg max-w-xl border-l border-border pl-ds-md text-muted-foreground">Not sure about a venue rule? Leave it open. These notes help the studio review suitability and delivery; they aren’t verified approvals.</p>
  </section>;
}
