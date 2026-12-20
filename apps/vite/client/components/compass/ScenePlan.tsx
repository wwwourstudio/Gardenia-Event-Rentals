import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Check, CircleAlert, CircleHelp, Copy, Download } from "lucide-react";
import { useGardeniaEdit } from "../../lib/gardenia-edit";
import { editMoods } from "../../lib/gardenia-matching";
import { planningQuestions } from "../../lib/compass";
import { isEventDate, isGuestCount } from "../../lib/public-validation";
import { dateAfter, displayDate, money, useRentals } from "../../lib/rental-store";
import { useBriefPdf } from "../../lib/use-brief-pdf";

export function ScenePlan() {
  const { mood } = useGardeniaEdit();
  const { products, cart, eventPlan, setEventPlan, eventDate, setEventDate, address, setAddress, available, subtotal } = useRentals();
  const [seats, setSeats] = useState("8");
  const [message, setMessage] = useState("");
  const { exportPdf, exporting } = useBriefPdf();
  const validDate = isEventDate(eventDate);
  const validGuests = isGuestCount(eventPlan.guests, 10000);
  const dateError = !!eventDate && !validDate;
  const guestError = !!eventPlan.guests && !validGuests;
  const selected = cart.map(line => ({ line, product: products.find(product => product.id === line.productId) }));
  const conflicts = selected.filter(({ line, product }) => !product?.active || !Number.isSafeInteger(line.quantity) || line.quantity < 1 || (validDate && line.quantity > available(line.productId)));
  const details = [validDate, validGuests, address.trim().length > 0, cart.length > 0].filter(Boolean).length;
  const questions = planningQuestions(eventPlan, selected.map(item => `${item.product?.name || ""} ${item.product?.category || ""}`).join(" "));
  const tableEstimate = validGuests && Number.isInteger(Number(seats)) && Number(seats) > 0 ? Math.ceil(Number(eventPlan.guests) / Number(seats)) : 0;
  const brief = ["GARDENIA / EVENT DIRECTION", "", `Occasion: ${eventPlan.eventType}`, `Direction: ${editMoods[mood].title}`, `Date: ${validDate ? displayDate(eventDate) : "To be confirmed"}`, `Guests: ${validGuests ? eventPlan.guests : "To be confirmed"}`, `Setting: ${eventPlan.setting}`, `Venue / address: ${address.trim() || "To be confirmed"}`, `Fulfillment preference: ${eventPlan.fulfillment}`, `Table estimate: ${eventPlan.tables || "Not yet planned"}`, "", "SELECTED RENTAL PIECES", ...selected.map(({ line, product }) => `${product?.name || line.productId} × ${line.quantity}`), !selected.length ? "No rental pieces selected." : "", `Rental subtotal only: ${money(subtotal)}`, "", "QUESTIONS FOR THE STUDIO", ...questions.map(question => `- ${question}`), "", "This is a planning brief, not a quote submission or reservation. Local inventory, delivery eligibility, fees, minimum payment, and venue suitability require studio confirmation."].filter(value => value !== undefined).join("\n");
  const download = async () => {
    setMessage("Preparing your PDF brief…");
    try {
      if (await exportPdf("gardenia-event-direction.pdf")) setMessage("PDF download started. Your event brief has not been sent to the studio.");
    } catch { setMessage("We couldn’t prepare the PDF. Your plan is unchanged. Try again or copy your brief instead."); }
  };
  return <div className="space-y-ds-xl">
    <header><span className="type-caption text-muted-foreground">03 / A CLEARER NEXT STEP</span><h3 className="type-heading mt-ds-sm">The beautiful, practical details.</h3><p className="type-body mt-ds-md max-w-2xl text-muted-foreground">Review what is known, what is missing, and what only the studio can confirm.</p></header>
    <div className="grid gap-ds-xl lg:grid-cols-2">
      <section aria-labelledby="compass-plan-details" className="border border-border p-ds-lg lg:p-ds-xl">
        <div className="flex items-start justify-between gap-ds-md"><h4 id="compass-plan-details" className="type-label">Your shared event details</h4><span className="type-caption text-muted-foreground">{`${details} of 4 details gathered`}</span></div>
        <p className="type-body mt-ds-sm text-muted-foreground">Changes here update your existing plan and quote details.</p>
        <div className="mt-ds-lg grid gap-ds-lg sm:grid-cols-2">
          <div className="ds-field"><label htmlFor="compass-plan-date" className="ds-field-label">Event date</label><input id="compass-plan-date" type="date" min={dateAfter(0)} value={eventDate} onChange={event => setEventDate(event.target.value)} className="ds-input min-h-12 w-full min-w-0" aria-invalid={dateError} aria-describedby={dateError ? "compass-plan-date-error" : "compass-plan-date-help"} />{dateError ? <p id="compass-plan-date-error" className="type-body text-destructive">Choose today or a future date.</p> : <p id="compass-plan-date-help" className="type-body text-muted-foreground">Used for local calendar checks.</p>}</div>
          <div className="ds-field"><label htmlFor="compass-plan-guests" className="ds-field-label">Guests</label><input id="compass-plan-guests" type="number" min="1" max="10000" step="1" inputMode="numeric" value={eventPlan.guests} onChange={event => setEventPlan(previous => ({ ...previous, guests: event.target.value }))} className="ds-input min-h-12 w-full min-w-0" aria-invalid={guestError} aria-describedby={guestError ? "compass-plan-guest-error" : undefined} />{guestError && <p id="compass-plan-guest-error" className="type-body text-destructive">Enter 1–10,000 whole guests.</p>}</div>
          <div className="ds-field sm:col-span-2"><label htmlFor="compass-plan-venue" className="ds-field-label">Venue or event address</label><input id="compass-plan-venue" value={address} onChange={event => setAddress(event.target.value)} maxLength={500} placeholder="Venue name or address" autoComplete="street-address" className="ds-input min-h-12 w-full" /><p className="type-body text-muted-foreground">A planning detail, not a delivery distance check.</p></div>
          <div className="ds-field"><label htmlFor="compass-plan-setting" className="ds-field-label">Setting</label><select id="compass-plan-setting" className="ds-input min-h-12 w-full" value={eventPlan.setting} onChange={event => setEventPlan(previous => ({ ...previous, setting: event.target.value }))}><option>Indoor</option><option>Outdoor</option><option>A little of both</option></select></div>
          <div className="ds-field"><label htmlFor="compass-plan-fulfillment" className="ds-field-label">Fulfillment preference</label><select id="compass-plan-fulfillment" className="ds-input min-h-12 w-full" value={eventPlan.fulfillment} onChange={event => setEventPlan(previous => ({ ...previous, fulfillment: event.target.value as "delivery" | "pickup" }))}><option value="delivery">Delivery</option><option value="pickup">Pickup</option></select></div>
        </div>
        <div className="mt-ds-xl border-t border-border pt-ds-lg"><h5 className="type-label">A starting table count</h5><div className="mt-ds-md flex flex-wrap items-end gap-ds-md"><div className="ds-field"><label htmlFor="compass-seats" className="ds-field-label">Guests per table</label><select id="compass-seats" value={seats} onChange={event => setSeats(event.target.value)} className="ds-input min-h-12"><option value="6">6</option><option value="8">8</option><option value="10">10</option><option value="12">12</option></select></div><output className="type-label min-h-12 content-center" htmlFor="compass-plan-guests compass-seats">{tableEstimate ? `${tableEstimate} tables estimated` : "Add guests to estimate"}</output></div><p className="type-body mt-ds-md text-muted-foreground">Planning arithmetic only—not a floor plan, seating guarantee, or rental quantity.</p><button type="button" disabled={!tableEstimate} onClick={() => { setEventPlan(previous => ({ ...previous, tables: String(tableEstimate) })); setMessage("Table estimate added to your event plan. No rental pieces were added."); }} className="ds-button ds-button-secondary mt-ds-md min-h-11">Use table estimate</button></div>
      </section>
      <div className="space-y-ds-xl">
        <section aria-labelledby="compass-readiness-title" className="border border-border bg-secondary/40 p-ds-lg lg:p-ds-xl"><h4 id="compass-readiness-title" className="type-label">Before the studio reviews</h4>
          <ul className="mt-ds-lg space-y-ds-lg">
            <li className="flex items-start gap-ds-md">{validDate ? <Check size={19} className="shrink-0 text-accent-foreground" aria-hidden="true" /> : <CircleHelp size={19} className="shrink-0 text-muted-foreground" aria-hidden="true" />}<span className="type-body">{validDate ? `Event date provided: ${displayDate(eventDate)}.` : "Choose an event date to check local remaining stock."}</span></li>
            <li className="flex items-start gap-ds-md">{conflicts.length ? <CircleAlert size={19} className="shrink-0 text-destructive" aria-hidden="true" /> : <CircleHelp size={19} className="shrink-0 text-muted-foreground" aria-hidden="true" />}<span className="type-body">{!cart.length ? "Your rental selection is still open. Add pieces or discuss a custom direction." : conflicts.length ? `${conflicts.length} selected lines need attention. Review quantities or ask for alternatives.` : validDate ? "Selected quantities fit the local calendar. Shared stock and reservations still need confirmation." : "Selected quantities have not been checked for an event date."}</span></li>
            <li className="flex items-start gap-ds-md"><CircleHelp size={19} className="shrink-0 text-muted-foreground" aria-hidden="true" /><span className="type-body">{eventPlan.fulfillment === "delivery" ? "Delivery requires the studio’s confirmed dispatch origin and a 25-mile eligibility check." : "Pickup timing, transport, and returns require studio agreement."}</span></li>
            <li className="flex items-start gap-ds-md"><CircleHelp size={19} className="shrink-0 text-muted-foreground" aria-hidden="true" /><span className="type-body">Final charges, owner-set minimum payment, venue suitability, and confirmation remain in the existing quote workflow.</span></li>
          </ul>
          {conflicts.length > 0 && <ul className="mt-ds-lg border-t border-border pt-ds-md">{conflicts.map(({ line, product }, index) => <li key={line.productId} className={`type-body py-ds-sm text-destructive ${product?.className || ""}`}>{`${product?.name || line.productId}: ${!product?.active ? "not published" : !Number.isSafeInteger(line.quantity) || line.quantity < 1 ? "invalid quantity" : `${line.quantity} selected; ${available(line.productId)} in local calendar`}`}</li>)}</ul>}
        </section>
        <section aria-labelledby="compass-questions-title" className="border-t border-border pt-ds-lg"><h4 id="compass-questions-title" className="type-label">Questions worth bringing</h4><ul className="mt-ds-md space-y-ds-md">{questions.map((question, index) => <li key={question} className="type-body border-l border-border pl-ds-md text-muted-foreground">{question}</li>)}</ul></section>
      </div>
    </div>
    <section aria-labelledby="compass-brief-title" className="border border-border bg-primary p-ds-lg text-primary-foreground lg:p-ds-xl"><div className="flex flex-wrap items-center justify-between gap-ds-lg"><div><h4 id="compass-brief-title" className="type-label">A thoughtful brief to take with you.</h4><p className="type-body mt-ds-sm max-w-xl text-primary-foreground/80">A print-ready PDF of your direction, selected pieces, and questions. Nothing is sent automatically.</p></div><div className="flex flex-wrap gap-ds-sm"><button type="button" onClick={async () => { try { await navigator.clipboard.writeText(brief); setMessage("Brief copied. Paste it into your studio inquiry when you are ready."); } catch { setMessage("Clipboard access is unavailable. Download the brief instead."); } }} className="ds-button min-h-12 gap-ds-sm border border-primary-foreground/50 text-primary-foreground hover:bg-primary-foreground/10"><Copy size={16} aria-hidden="true" />Copy brief</button><button type="button" onClick={download} disabled={exporting} aria-busy={exporting} className="ds-button min-h-12 gap-ds-sm bg-background text-foreground hover:bg-secondary"><Download size={16} aria-hidden="true" />{exporting ? "Preparing PDF…" : "Download PDF brief"}</button></div></div></section>
    <p className="type-body text-accent-foreground" role="status">{message}</p>
    <div className="flex flex-wrap items-center gap-ds-lg"><Link to={cart.length ? "/quote" : "/request-quote"} className="ds-button ds-button-primary min-h-12 gap-ds-lg">{cart.length ? "Continue to quote review" : "Open the event inquiry"}<ArrowUpRight size={16} aria-hidden="true" /></Link><Link to="/contact#inquiry" className="type-label inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4">Ask the studio<ArrowUpRight size={15} aria-hidden="true" /></Link></div>
  </div>;
}
