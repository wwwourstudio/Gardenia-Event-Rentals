import { useEffect, useRef, useState } from "react";
import { lockPageScroll } from "../lib/page-scroll-lock";
import { Link, useLocation } from "react-router-dom";
import { ArrowRight, FileText, Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { dateAfter, money, useRentals } from "../lib/rental-store";
import { rentalSelectionIssue } from "../lib/rental-selection-feedback";
import { removeRentalWithFocus } from "../lib/rental-focus";

export function RentalBag() {
  const { bagOpen, setBagOpen, cart, products, updateQuantity, subtotal, total, deposit, eventDate, address, eventPlan, setEventDate, available, cartValid, rate } = useRentals();
  const location = useLocation();
  const quoteState = location.pathname === "/rentals" ? { rentalReturnTo: `${location.pathname}${location.search}#rental-collection` } : location.state;
  const ref = useRef<HTMLDialogElement>(null);
  const previousLocation = useRef(location.key);
  const [feedback, setFeedback] = useState("");
  useEffect(() => {
    if (previousLocation.current === location.key) return;
    previousLocation.current = location.key;
    setBagOpen(false);
  }, [location.key, setBagOpen]);
  useEffect(() => {
    const dialog = ref.current;
    if (!bagOpen) { dialog?.close(); return; }
    const opener = document.activeElement as HTMLElement | null;
    if (!dialog?.open) dialog?.showModal();
    const releaseScroll = lockPageScroll();
    return () => {
      dialog?.close();
      releaseScroll();
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    };
  }, [bagOpen]);
  const close = () => setBagOpen(false);
  return <dialog ref={ref} onCancel={close} onClick={event => { if (event.target === event.currentTarget) close(); }} aria-labelledby="bag-title" className="rental-bag fixed inset-y-0 left-auto right-0 m-0 h-dvh max-h-none w-full max-w-lg overflow-y-auto border-l border-border bg-background p-0 font-body text-foreground backdrop:bg-primary/50">
    <div className="modal-stack h-full">
      <header className="mobile-bag-header flex shrink-0 items-start justify-between gap-ds-md border-b border-border p-ds-lg"><div><p className="type-caption mb-ds-sm text-muted-foreground">YOUR RENTAL QUOTE</p><h2 id="bag-title" tabIndex={-1} className="mobile-bag-title type-heading">Your collection.</h2></div><button type="button" aria-label="Close rental bag" onClick={close} className="flex size-11 shrink-0 items-center justify-center"><X size={22} strokeWidth={1} /></button></header>
      <p role="status" aria-atomic="true" className="sr-only">{feedback}</p>
      {cart.length === 0 ? <div className="flex flex-1 flex-col items-center justify-center p-ds-2xl text-center"><ShoppingBag size={40} strokeWidth={1} className="mb-ds-lg text-muted-foreground" /><h3 className="type-heading">A beautiful beginning.</h3><p className="type-body mt-ds-md text-muted-foreground">No rental pieces selected yet. Explore the collection and add the details you love; your event plans stay with you while you browse.</p><Link to="/rentals#rental-collection" onClick={close} className="ds-button ds-button-primary mt-ds-xl min-h-12 gap-ds-lg">Find your first piece <ArrowRight size={16} /></Link><Link to="/request-quote?service=rentals&from=rental-search" onClick={close} className="type-label mt-ds-md inline-flex min-h-11 items-center underline">Ask Gardenia to help me choose</Link><p className="type-caption mt-ds-lg text-muted-foreground">No payment or commitment to start exploring.</p></div> : <>
        <div data-modal-body>
        <div className="ds-field border-b border-border p-ds-lg"><label htmlFor="bag-date" className="ds-field-label">Your event date</label><input id="bag-date" className="ds-input min-h-12" type="date" value={eventDate} min={dateAfter(0)} onChange={event => setEventDate(event.target.value)} /><p className="type-caption mt-ds-sm text-muted-foreground">{eventDate ? "Preview inventory only. Nothing is reserved yet." : "An undated estimate is welcome. Select dates before booking."}</p>
          <dl className="mt-ds-md space-y-ds-sm border-t border-border pt-ds-md">
            <div><dt className="type-caption text-muted-foreground">Venue / event address</dt><dd className="type-caption break-words">{address.trim() || "Add your venue in quote review"}</dd></div>
            <div><dt className="type-caption text-muted-foreground">Your preference</dt><dd className="type-caption">{eventPlan.fulfillment === "pickup" ? "Pickup requested · subject to approval" : "Delivery requested · eligibility not yet verified"}</dd></div>
          </dl>
        </div>
        <ul className="flex-1 px-ds-lg">{cart.map((line, index) => {
          const product = products.find(item => item.id === line.productId);
          const issue = rentalSelectionIssue(product, line.quantity, available(line.productId), eventDate);
          return <li key={line.productId} className={product?.className ?? "bag-rental-line"}>
            <div className="mobile-bag-line grid grid-cols-[72px_minmax(0,1fr)] gap-ds-md border-b border-border py-ds-lg">
              <Link to={`/rentals/${line.productId}`} onClick={close} className="block aspect-[0.8] overflow-hidden bg-secondary">{product && <img src={product.image} alt={product.name} className="h-full w-full object-cover" onError={event => { event.currentTarget.hidden = true; }} />}</Link>
              <div><p className="type-caption text-muted-foreground">{product?.category ?? "Item needs review"}</p><div className="mt-ds-xs flex flex-wrap items-start justify-between gap-ds-sm"><h3 className="type-label"><Link to={`/rentals/${line.productId}`} onClick={close} className="hover:underline">{product?.name ?? "Unlisted rental"}</Link></h3><p className="type-label whitespace-nowrap">{product ? money(rate(product) * line.quantity) : "TBC"}</p></div>
                <div className="mobile-bag-controls mt-ds-md flex items-center justify-between gap-ds-sm"><div className="flex items-center border border-border"><button type="button" disabled={line.quantity <= 1 || !product?.active || available(line.productId) < 1} className="flex size-11 items-center justify-center disabled:cursor-not-allowed disabled:opacity-40" aria-label={`Decrease ${product?.name ?? "item"} quantity`} onClick={() => updateQuantity(line.productId, Math.min(line.quantity - 1, available(line.productId)))}><Minus size={14} /></button><output className="type-label min-w-8 text-center" aria-label={`Quantity of ${product?.name ?? "unlisted rental"}`} aria-live="polite" aria-atomic="true">{line.quantity}</output><button type="button" className="flex size-11 items-center justify-center disabled:cursor-not-allowed disabled:opacity-40" disabled={!product?.active || line.quantity >= available(line.productId)} aria-label={`Increase ${product?.name ?? "item"} quantity`} onClick={() => updateQuantity(line.productId, line.quantity + 1)}><Plus size={14} /></button></div><button type="button" className="flex size-11 items-center justify-center text-muted-foreground" aria-label={`Remove ${product?.name ?? "item"} from bag`} onClick={event => removeRentalWithFocus(event.currentTarget, () => { if (!updateQuantity(line.productId, 0)) return false; setFeedback(`${product?.name ?? "Rental"} removed. Your other selections and event details are kept.`); return true; }, "bag-title")}><Trash2 size={16} strokeWidth={1} /></button></div>
                {issue && <div className="mt-ds-md border-l-2 border-warning-foreground/40 bg-warning p-ds-md">
                  <p className="type-label text-warning-foreground">{issue.label}</p>
                  <p role="status" className="type-caption mt-ds-sm text-warning-foreground">{issue.detail}</p>
                  {issue.kind === "limited" && <button type="button" onClick={() => updateQuantity(line.productId, available(line.productId))} className="type-label mt-ds-sm min-h-11 underline underline-offset-4">{`Use ${available(line.productId)} ${available(line.productId) === 1 ? "piece" : "pieces"}`}</button>}
                </div>}
              </div>
            </div>
          </li>;
        })}</ul>
        <div className="space-y-ds-md border-b border-border p-ds-lg"><dl className="space-y-ds-md"><div className="flex justify-between gap-ds-md"><dt className="type-body text-muted-foreground">Rental subtotal</dt><dd className="type-body">{money(subtotal)}</dd></div><div className="flex justify-between gap-ds-md"><dt className="type-body text-muted-foreground">Minimum after studio approval</dt><dd className="type-body shrink-0">{deposit > 0 ? money(deposit) : "To be confirmed"}</dd></div></dl><p className="type-caption text-muted-foreground">Review your event details, quantities, configured charges and payment breakdown together before continuing.</p>{!cartValid && <p role="status" className="type-caption text-destructive">Some pieces need your attention before booking.</p>}</div>
        </div>
        <footer className="space-y-ds-sm bg-secondary p-ds-md sm:p-ds-lg">
          <dl><div className="flex justify-between gap-ds-md"><dt className="type-label">Estimated event total</dt><dd className="type-body font-bold">{money(total)}</dd></div></dl>
          <Link to="/quote" state={quoteState} onClick={close} className="ds-button ds-button-primary min-h-12 w-full justify-between gap-ds-md"><span>Review my event quote</span><ArrowRight size={17} /></Link>
          <Link to="/quote#estimate-preview-heading" state={quoteState} onClick={close} className="type-caption flex min-h-11 items-center justify-center gap-ds-sm underline"><FileText size={15} />Preview & download estimate PDF</Link>
          <p className="type-caption text-center text-muted-foreground">Estimate only · Nothing reserved or charged</p>
        </footer>
      </>}
    </div>
  </dialog>;
}
