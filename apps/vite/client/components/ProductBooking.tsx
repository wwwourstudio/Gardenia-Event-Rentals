import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowLeft, ArrowRight, CalendarDays, Check, CircleAlert, Minus, Plus } from "lucide-react";
import { dateAfter, displayDate, money, useRentals, type Product } from "../lib/rental-store";
import { isEventDate } from "../lib/public-validation";
import { needsRentalInquiry, rentalInquiryPath, rentalInquiryReasons } from "../lib/rental-pricing";

export function ProductBooking({ product }: { product: Product }) {
  const { eventDate, setEventDate, available, cart, rate, addToCart } = useRentals();
  const [quantity, setQuantity] = useState("1");
  const [added, setAdded] = useState(0);
  const [error, setError] = useState("");
  const dateField = useRef<HTMLInputElement>(null);
  const location = useLocation();
  const candidate = (location.state as { rentalReturnTo?: unknown } | null)?.rentalReturnTo;
  const returnTo = typeof candidate === "string" && /^\/(?:rentals|inspiration)(?:\?|#|$)/.test(candidate) ? candidate : "/rentals#rental-collection";
  const selected = cart.find(line => line.productId === product.id)?.quantity ?? 0;
  const stock = available(product.id);
  const remaining = Math.max(0, stock - selected);
  const count = Number(quantity);
  const validQuantity = /^\d+$/.test(quantity) && Number.isSafeInteger(count) && count >= 1 && count <= remaining;
  const validDate = isEventDate(eventDate);
  const lineTotal = validQuantity ? rate(product) * count : 0;
  const quoteState = { rentalReturnTo: returnTo };
  useEffect(() => { setError(""); setAdded(0); setQuantity("1"); }, [eventDate, product.id]);
  const add = () => {
    setError("");
    if (!validDate) { setError("Choose today or a future event date so we can check availability."); dateField.current?.scrollIntoView({ block: "center" }); dateField.current?.focus({ preventScroll: true }); return; }
    if (!validQuantity) { setError(remaining ? `Choose a whole-number quantity from 1 to ${remaining}.` : "No more pieces are available on this date. Try another date or review your quote."); document.getElementById("product-quantity")?.focus(); return; }
    if (addToCart(product.id, count)) { setAdded(count); setQuantity("1"); }
    else setError("Your addition was not saved. Check availability and browser storage, then try again. Your other selections are kept.");
  };
  if (needsRentalInquiry(product)) return <section id="product-booking" className="mt-ds-xl border-t border-border pt-ds-xl" aria-labelledby="product-inquiry-title">
    <h2 id="product-inquiry-title" className="type-label">Let’s confirm the details.</h2>
    <p className="type-label mt-ds-md text-warning-foreground">Inquiry only · Not reserved</p>
    <ul className="mt-ds-md list-disc space-y-ds-sm pl-ds-lg">{rentalInquiryReasons(product).map((reason, index) => <li key={index} className="type-body text-muted-foreground">{reason}</li>)}</ul>
    <p className="type-body mt-ds-md text-muted-foreground">This piece is excluded from automated quote totals and checkout until its rate, rental units and any allocation requirements are reviewed. Your event date and existing quote selections are kept. The studio will also confirm delivery, setup and return arrangements.</p>
    <Link to={rentalInquiryPath(product)} className="ds-button ds-button-primary mt-ds-lg min-h-12 w-full gap-ds-md">Ask about this piece <ArrowRight size={17} aria-hidden="true" /></Link>
    <Link to={returnTo} className="type-label mt-ds-md inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4"><ArrowLeft size={16} aria-hidden="true" />Keep exploring</Link>
  </section>;
  return <div id="product-booking" className="mt-ds-xl border-t border-border pt-ds-xl">
    <h2 className="type-label">Make it part of your celebration.</h2>
    <form noValidate className="mt-ds-lg" onSubmit={event => { event.preventDefault(); add(); }}>
      <div className="grid items-start gap-ds-lg sm:grid-cols-[1fr_auto]">
        <div className="ds-field min-w-0">
          <label htmlFor="product-event-date" className="ds-field-label">Event date</label>
          <input ref={dateField} id="product-event-date" type="date" min={dateAfter(0)} value={eventDate} onChange={event => setEventDate(event.target.value)} aria-invalid={!!eventDate && !validDate} aria-describedby="product-availability" className="ds-input min-h-12 w-full min-w-0" />
        </div>
        <div className="ds-field">
          <label htmlFor="product-quantity" className="ds-field-label">Quantity to add</label>
          <div className="flex items-center border border-input">
            <button type="button" disabled={count <= 1 || !quantity} onClick={() => { setQuantity(String(Math.max(1, count - 1))); setError(""); setAdded(0); }} aria-label="Decrease quantity to add" className="flex size-12 items-center justify-center disabled:opacity-40"><Minus size={16} aria-hidden="true" /></button>
            <input id="product-quantity" type="number" inputMode="numeric" min={1} max={remaining || 1} step={1} value={quantity} onChange={event => { setQuantity(event.target.value); setError(""); setAdded(0); }} aria-invalid={!!error && !validQuantity} aria-describedby={error ? "product-availability product-booking-error" : "product-availability"} className="type-body min-h-12 w-16 min-w-0 bg-background text-center tabular-nums" />
            <button type="button" disabled={count >= remaining || !remaining} onClick={() => { setQuantity(String(Math.min(remaining, (count || 0) + 1))); setError(""); setAdded(0); }} aria-label="Increase quantity to add" className="flex size-12 items-center justify-center disabled:opacity-40"><Plus size={16} aria-hidden="true" /></button>
          </div>
        </div>
      </div>
      <p id="product-availability" aria-live="polite" className="type-caption mt-ds-md flex items-start gap-ds-sm text-muted-foreground">{validDate && remaining > 0 ? <Check size={16} className="shrink-0" aria-hidden="true" /> : <CalendarDays size={16} className="shrink-0" aria-hidden="true" />}<span>{!validDate ? "Select dates for an availability preview." : selected > stock ? `Your quote has ${selected}, but only ${stock} remain in this date’s inventory preview. Review your quote to adjust the quantity.` : remaining === 0 ? selected ? "All available pieces are in your quote." : "Unavailable on this date. Try another date." : `${remaining} available to add for ${displayDate(eventDate)}`}</span></p>
      {selected > 0 && <Link to="/quote#quote-items-heading" state={quoteState} className="type-label mt-ds-sm inline-flex min-h-11 items-center gap-ds-sm text-success-foreground underline underline-offset-4"><Check size={15} aria-hidden="true" /><span>{`${selected} in your quote · Edit quantities`}</span></Link>}
      <div className="mt-ds-lg flex flex-wrap items-center justify-between gap-ds-md bg-secondary p-ds-lg">
        <div><p className="type-label">This addition</p><p className="type-caption mt-ds-xs text-muted-foreground">{`${validQuantity ? count : 0} × ${money(rate(product))} · before tax and fulfillment`}</p></div>
        <p className="type-heading tabular-nums">{money(lineTotal)}</p>
      </div>
      {error && <p id="product-booking-error" role="alert" className="type-body mt-ds-md flex items-start gap-ds-sm text-destructive"><CircleAlert size={18} className="shrink-0" aria-hidden="true" /><span>{error}</span></p>}
      <button type="submit" disabled={validDate && !remaining} className="ds-button ds-button-primary mt-ds-lg min-h-14 w-full justify-between gap-ds-lg px-ds-lg disabled:cursor-not-allowed disabled:opacity-50"><span>{validDate && !remaining ? "No more available on this date" : "Add to my quote"}</span><Plus size={18} aria-hidden="true" /></button>
      {added > 0 && <div role="status" className="mt-ds-md border border-border bg-accent p-ds-lg">
        <p className="type-label flex items-center gap-ds-sm text-accent-foreground"><Check size={16} aria-hidden="true" /><span>{`${added} added. Your celebration is taking shape.`}</span></p>
        <p className="type-body mt-ds-sm text-muted-foreground">Keep exploring, or review your pieces together.</p>
      </div>}
      <div className="mt-ds-md grid gap-ds-sm sm:grid-cols-2">
        <Link to={returnTo} className="ds-button ds-button-secondary min-h-12 gap-ds-sm"><ArrowLeft size={15} aria-hidden="true" />Keep exploring</Link>
        <Link to="/quote" state={quoteState} className="ds-button ds-button-secondary min-h-12 gap-ds-sm">Review my quote <ArrowRight size={15} aria-hidden="true" /></Link>
      </div>
      <p className="type-body mt-ds-lg text-muted-foreground">Adding pieces doesn’t reserve them. Inventory shown is a preview; the studio confirms your requested date and quantity. No payment is due to request a quote.</p>
    </form>
    <div className="mobile-booking-bar fixed inset-x-0 bottom-0 z-40 flex items-center justify-between gap-ds-md border-t border-border bg-background px-ds-lg py-ds-md lg:hidden">
      <div className="min-w-0"><p className="type-caption text-muted-foreground">This addition</p><p className="type-label tabular-nums">{money(lineTotal)}</p></div>
      {added > 0 ? <Link to="/quote" state={quoteState} className="ds-button ds-button-primary min-h-12 gap-ds-md">Review quote <ArrowRight size={17} aria-hidden="true" /></Link> : <button type="button" onClick={add} disabled={validDate && !remaining} className="ds-button ds-button-primary min-h-12 gap-ds-md disabled:opacity-50">Add to quote <Plus size={17} aria-hidden="true" /></button>}
    </div>
  </div>;
}
