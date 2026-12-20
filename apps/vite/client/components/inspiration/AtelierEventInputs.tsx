import { useEffect, useState, type FormEvent } from "react";
import { ArrowDown, Check, ChevronDown, SlidersHorizontal } from "lucide-react";
import { useGardeniaEdit } from "../../lib/gardenia-edit";
import { dateAfter, useRentals } from "../../lib/rental-store";
import { isEventDate, isGuestCount } from "../../lib/public-validation";
import { useBrowserJepa } from "../../lib/browser-jepa";
import { assetPath } from "../../lib/assets";

export function AtelierEventInputs({ onBuild }: { onBuild: () => void }) {
  const { eventPlan: storedPlan, setEventPlan, eventDate: storedDate, setEventDate: persistDate, address: storedAddress, setAddress: persistAddress } = useRentals();
  const { recommendationPreferences, updateRecommendationPreferences, guidanceNotice, restore, atelierDraftError, setAtelierDraftError, atelierDraft, setAtelierDraft } = useGardeniaEdit();
  const [eventPlan, setDraftPlan] = useState(atelierDraft?.plan ?? storedPlan);
  const [eventDate, setDraftDate] = useState(atelierDraft?.date ?? storedDate);
  const [address, setDraftAddress] = useState(atelierDraft?.address ?? storedAddress);
  const model = useBrowserJepa();
  const [price, setPrice] = useState(recommendationPreferences.maximumUnitPrice);
  const [attempted, setAttempted] = useState(false);
  const [built, setBuilt] = useState(false);
  useEffect(() => {
    if (!atelierDraftError) { setDraftPlan(storedPlan); setDraftDate(storedDate); setDraftAddress(storedAddress); }
  }, [storedPlan, storedDate, storedAddress, atelierDraftError]);
  useEffect(() => {
    if (atelierDraftError) setAtelierDraft({ plan: eventPlan, date: eventDate, address });
  }, [eventPlan, eventDate, address, atelierDraftError, setAtelierDraft]);
  useEffect(() => {
    if (!atelierDraftError) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ""; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [atelierDraftError]);
  useEffect(() => { setPrice(recommendationPreferences.maximumUnitPrice); }, [recommendationPreferences.maximumUnitPrice]);
  const trySave = (save: () => void) => {
    if (atelierDraftError) return;
    try { save(); }
    catch { setAtelierDraftError("Your latest details could not be saved in this browser. Inputs are kept open here; restore browser storage and select “Retry & show matches” before downloading or continuing. Don’t leave this page yet."); }
  };
  const patch = (value: Partial<typeof eventPlan>) => { setDraftPlan(previous => ({ ...previous, ...value })); trySave(() => setEventPlan(previous => ({ ...previous, ...value }))); setBuilt(false); };
  const setEventDate = (value: string) => { setDraftDate(value); trySave(() => persistDate(value)); };
  const setAddress = (value: string) => { setDraftAddress(value); trySave(() => persistAddress(value)); };
  const toggle = (value: string) => patch({ focus: eventPlan.focus.includes(value) ? eventPlan.focus.filter(item => item !== value) : [...eventPlan.focus, value] });
  const dateError = !!eventDate && !isEventDate(eventDate);
  const guestError = !!eventPlan.guests && !isGuestCount(eventPlan.guests, 10000);
  const priceError = price !== "" && (!/^\d+(\.\d{1,2})?$/.test(price) || Number(price) > 1000000);
  const downloadUnsaved = () => {
    try {
      const text = ["GARDENIA / UNSAVED EVENT DRAFT", "Not sent to the studio. No inventory is reserved.", `Occasion: ${eventPlan.eventType}`, `Date: ${eventDate || "Undecided"}`, `Guests: ${eventPlan.guests || "Undecided"}`, `Setting: ${eventPlan.setting}`, `Venue: ${address || "Undecided"}`, `Focus: ${eventPlan.focus.join(", ")}`, "", "NOTES", eventPlan.notes].join("\n");
      const url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
      const link = document.createElement("a"); link.href = url; link.download = "Gardenia-unsaved-event-details.txt";
      document.body.appendChild(link); link.click(); link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch { setAtelierDraftError("The draft file couldn’t be created. Copy your notes from this form before leaving; your inputs are still here."); }
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    setAttempted(true);
    const invalid = dateError ? "edit-event-date" : guestError ? "atelier-guests" : priceError ? "atelier-unit-limit" : "";
    if (invalid) { document.getElementById(invalid)?.focus(); return; }
    try {
      setEventPlan(previous => ({ ...previous, notes: eventPlan.notes, focus: eventPlan.focus, guests: eventPlan.guests, setting: eventPlan.setting, eventType: eventPlan.eventType }));
      persistDate(eventDate); persistAddress(address);
      setAtelierDraftError("");
      setAtelierDraft(null);
    } catch {
      setAtelierDraftError("Your details could not be saved. They are still in this form. Restore browser storage and retry before leaving; matches, downloads and inquiries would otherwise use older details.");
      requestAnimationFrame(() => document.getElementById("atelier-draft-error")?.focus());
      return;
    }
    if (price !== recommendationPreferences.maximumUnitPrice) updateRecommendationPreferences({ ...recommendationPreferences, maximumUnitPrice: price }, "/inspiration");
    setBuilt(true);
    onBuild();
  };
  return <form noValidate onSubmit={submit} aria-labelledby="atelier-event-heading" className="atelier-event-form mt-ds-xl border border-border bg-secondary p-ds-lg lg:p-ds-xl">
    {atelierDraftError && <div className="mb-ds-lg"><p id="atelier-draft-error" tabIndex={-1} role="alert" className="type-body border-l-2 border-destructive bg-background p-ds-md text-destructive">{atelierDraftError}</p><button type="button" onClick={downloadUnsaved} className="ds-button ds-button-secondary mt-ds-sm">Download unsaved details</button></div>}
    <div className="atelier-event-story grid gap-ds-xl lg:grid-cols-12">
      <div className="lg:col-span-8">
        <h3 id="atelier-event-heading" className="type-heading atelier-card-heading">Your event, in a few words.</h3>
        <div className="ds-field mt-ds-lg">
          <label htmlFor="atelier-notes" className="ds-field-label">What are you imagining?</label>
          <textarea id="atelier-notes" value={eventPlan.notes} onChange={event => patch({ notes: event.target.value })} rows={3} maxLength={4000} placeholder="An intimate garden reception with gold candlelight, white flowers and a statement ceremony arch…" aria-describedby="atelier-notes-hint" className="ds-input w-full bg-background" />
          <p id="atelier-notes-hint" className="type-caption text-muted-foreground">Your notes travel with your brief. The studio reviews special requests.</p>
        </div>
        <fieldset className="mt-ds-lg">
          <legend className="type-label mb-ds-sm">What would you like to style?</legend>
          <div className="flex flex-wrap gap-ds-sm">
            <label className="type-label flex min-h-12 cursor-pointer items-center gap-ds-sm border border-input bg-background px-ds-md"><input type="checkbox" checked={eventPlan.focus.includes("Reception tables")} onChange={() => toggle("Reception tables")} className="size-4 accent-primary" />Reception tables</label>
            <label className="type-label flex min-h-12 cursor-pointer items-center gap-ds-sm border border-input bg-background px-ds-md"><input type="checkbox" checked={eventPlan.focus.includes("Ceremony moment")} onChange={() => toggle("Ceremony moment")} className="size-4 accent-primary" />Ceremony</label>
            <label className="type-label flex min-h-12 cursor-pointer items-center gap-ds-sm border border-input bg-background px-ds-md"><input type="checkbox" checked={eventPlan.focus.includes("Candlelit atmosphere")} onChange={() => toggle("Candlelit atmosphere")} className="size-4 accent-primary" />Candlelight</label>
            <label className="type-label flex min-h-12 cursor-pointer items-center gap-ds-sm border border-input bg-background px-ds-md"><input type="checkbox" checked={eventPlan.focus.includes("Photo backdrop")} onChange={() => toggle("Photo backdrop")} className="size-4 accent-primary" />Backdrops</label>
          </div>
        </fieldset>
      </div>
      <figure className="lg:col-span-4">
        <div className="aspect-[4/3] overflow-hidden bg-background"><img src={assetPath("mercury-stock/adobe-stock-175198869-2e8faeab5d5e.jpg")} alt="Hands gathering flowers into a bouquet" loading="lazy" width={600} height={450} className="h-full w-full object-cover" onError={event => { event.currentTarget.hidden = true; }} /></div>
        <figcaption className="type-caption mt-ds-sm text-muted-foreground">A creative starting point. Refined with the studio.</figcaption>
      </figure>
    </div>
    <div className="atelier-event-fields mt-ds-xl grid gap-ds-md border-t border-border pt-ds-lg sm:grid-cols-2 lg:grid-cols-4">
      <div className="ds-field"><label htmlFor="edit-event-date" className="ds-field-label">Event date · optional</label><input id="edit-event-date" type="date" min={dateAfter(0)} value={eventDate} onChange={event => { setEventDate(event.target.value); setBuilt(false); }} aria-invalid={dateError} aria-describedby={dateError ? "atelier-date-error" : "atelier-date-hint"} className="ds-input min-h-12 w-full min-w-0 bg-background" />{dateError && <p id="atelier-date-error" role="alert" className="type-caption text-destructive">Choose today or a future date, or leave blank.</p>}</div>
      <div className="ds-field"><label htmlFor="atelier-guests" className="ds-field-label">Guests · optional</label><input id="atelier-guests" type="number" inputMode="numeric" min="1" max="10000" step="1" value={eventPlan.guests} onChange={event => patch({ guests: event.target.value })} placeholder="e.g. 80" aria-invalid={guestError} aria-describedby={guestError ? "atelier-guests-error" : undefined} className="ds-input min-h-12 w-full min-w-0 bg-background" />{guestError && <p id="atelier-guests-error" role="alert" className="type-caption text-destructive">Enter a whole count from 1–10,000, or leave blank.</p>}</div>
      <div className="ds-field"><label htmlFor="atelier-setting" className="ds-field-label">Setting</label><select id="atelier-setting" value={eventPlan.setting} onChange={event => patch({ setting: event.target.value })} className="ds-input min-h-12 w-full bg-background"><option>Indoor</option><option>Outdoor</option><option>A little of both</option></select></div>
      <div className="ds-field"><label htmlFor="atelier-unit-limit" className="ds-field-label">Maximum per rental unit ($)</label><input id="atelier-unit-limit" inputMode="decimal" value={price} onChange={event => { setPrice(event.target.value); setBuilt(false); }} placeholder="No limit" aria-invalid={attempted && priceError} aria-describedby="atelier-price-hint" className="ds-input min-h-12 w-full bg-background" />{attempted && priceError && <p role="alert" className="type-caption text-destructive">Enter 0–1,000,000 with up to two decimals, or leave blank.</p>}</div>
    </div>
    <div className="mt-ds-sm grid gap-ds-sm lg:grid-cols-2"><p id="atelier-date-hint" className="type-caption text-muted-foreground">Dates guide rates; availability needs confirmation.</p><p id="atelier-price-hint" className="type-caption text-muted-foreground">Per-item limit, not an event budget. Excludes price-on-request items.</p></div>
    <details className="mt-ds-md border-t border-border">
      <summary className="type-label flex min-h-12 cursor-pointer list-none items-center justify-between gap-ds-md"><span>Occasion & venue</span><ChevronDown size={16} aria-hidden="true" /></summary>
      <div className="grid gap-ds-md pb-ds-lg md:grid-cols-2">
        <div className="ds-field"><label htmlFor="atelier-occasion" className="ds-field-label">Occasion</label><select id="atelier-occasion" value={eventPlan.eventType} onChange={event => patch({ eventType: event.target.value })} className="ds-input min-h-12 w-full bg-background"><option>Wedding</option><option>Birthday or milestone</option><option>Shower or intimate gathering</option><option>Corporate celebration</option><option>Another lovely occasion</option></select></div>
        <div className="ds-field"><label htmlFor="atelier-venue" className="ds-field-label">Venue or address · optional</label><input id="atelier-venue" value={address} onChange={event => { setAddress(event.target.value); setBuilt(false); }} maxLength={300} autoComplete="street-address" placeholder="Venue name or location" className="ds-input min-h-12 w-full bg-background" /><p className="type-caption text-muted-foreground">A styling cue, not a delivery eligibility check.</p></div>
      </div>
    </details>
    <div className="mt-ds-md flex flex-wrap items-center justify-between gap-ds-md border-t border-border pt-ds-lg">
      <p role="status" className="type-caption flex items-center gap-ds-sm text-muted-foreground">{built && <Check size={16} aria-hidden="true" />}<span>{built ? "Your edit is updated below. Your existing saved ideas and quote are unchanged." : "Everything is optional. Start with a direction and refine as you go."}</span></p>
      <div className="flex flex-wrap items-center gap-ds-md"><button type="button" onClick={() => { updateRecommendationPreferences({ ...recommendationPreferences, excludedCategories: [], hiddenProducts: [], maximumUnitPrice: "", availableOnly: false }, "/inspiration"); setPrice(""); restore(); setBuilt(false); }} className="type-label min-h-12 underline underline-offset-4">Reset rental filters</button><button type="submit" className="ds-button ds-button-primary min-h-12 gap-ds-lg"><span>{atelierDraftError ? "Retry & continue" : "Continue to board"}</span><ArrowDown size={16} aria-hidden="true" /></button></div>
    </div>
    <p className="type-caption mt-ds-md text-muted-foreground"><SlidersHorizontal size={14} className="mr-ds-xs inline" aria-hidden="true" /><span>{model.active ? "Prototype suggestions · Local text model and styling rules." : "Prototype suggestions · Styling rules, not an active learned model."}</span> <a href="#atelier-settings" className="underline underline-offset-4">Settings & limits</a></p>
    {guidanceNotice && <p role="status" className="type-caption mt-ds-md text-muted-foreground">{guidanceNotice}</p>}
  </form>;
}
