import { useState } from "react";
import { ArrowRight, Check, GitCompareArrows, Save, Trash2 } from "lucide-react";
import { validScene, type SceneDraft } from "../../lib/compass";
import { editMoods, matchRentalPieces } from "../../lib/gardenia-matching";
import { useGardeniaEdit } from "../../lib/gardenia-edit";
import { dateAfter, displayDate, money, useRentals } from "../../lib/rental-store";
import { rentalRate } from "../../lib/quote";
import { isEventDate, isGuestCount } from "../../lib/public-validation";
import { useCompass } from "./CompassProvider";

const sceneKey = "gardenia-compass-scenarios-v1";
function savedScenes(): SceneDraft[] {
  try { const saved: unknown = JSON.parse(sessionStorage.getItem(sceneKey) || "[]"); return Array.isArray(saved) ? saved.filter(validScene).slice(0, 2) : []; } catch { return []; }
}

export function SceneSimulator() {
  const { products, cart, eventDate, setEventDate, eventPlan, setEventPlan, address, available } = useRentals();
  const { mood, chooseMood, ideas, recommendationPreferences, scoreDirection } = useGardeniaEdit();
  const { setView } = useCompass();
  const current: SceneDraft = { mood, date: eventDate, guests: eventPlan.guests, setting: eventPlan.setting };
  const [draft, setDraft] = useState<SceneDraft>(() => ({ ...current, mood: mood === "garden" ? "candlelit" : "garden" }));
  const [saved, setSaved] = useState<SceneDraft[]>(savedScenes);
  const [message, setMessage] = useState("");
  const dateError = !!draft.date && !isEventDate(draft.date);
  const guestError = !!draft.guests && !isGuestCount(draft.guests, 10000);
  const draftValid = !dateError && !guestError;
  const currentHasDate = isEventDate(eventDate);
  const draftHasDate = isEventDate(draft.date);
  const eligible = products.filter(product => product.active && Number.isFinite(product.price) && product.price >= 0 && product.stock > 0);
  const rank = (scene: SceneDraft) => matchRentalPieces({ products: eligible, cart, plan: { ...eventPlan, style: editMoods[scene.mood].style, guests: scene.guests, setting: scene.setting }, venue: address, mood: scene.mood, sourceText: ideas.map(idea => idea.text).join(" "), sourceLabel: "Shares design details with your saved ideas.", dismissed: [], hasDate: isEventDate(scene.date), available: id => available(id, scene.date), preferences: recommendationPreferences, eventDate: scene.date, learnedSimilarity: text => scoreDirection(text, scene.mood) }).slice(0, 3);
  const nowMatches = rank(current);
  const futureMatches = draftValid ? rank(draft) : [];
  const selected = cart.map(line => ({ line, product: products.find(product => product.id === line.productId) }));
  const conflictCount = (date: string) => selected.filter(({ line, product }) => !product?.active || !Number.isSafeInteger(line.quantity) || line.quantity < 1 || line.quantity > available(line.productId, date)).length;
  const subtotal = (date: string) => selected.reduce((sum, { line, product }) => sum + (product ? rentalRate(product, date) * line.quantity : 0), 0);
  const change = (value: Partial<SceneDraft>) => { setDraft(previous => ({ ...previous, ...value })); setMessage(""); };
  const store = (next: SceneDraft[]) => {
    try { sessionStorage.setItem(sceneKey, JSON.stringify(next)); setSaved(next); setMessage(next.length ? "Scenario saved for this tab. Your current event plan is unchanged." : "Saved scenarios cleared from this tab."); }
    catch { setMessage("This browser cannot save scenarios. Keep the comparison open or download your event brief."); }
  };
  const apply = () => {
    if (!draftValid) return;
    chooseMood(draft.mood);
    setEventDate(draft.date);
    setEventPlan(previous => ({ ...previous, style: editMoods[draft.mood].style, guests: draft.guests, setting: draft.setting }));
    setMessage("Direction applied to your event plan. Selected pieces and quantities are unchanged; review availability for the new date.");
  };
  return <div className="space-y-ds-xl">
    <header><span className="type-caption inline-flex items-center gap-ds-sm text-muted-foreground"><GitCompareArrows size={16} aria-hidden="true" />02 / EXPLORE A POSSIBILITY</span><h3 className="type-heading mt-ds-sm">What if the setting changed?</h3><p className="type-body mt-ds-md max-w-2xl text-muted-foreground">A side-by-side rehearsal, not a prediction. Nothing in your event plan changes until you apply it.</p></header>
    <div className="grid gap-ds-xl lg:grid-cols-2">
      <section aria-labelledby="scene-current-title" className="border border-border bg-secondary/40 p-ds-lg lg:p-ds-xl">
        <span className="type-caption text-muted-foreground">YOUR CURRENT DIRECTION</span>
        <h4 id="scene-current-title" className="type-heading mt-ds-md">{editMoods[current.mood].title}</h4>
        <div className="mt-ds-lg aspect-[2/1] overflow-hidden bg-muted"><img key={current.mood} src={editMoods[current.mood].image} alt={editMoods[current.mood].alt} className="h-full w-full object-cover" onError={event => { event.currentTarget.hidden = true; }} /></div>
        <dl className="mt-ds-lg grid grid-cols-2 gap-ds-md"><div><dt className="type-caption text-muted-foreground">Event date</dt><dd className="type-label mt-ds-xs">{eventDate ? displayDate(eventDate) : "Not yet chosen"}</dd></div><div><dt className="type-caption text-muted-foreground">Guests / setting</dt><dd className="type-label mt-ds-xs">{`${current.guests || "TBC"} · ${current.setting}`}</dd></div></dl>
        <div className="mt-ds-xl border-t border-border pt-ds-lg"><span className="type-label">{`${cart.length} selected designs · ${money(subtotal(currentHasDate ? eventDate : ""))} rental subtotal`}</span><p className="type-body mt-ds-sm text-muted-foreground">{!currentHasDate ? "Date not checked." : `${conflictCount(eventDate)} selected lines need availability review in the local calendar.`}</p></div>
        <h5 className="type-label mt-ds-xl">Suggested alongside your selection</h5>
        {nowMatches.length ? <ul className="mt-ds-sm divide-y divide-border">{nowMatches.map((match, index) => <li key={match.product.id} className={`flex justify-between gap-ds-md py-ds-sm ${match.className}`}><span className="type-caption">{match.product.name}</span><span className="type-caption shrink-0">{money(rentalRate(match.product, currentHasDate ? eventDate : ""))}</span></li>)}</ul> : <p className="type-body mt-ds-sm text-muted-foreground">No further matching published pieces.</p>}
      </section>
      <section aria-labelledby="scene-draft-title" className="border border-primary bg-background p-ds-lg lg:p-ds-xl">
        <span className="type-caption text-muted-foreground">YOUR WHAT-IF SCENARIO</span><h4 id="scene-draft-title" className="type-heading mt-ds-md">Another lovely possibility.</h4>
        <div className="mt-ds-lg grid gap-ds-md sm:grid-cols-2">
          <div className="ds-field sm:col-span-2"><label htmlFor="compass-sim-mood" className="ds-field-label">Mood</label><select id="compass-sim-mood" className="ds-input min-h-12 w-full" value={draft.mood} onChange={event => change({ mood: event.target.value as SceneDraft["mood"] })}><option value="romantic">Timeless romance</option><option value="garden">Garden poetry</option><option value="sculptural">Sculpted simplicity</option><option value="candlelit">Candlelit intimacy</option></select></div>
          <div className="ds-field"><label htmlFor="compass-sim-date" className="ds-field-label">Try another date</label><input id="compass-sim-date" className="ds-input min-h-12 w-full min-w-0" type="date" min={dateAfter(0)} value={draft.date} aria-invalid={dateError} aria-describedby={dateError ? "compass-sim-date-error" : undefined} onChange={event => change({ date: event.target.value })} />{dateError && <p id="compass-sim-date-error" className="type-body text-destructive">Choose today or a future date.</p>}</div>
          <div className="ds-field"><label htmlFor="compass-sim-guests" className="ds-field-label">Guest count</label><input id="compass-sim-guests" className="ds-input min-h-12 w-full min-w-0" type="number" inputMode="numeric" min="1" max="10000" step="1" value={draft.guests} onChange={event => change({ guests: event.target.value })} aria-invalid={guestError} aria-describedby={guestError ? "compass-sim-guests-error" : undefined} />{guestError && <p id="compass-sim-guests-error" className="type-body text-destructive">Use a whole number from 1 to 10,000.</p>}</div>
          <div className="ds-field sm:col-span-2"><label htmlFor="compass-sim-setting" className="ds-field-label">Setting</label><select id="compass-sim-setting" className="ds-input min-h-12 w-full" value={draft.setting} onChange={event => change({ setting: event.target.value })}><option>Indoor</option><option>Outdoor</option><option>A little of both</option></select></div>
        </div>
        <div className="mt-ds-xl border-t border-border pt-ds-lg" aria-live="polite"><h5 className="type-label">{`${money(subtotal(draftHasDate ? draft.date : ""))} selected-piece rental subtotal`}</h5><p className="type-body mt-ds-sm text-muted-foreground">{!draftValid ? "Correct the scenario details to compare." : !draftHasDate ? "Choose a date to compare stock and date-specific rates." : `${conflictCount(draft.date)} selected lines need availability review on this date.`}</p><p className="type-body mt-ds-sm text-muted-foreground">{draft.setting !== "Indoor" ? "Ask the venue about weather cover, candle policy, and installation restrictions." : "Confirm access times and installation requirements with the venue."}</p></div>
        <h5 className="type-label mt-ds-xl">Suggestions in this scenario</h5>
        {futureMatches.length ? <ul className="mt-ds-sm divide-y divide-border">{futureMatches.map((match, index) => <li key={match.product.id} className={`py-ds-sm ${match.className}`}><div className="flex justify-between gap-ds-md"><span className="type-caption">{match.product.name}</span><span className="type-caption shrink-0">{money(rentalRate(match.product, draftHasDate ? draft.date : ""))}</span></div><span className="type-caption mt-ds-xs block text-muted-foreground">{draftHasDate ? match.remaining === 0 ? "Unavailable in local calendar" : `${match.remaining} in local calendar` : "Availability unchecked"}</span></li>)}</ul> : <p className="type-body mt-ds-sm text-muted-foreground">{draftValid ? "No matching published pieces for this direction." : "Awaiting valid scenario details."}</p>}
        <div className="mt-ds-xl flex flex-wrap gap-ds-sm"><button type="button" onClick={apply} disabled={!draftValid} className="ds-button ds-button-primary min-h-12 gap-ds-md">Apply this direction<ArrowRight size={16} aria-hidden="true" /></button><button type="button" onClick={() => store([draft, ...saved.filter(scene => JSON.stringify(scene) !== JSON.stringify(draft))].slice(0, 2))} disabled={!draftValid} className="ds-button ds-button-secondary min-h-12 gap-ds-sm"><Save size={15} aria-hidden="true" />Save scenario</button></div>
      </section>
    </div>
    <p className="type-body text-muted-foreground">Subtotals include selected rental pieces only, not suggested additions, tax, delivery, or other charges. Local calendar checks are not reservations.</p>
    <p role="status" className="type-body flex items-start gap-ds-sm text-accent-foreground">{message && <Check size={18} className="mt-ds-xs shrink-0" aria-hidden="true" />}{message}</p>
    {saved.length > 0 && <section className="border-t border-border pt-ds-lg" aria-labelledby="saved-scenes-title"><div className="flex items-center justify-between gap-ds-md"><h4 id="saved-scenes-title" className="type-label">Kept for comparison · this tab only</h4><button type="button" onClick={() => store([])} className="type-caption inline-flex min-h-11 items-center gap-ds-sm underline"><Trash2 size={14} aria-hidden="true" />Clear scenarios</button></div><div className="mt-ds-md flex flex-wrap gap-ds-sm">{saved.map((scene, index) => <button key={JSON.stringify(scene)} type="button" onClick={() => { setDraft(scene); setMessage("Saved scenario loaded for comparison. Not applied to your plan."); }} className="ds-button ds-button-secondary min-h-12 whitespace-normal text-left"><span className="type-label">{`${editMoods[scene.mood].title} · ${scene.date ? displayDate(scene.date) : "Date TBC"} · ${scene.guests || "TBC"} guests`}</span></button>)}</div></section>}
    <button type="button" onClick={() => setView("prepare")} className="type-label inline-flex min-h-11 items-center gap-ds-md underline underline-offset-4">Check the practical details<ArrowRight size={16} aria-hidden="true" /></button>
  </div>;
}
