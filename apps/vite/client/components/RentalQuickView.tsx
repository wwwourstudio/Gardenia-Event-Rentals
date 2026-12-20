import { useEffect, useRef, useState } from "react";
import { lockPageScroll } from "../lib/page-scroll-lock";
import { Link, useLocation } from "react-router-dom";
import { ArrowUpRight, CalendarDays, Check, CircleAlert, Minus, Plus, X } from "lucide-react";
import { dateAfter, displayDate, useRentals, type Product } from "../lib/rental-store";
import { isEventDate } from "../lib/public-validation";
import { hasRentalPrice, needsRentalInquiry, rentalInquiryPath, rentalInquiryReasons, rentalPriceLabel } from "../lib/rental-pricing";

export function RentalQuickView({ product, onClose, initialFocusDate = false }: { product: Product; onClose: () => void; initialFocusDate?: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const location = useLocation();
  const { eventDate, setEventDate, available, cart, addToCart, rate } = useRentals();
  const [quantity, setQuantity] = useState("1");
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");
  const [image, setImage] = useState(product.image);
  const [failed, setFailed] = useState<Set<string>>(new Set());
  const validDate = isEventDate(eventDate);
  const inquiryOnly = needsRentalInquiry(product);
  const selected = cart.find(line => line.productId === product.id)?.quantity ?? 0;
  const stock = available(product.id);
  const left = Math.max(0, stock - selected);
  const value = Number(quantity);
  const valid = /^\d+$/.test(quantity) && Number.isSafeInteger(value) && value >= 1 && value <= left;
  const photos = [...new Set([product.image, ...(product.images ?? [])].filter(Boolean))];
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    dialog.current?.showModal();
    if (initialFocusDate && !inquiryOnly) dialog.current?.querySelector<HTMLInputElement>("#quick-view-date")?.focus();
    const releaseScroll = lockPageScroll();
    return () => {
      releaseScroll();
      const target = opener?.isConnected ? opener : document.getElementById("collection-search");
      target?.focus({ preventScroll: true });
    };
  }, []);
  useEffect(() => { setError(""); setFeedback(""); setQuantity("1"); }, [eventDate]);
  const changeQuantity = (next: string) => { setQuantity(next); setError(""); setFeedback(""); };
  const add = () => {
    setError("");
    if (!validDate) { setError("Event date: choose today or later."); document.getElementById("quick-view-date")?.focus(); return; }
    if (!valid) { setError(left ? `Quantity: enter a whole number from 1 to ${left}.` : "No stock left in this snapshot. Try another date."); document.getElementById("quick-view-quantity")?.focus(); return; }
    if (addToCart(product.id, value)) { setFeedback(`${value} added to your quote. Keep exploring when you’re ready.`); setQuantity("1"); }
    else setError("Your addition was not saved. Check current availability and browser storage, then try again. Your existing quote is kept.");
  };
  return <dialog ref={dialog} data-modal-layout="stack" className="rental-quick-view border border-border bg-background text-foreground" aria-labelledby="quick-view-title" onCancel={event => { event.preventDefault(); onClose(); }} onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
    <header className="flex items-center justify-between gap-ds-md border-b border-border px-ds-lg py-ds-sm">
      <span className="type-caption text-muted-foreground">A CLOSER LOOK</span>
      <button type="button" autoFocus onClick={onClose} aria-label="Close rental quick view" className="flex size-12 items-center justify-center hover:bg-secondary"><X size={21} strokeWidth={1.3} aria-hidden="true" /></button>
    </header>
    <div data-modal-body className="grid gap-ds-lg p-ds-lg md:grid-cols-2 md:gap-ds-xl md:p-ds-xl">
      <div className="min-w-0">
        <div className="rental-view-photo relative aspect-[4/5] overflow-hidden bg-secondary">
          <p className="type-body pointer-events-none absolute inset-0 flex items-center justify-center p-ds-lg text-center text-muted-foreground">Photo unavailable. Ask the studio for a reference image of this piece.</p>
          {image && !failed.has(image) && <img key={image} src={image} alt={product.name} className="relative h-full w-full object-contain" onError={() => setFailed(previous => new Set(previous).add(image))} />}
        </div>
        {photos.length > 1 && <div className="mt-ds-sm flex gap-ds-sm overflow-x-auto" aria-label="Rental photographs">{photos.map((photo, index) => <button key={photo} type="button" aria-label={`View photo ${index + 1}`} aria-pressed={photo === image} onClick={() => setImage(photo)} className="relative size-16 shrink-0 overflow-hidden border border-border bg-secondary opacity-60 aria-pressed:border-primary aria-pressed:opacity-100"><img src={photo} alt="" className="h-full w-full object-cover" onError={event => { event.currentTarget.hidden = true; }} /></button>)}</div>}
      </div>
      <div className="min-w-0">
        <p className="type-caption text-muted-foreground">{product.category}</p>
        <h2 id="quick-view-title" className="type-heading mt-ds-sm text-balance">{product.name}</h2>
        <p className="type-body mt-ds-lg tabular-nums">{!hasRentalPrice(product) ? "Price on request" : `${rentalPriceLabel(product, rate(product))} / ${product.unitLabel || "piece"} / day`}</p>
        <p className="type-body mt-ds-lg text-muted-foreground">{product.description}</p>
        {product.dimensions && <p className="type-label mt-ds-lg border-y border-border py-ds-md">{product.dimensions}</p>}
        {inquiryOnly ? <div className="mt-ds-lg border border-border bg-secondary p-ds-lg"><p className="type-label text-warning-foreground">Inquiry only · Excluded from quote totals</p><ul className="mt-ds-sm list-disc space-y-ds-sm pl-ds-lg">{rentalInquiryReasons(product).map((reason, index) => <li key={index} className="type-body text-muted-foreground">{reason}</li>)}</ul></div> : <form id="rental-quick-view-form" className="mt-ds-lg" noValidate onSubmit={event => { event.preventDefault(); add(); }}>
          <div className="ds-field">
            <label htmlFor="quick-view-date" className="ds-field-label">Event date</label>
            <input id="quick-view-date" type="date" min={dateAfter(0)} value={eventDate} onChange={event => setEventDate(event.target.value)} aria-invalid={!!eventDate && !validDate} aria-describedby={`quick-view-availability${error && !validDate ? " quick-view-error" : ""}`} className="ds-input min-h-12 w-full" />
          </div>
          <p id="quick-view-availability" aria-live="polite" className="type-caption mt-ds-sm flex items-start gap-ds-sm text-muted-foreground"><CalendarDays size={15} className="shrink-0" aria-hidden="true" /><span>{!validDate ? "Select a date to view the stock snapshot." : selected > stock ? `Your quote has ${selected}, but only ${stock} remain in this date’s inventory preview. Review your quote.` : left > 0 ? `${left} left to add · ${displayDate(eventDate)} snapshot` : selected ? "All pieces in this snapshot are in your quote." : "No stock in this date snapshot. Try another date."}</span></p>
          {selected > 0 && <p className="type-label mt-ds-sm flex items-center gap-ds-sm text-success-foreground"><Check size={15} aria-hidden="true" /><span>{`${selected} already in your quote`}</span></p>}
          {error && <p id="quick-view-error" tabIndex={-1} role="alert" className="type-body mt-ds-md flex items-start gap-ds-sm text-destructive"><CircleAlert size={18} aria-hidden="true" className="mt-ds-xs shrink-0" /><span>{error}</span></p>}
          {feedback && <p role="status" className="type-body mt-ds-md text-success-foreground">{feedback}</p>}
          <p className="type-caption mt-ds-md text-muted-foreground">Availability is a preview. Your request doesn’t reserve inventory.</p>
        </form>}
      </div>
    </div>
    <footer className="border-t border-border bg-background px-ds-lg py-ds-md md:px-ds-xl">
      {inquiryOnly ? <Link to={rentalInquiryPath(product)} onClick={onClose} className="ds-button ds-button-primary min-h-12 w-full">Ask about this piece <ArrowUpRight size={16} aria-hidden="true" /></Link> : <>
      <label htmlFor="quick-view-quantity" className="ds-field-label mb-ds-xs block">Quantity to add</label>
      <div className="modal-actions flex flex-wrap items-center gap-ds-sm">
            <div className="flex items-center border border-input">
              <button type="button" disabled={value <= 1 || !quantity} onClick={() => changeQuantity(String(Math.max(1, value - 1)))} aria-label="Decrease quantity to add" className="flex size-12 items-center justify-center disabled:opacity-40"><Minus size={16} aria-hidden="true" /></button>
              <input id="quick-view-quantity" form="rental-quick-view-form" type="number" inputMode="numeric" min={1} max={left || 1} step={1} value={quantity} onChange={event => { setQuantity(event.target.value); setError(""); setFeedback(""); }} aria-invalid={!!error && !valid && validDate} aria-describedby={`quick-view-availability${error && validDate ? " quick-view-error" : ""}`} className="type-body min-h-12 w-12 bg-background text-center" />
              <button type="button" disabled={value >= left || !left} onClick={() => changeQuantity(String(Math.min(left, (value || 0) + 1)))} aria-label="Increase quantity to add" className="flex size-12 items-center justify-center disabled:opacity-40"><Plus size={16} aria-hidden="true" /></button>
            </div>
        {selected > 0 && <Link to="/quote" state={{ rentalReturnTo: `${location.pathname}${location.search}#rental-collection` }} onClick={onClose} className="ds-button ds-button-secondary min-h-12">Review quote</Link>}
        <button type="submit" form="rental-quick-view-form" disabled={validDate && left === 0} className="ds-button ds-button-primary min-h-12 flex-1 gap-ds-sm disabled:cursor-not-allowed disabled:opacity-50">Add to quote <Plus size={16} aria-hidden="true" /></button>
      </div>
      </>}
        <div className="flex flex-wrap items-center justify-between gap-x-ds-lg gap-y-ds-xs">
          <button type="button" onClick={onClose} className="type-label min-h-12 underline underline-offset-4">Keep exploring</button>
          <Link to={`/rentals/${product.id}`} state={{ rentalReturnTo: `${location.pathname}${location.search}#rental-collection` }} onClick={onClose} className="type-label inline-flex min-h-12 items-center gap-ds-sm">Full item details <ArrowUpRight size={15} aria-hidden="true" /></Link>
        </div>
    </footer>
  </dialog>;
}
