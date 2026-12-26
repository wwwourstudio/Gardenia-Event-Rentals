import { setManualTableCount } from "../lib/table-planning";
import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, Check, Flower2, Plus, RotateCcw } from "lucide-react";
import { gardeniaBrand } from "../lib/gardenia-brand";
import { recommendRentals } from "../lib/rental-recommendations";
import { dateAfter, money, useRentals } from "../lib/rental-store";

export function RentalAssistant() {
  const { products, cart, available, eventDate, setEventDate, eventPlan, setEventPlan, address, setAddress, addToCart, settings, subtotal, rate } = useRentals();
  const [step, setStep] = useState(0);
  const [error, setError] = useState("");
  const [addedIds, setAddedIds] = useState<string[]>([]);
  const panel = useRef<HTMLDivElement>(null);
  const patch = (values: Partial<typeof eventPlan>) => setEventPlan(plan => ({ ...plan, ...values }));
  const move = (next: number) => { setStep(next); setError(""); requestAnimationFrame(() => panel.current?.focus({ preventScroll: true })); };
  const toggleFocus = (value: string) => patch({ focus: eventPlan.focus.includes(value) ? eventPlan.focus.filter(focus => focus !== value) : [...eventPlan.focus, value] });
  const titles = ["Your occasion", "Your style", "Your priorities", "Event logistics", "Suggested pieces"];
  const remainingBudget = eventPlan.budget ? Math.max(0, Number(eventPlan.budget) / (1 + settings.taxRate / 100) - (eventPlan.fulfillment === "delivery" ? settings.deliveryFee : 0) - subtotal) : Infinity;
  const hasValidDate = /^\d{4}-\d{2}-\d{2}$/.test(eventDate) && eventDate >= dateAfter(0);
  const recommendations = hasValidDate ? recommendRentals(products.map(product => ({ ...product, price: rate(product) })), eventPlan, cart, available, remainingBudget) : [];
  const next = () => {
    if (step === 0 && (!Number.isInteger(Number(eventPlan.guests)) || Number(eventPlan.guests) < 1 || Number(eventPlan.guests) > 10000)) { setError("Enter a guest count from 1 to 10,000 so we can suggest sensible quantities."); return; }
    if (step === 0 && eventPlan.tables && (!Number.isInteger(Number(eventPlan.tables)) || Number(eventPlan.tables) < 1)) { setError("Enter a whole-number table count, or leave it blank for a planning assumption."); return; }
    if (eventDate && eventDate < dateAfter(0)) { setError("Please choose a current or future event date, or leave it blank for now."); return; }
    if (step === 2 && !eventPlan.focus.length) { setError("Choose at least one area you would like to style."); return; }
    if (step === 2 && eventPlan.budget && (!Number.isFinite(Number(eventPlan.budget)) || Number(eventPlan.budget) <= 0)) { setError("Enter a positive budget, or leave it blank to explore without a limit."); return; }
    move(step + 1);
  };
  return <section id="rental-assistant" aria-labelledby="rental-assistant-heading" className="editorial-shell scroll-mt-ds-xl py-ds-2xl lg:py-ds-3xl">
    <div className="grid border border-border lg:grid-cols-[0.8fr_1.2fr]">
      <div className="relative flex flex-col overflow-hidden bg-primary p-ds-xl text-primary-foreground md:p-ds-2xl">
        <Flower2 size={36} strokeWidth={0.8} className="mb-ds-2xl" aria-hidden="true" />
        <p className="type-caption mb-ds-lg text-primary-foreground/70">YOUR PERSONAL RENTAL EDIT</p>
        <h2 id="rental-assistant-heading" className="type-heading max-w-md">Find<br /><em>your edit.</em></h2>
        <p className="type-body mt-ds-xl max-w-sm text-pretty text-primary-foreground/80">Get rental suggestions for your style and guest count.</p>
        <figure className="mt-ds-2xl grow"><img src={gardeniaBrand.tablescape} alt="A layered Gardenia tablescape with floral centerpieces" loading="lazy" className="aspect-[1.8] w-full bg-secondary object-cover" onError={event => { event.currentTarget.hidden = true; }} /><figcaption className="type-caption mt-ds-md text-primary-foreground/60">Considered details. Unmistakably yours.</figcaption></figure>
      </div>
      <div ref={panel} tabIndex={-1} className="min-w-0 bg-background p-ds-lg outline-none md:p-ds-2xl">
        <div className="mb-ds-xl flex items-center justify-between gap-ds-lg"><p className="type-caption text-muted-foreground">{step < 4 ? `THE PLANNING ASSISTANT · 0${step + 1} / 04` : "YOUR PERSONALIZED STARTING POINT"}</p><span className="type-caption text-muted-foreground">{step < 4 ? "A few thoughtful questions" : "Made for your plans"}</span></div>
        <div className="mb-ds-xl flex gap-ds-sm" aria-label={`Planning progress: ${Math.min(step + 1, 4)} of 4 steps`}><span data-complete={step >= 0} className="h-px flex-1 bg-border data-[complete=true]:bg-primary" /><span data-complete={step >= 1} className="h-px flex-1 bg-border data-[complete=true]:bg-primary" /><span data-complete={step >= 2} className="h-px flex-1 bg-border data-[complete=true]:bg-primary" /><span data-complete={step >= 3} className="h-px flex-1 bg-border data-[complete=true]:bg-primary" /></div>
        <h3 className="type-heading mb-ds-xl" aria-live="polite">{titles[step]}</h3>
        {step === 0 && <div className="space-y-ds-lg">
          <div className="ds-field"><label htmlFor="assistant-occasion" className="ds-field-label">What are we celebrating?</label><select id="assistant-occasion" className="ds-input w-full" value={eventPlan.eventType} onChange={event => patch({ eventType: event.target.value })}><option>Wedding</option><option>Birthday or milestone</option><option>Shower or intimate gathering</option><option>Corporate celebration</option><option>Another lovely occasion</option></select></div>
          <div className="grid gap-ds-lg sm:grid-cols-2"><div className="ds-field"><label htmlFor="assistant-guests" className="ds-field-label">How many guests?</label><input id="assistant-guests" type="number" min="1" max="10000" step="1" className="ds-input" placeholder="e.g. 100" value={eventPlan.guests} onChange={event => patch({ guests: event.target.value })} /></div><div className="ds-field"><label htmlFor="assistant-tables" className="ds-field-label">How many dining tables?</label><input id="assistant-tables" type="number" min="1" step="1" className="ds-input" placeholder="Optional" value={eventPlan.tables} onChange={event => setEventPlan(previous => setManualTableCount(previous, event.target.value))} /></div></div>
          <p className="type-caption text-muted-foreground">Not sure about tables? We’ll use eight guests per table as a planning assumption, not a seating recommendation.</p>
          <div className="ds-field"><label htmlFor="assistant-date" className="ds-field-label">When is your event? <span className="type-caption text-muted-foreground">Optional</span></label><input id="assistant-date" type="date" min={dateAfter(0)} value={eventDate} onChange={event => setEventDate(event.target.value)} className="ds-input" /></div>
        </div>}
        {step === 1 && <div className="space-y-ds-xl">
          <div className="ds-field"><label htmlFor="assistant-setting" className="ds-field-label">Where will the celebration take place?</label><select id="assistant-setting" value={eventPlan.setting} onChange={event => patch({ setting: event.target.value })} className="ds-input"><option>Indoor</option><option>Outdoor</option><option>A little of both</option></select></div>
          <fieldset className="ds-radio-group"><legend className="type-label mb-ds-md">Which mood feels like you?</legend>
            <label className="ds-radio min-h-12 border-b border-border py-ds-sm"><input name="assistant-style" type="radio" checked={eventPlan.style === "Romantic & timeless"} onChange={() => patch({ style: "Romantic & timeless" })} /><span className="ml-ds-sm">Romantic & timeless</span></label>
            <label className="ds-radio min-h-12 border-b border-border py-ds-sm"><input name="assistant-style" type="radio" checked={eventPlan.style === "Modern & sculptural"} onChange={() => patch({ style: "Modern & sculptural" })} /><span className="ml-ds-sm">Modern & sculptural</span></label>
            <label className="ds-radio min-h-12 border-b border-border py-ds-sm"><input name="assistant-style" type="radio" checked={eventPlan.style === "Garden-inspired"} onChange={() => patch({ style: "Garden-inspired" })} /><span className="ml-ds-sm">Garden-inspired</span></label>
            <label className="ds-radio min-h-12 border-b border-border py-ds-sm"><input name="assistant-style" type="radio" checked={eventPlan.style === "Candlelit & intimate"} onChange={() => patch({ style: "Candlelit & intimate" })} /><span className="ml-ds-sm">Candlelit & intimate</span></label>
            <label className="ds-radio min-h-12 border-b border-border py-ds-sm"><input name="assistant-style" type="radio" checked={eventPlan.style === "Still discovering"} onChange={() => patch({ style: "Still discovering" })} /><span className="ml-ds-sm">Still discovering</span></label>
          </fieldset>
          {eventPlan.setting !== "Indoor" && <p className="type-caption bg-secondary p-ds-md text-muted-foreground">For outdoor plans, we’ll flag flame rules, wind and installation questions. The studio must confirm that each piece suits your venue.</p>}
        </div>}
        {step === 2 && <div className="space-y-ds-xl">
          <fieldset><legend className="type-label mb-ds-md">Which moments would you like to style?</legend><p className="type-caption mb-ds-md text-muted-foreground">Choose all that matter to you.</p><div className="grid grid-cols-2 gap-ds-sm">
            <button type="button" aria-pressed={eventPlan.focus.includes("Reception tables")} onClick={() => toggleFocus("Reception tables")} className="ds-button ds-button-secondary min-h-14 whitespace-normal aria-pressed:bg-primary aria-pressed:text-primary-foreground">Reception tables</button>
            <button type="button" aria-pressed={eventPlan.focus.includes("Ceremony moment")} onClick={() => toggleFocus("Ceremony moment")} className="ds-button ds-button-secondary min-h-14 whitespace-normal aria-pressed:bg-primary aria-pressed:text-primary-foreground">Ceremony moment</button>
            <button type="button" aria-pressed={eventPlan.focus.includes("Candlelit atmosphere")} onClick={() => toggleFocus("Candlelit atmosphere")} className="ds-button ds-button-secondary min-h-14 whitespace-normal aria-pressed:bg-primary aria-pressed:text-primary-foreground">Candlelit atmosphere</button>
            <button type="button" aria-pressed={eventPlan.focus.includes("Entrance & displays")} onClick={() => toggleFocus("Entrance & displays")} className="ds-button ds-button-secondary min-h-14 whitespace-normal aria-pressed:bg-primary aria-pressed:text-primary-foreground">Entrance & displays</button>
            <button type="button" aria-pressed={eventPlan.focus.includes("Photo backdrop")} onClick={() => toggleFocus("Photo backdrop")} className="ds-button ds-button-secondary min-h-14 whitespace-normal aria-pressed:bg-primary aria-pressed:text-primary-foreground">Photo backdrop</button>
            <button type="button" aria-pressed={eventPlan.focus.includes("Sweetheart setting")} onClick={() => toggleFocus("Sweetheart setting")} className="ds-button ds-button-secondary min-h-14 whitespace-normal aria-pressed:bg-primary aria-pressed:text-primary-foreground">Sweetheart setting</button>
          </div></fieldset>
          <div className="ds-field"><label htmlFor="assistant-budget" className="ds-field-label">Your rental budget, including estimated fees (USD)</label><input id="assistant-budget" type="number" min="1" step="1" value={eventPlan.budget} onChange={event => patch({ budget: event.target.value })} className="ds-input" placeholder="Optional · e.g. 1500" /><p className="type-caption text-muted-foreground">We account for pieces already in your quote, configured delivery and tax. This is for rentals, not a full-event or floral-design budget.</p></div>
        </div>}
        {step === 3 && <div className="space-y-ds-lg">
          <fieldset className="ds-radio-group"><legend className="type-label mb-ds-md">How would you like to receive your rentals?</legend><label className="ds-radio min-h-12"><input type="radio" name="assistant-fulfillment" checked={eventPlan.fulfillment === "delivery"} onChange={() => patch({ fulfillment: "delivery" })} /><span className="ml-ds-sm">Local delivery · within 25 miles, pending verification</span></label><label className="ds-radio min-h-12"><input type="radio" name="assistant-fulfillment" checked={eventPlan.fulfillment === "pickup"} onChange={() => patch({ fulfillment: "pickup" })} /><span className="ml-ds-sm">Request studio pickup · approval required</span></label></fieldset>
          <div className="ds-field"><label htmlFor="assistant-address" className="ds-field-label">Venue or event address</label><input id="assistant-address" value={address} onChange={event => setAddress(event.target.value)} className="ds-input" placeholder="Street, city, state & ZIP · optional for now" /><p className="type-caption text-muted-foreground">An address alone does not verify delivery eligibility. Logistics are confirmed before booking.</p></div>
          <div className="ds-field"><label htmlFor="assistant-notes" className="ds-field-label">Anything we should know?</label><textarea id="assistant-notes" rows={3} maxLength={500} value={eventPlan.notes} onChange={event => patch({ notes: event.target.value })} className="ds-input" placeholder="Palette, venue restrictions, installation access or a special detail…" /></div>
        </div>}
        {step === 4 && <div>
          <p className="type-body text-muted-foreground">{`${eventPlan.eventType} · ${eventPlan.guests} guests · ${eventPlan.tables || Math.ceil(Number(eventPlan.guests) / 8)} tables${eventPlan.tables ? "" : " (assumed)"} · ${eventPlan.style}`}</p>
          <p className="type-caption mt-ds-md border-y border-border py-ds-md text-muted-foreground">{hasValidDate ? "Recommendations use your date’s preview inventory, pricing, priorities, and remaining budget. Quantities are a starting point, not a complete event plan." : "Choose a current or future event date below to see suggestions based on published rentals and date-specific preview inventory. Nothing is reserved."}</p>
          <div className="ds-field my-ds-lg"><label htmlFor="assistant-results-date" className="ds-field-label">Date for your rental edit</label><input id="assistant-results-date" type="date" min={dateAfter(0)} value={eventDate} onChange={event => setEventDate(event.target.value)} aria-invalid={!!eventDate && !hasValidDate} className="ds-input min-h-12 w-full" /></div>
          {recommendations.length > 0 ? <ul className="mt-ds-md divide-y divide-border">{recommendations.map((recommendation, index) => <li key={recommendation.product.id} className={`${recommendation.className} grid grid-cols-[80px_1fr] gap-ds-md py-ds-lg`}>
            <Link to={`/rentals/${recommendation.product.id}`} className="block aspect-[0.8] self-start overflow-hidden bg-secondary"><img src={recommendation.product.image} alt={recommendation.product.name} className="h-full w-full object-cover" loading="lazy" onError={event => { event.currentTarget.hidden = true; }} /></Link>
            <div><p className="type-caption text-muted-foreground">{recommendation.product.category}</p><h4 className="type-label mt-ds-xs"><Link to={`/rentals/${recommendation.product.id}`} className="hover:underline">{recommendation.product.name}</Link></h4><p className="type-caption mt-ds-sm text-muted-foreground">{recommendation.reason}</p><p className="type-caption mt-ds-sm">{`${recommendation.quantity} suggested × ${money(recommendation.product.price)} = ${money(recommendation.quantity * recommendation.product.price)}`}</p>{recommendation.quantity < recommendation.desired && <p className="type-caption mt-ds-xs text-muted-foreground">Reduced to fit remaining budget, stock or pieces already selected.</p>}<button type="button" onClick={() => { if (addToCart(recommendation.product.id, recommendation.quantity)) setAddedIds(ids => [...ids, recommendation.product.id]); }} className="ds-button ds-button-secondary mt-ds-md min-h-11 gap-ds-sm"><Plus size={14} /><span>Add suggested quantity</span></button></div>
          </li>)}</ul> : <div className="border-b border-border py-ds-xl"><p className="type-body">{addedIds.length ? "Your selected pieces are in your quote." : "No additional pieces fit these preferences, available stock and remaining budget."}</p><p className="type-caption mt-ds-sm text-muted-foreground">Try a different priority, increase your budget, or ask the studio about a custom piece. We won’t fill your quote with unrelated rentals.</p></div>}
          {addedIds.length > 0 && <p role="status" className="type-caption mt-ds-md flex gap-ds-sm text-accent-foreground"><Check size={16} className="shrink-0" /><span>Added to your event quote. Suggestions update to account for your selections.</span></p>}
          <p className="type-caption mt-ds-lg text-muted-foreground">Suggestions use planning rules, not a live designer. Prices, availability, dimensions, and quantities require review before booking. Only published rentals are recommended.</p>
          <Link to="/quote" className="ds-button ds-button-primary mt-ds-lg min-h-12 w-full justify-between gap-ds-md">Review my event quote <ArrowRight size={17} /></Link>
          <Link to="/contact" className="type-caption mt-ds-md inline-flex min-h-11 items-center underline underline-offset-4">Need custom arches, florals or a complete design? Let’s talk.</Link>
        </div>}
        {error && <p role="alert" className="type-caption mt-ds-lg text-destructive">{error}</p>}
        <div className="mt-ds-xl flex flex-wrap items-center justify-between gap-ds-md border-t border-border pt-ds-lg">
          {step > 0 ? <button type="button" onClick={() => move(step - 1)} className="type-caption flex min-h-11 items-center gap-ds-sm"><ArrowLeft size={15} />Previous question</button> : <p className="type-caption text-muted-foreground">No commitment. Just possibilities.</p>}
          {step < 4 ? <button type="button" onClick={next} className="ds-button ds-button-primary min-h-12 gap-ds-lg"><span>{step === 3 ? "Curate my collection" : "Continue"}</span><ArrowRight size={16} /></button> : <button type="button" onClick={() => move(0)} className="type-caption flex min-h-11 items-center gap-ds-sm underline"><RotateCcw size={14} />Refine my answers</button>}
        </div>
      </div>
    </div>
  </section>;
}
