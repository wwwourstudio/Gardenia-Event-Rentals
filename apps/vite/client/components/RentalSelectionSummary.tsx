import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowRight, CalendarDays, CircleAlert, Minus, Plus, RotateCcw, ShoppingBag, Trash2 } from "lucide-react";
import { displayDate, money, useRentals } from "../lib/rental-store";
import { isEventDate } from "../lib/public-validation";
import { rentalPriceLabel } from "../lib/rental-pricing";
import { PricingBreakdown } from "./PricingBreakdown";

export function RentalSelectionSummary({ onChooseDate, onBrowse, hasInventory }: { onChooseDate: () => void; onBrowse: () => void; hasInventory: boolean }) {
  const { cart, products, pricing, eventDate, cartValid, available, rate, updateQuantity, addToCart } = useRentals();
  const [removed, setRemoved] = useState<{ id: string; quantity: number; name: string } | null>(null);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  useEffect(() => { setDrafts({}); setError(""); }, [cart, eventDate]);
  const location = useLocation();
  const count = cart.reduce((sum, line) => sum + line.quantity, 0);
  const validDate = isEventDate(eventDate);
  const quoteState = { rentalReturnTo: `${location.pathname}${location.search}#rental-collection` };
  const remove = (id: string, quantity: number, name: string) => {
    if (!updateQuantity(id, 0)) { setError("This selection could not be removed. Check browser storage and try again; your quote is kept."); return; }
    setRemoved({ id, quantity, name }); setError("");
    setDrafts(previous => { const next = { ...previous }; delete next[id]; return next; });
    requestAnimationFrame(() => document.getElementById("rental-selection-title")?.focus({ preventScroll: true }));
  };
  const change = (id: string, value: number) => {
    if (!updateQuantity(id, value)) { setError("This quantity could not be saved. Check availability and browser storage, then try again."); return; }
    setDrafts(previous => { const next = { ...previous }; delete next[id]; return next; });
  };
  return <aside aria-labelledby="rental-selection-title" className="rental-live-summary self-start border border-border bg-background">
    <div className="border-b border-border bg-muted/30 p-ds-lg">
      <div className="flex items-center justify-between gap-ds-md"><p className="type-caption text-muted-foreground">YOUR SELECTIONS</p><ShoppingBag size={18} strokeWidth={1.2} aria-hidden="true" /></div>
      <h3 id="rental-selection-title" tabIndex={-1} className="type-heading mt-ds-sm text-[calc(var(--text-heading)*.75)]">Your quote</h3>
      <p role="status" className="type-caption mt-ds-sm text-muted-foreground">{`${cart.length} ${cart.length === 1 ? "selection" : "selections"} · ${count} ${count === 1 ? "piece" : "pieces"}`}</p>
    </div>
    <div className="p-ds-lg">
      <button type="button" onClick={onChooseDate} className="type-label flex min-h-11 w-full items-center justify-between gap-ds-sm border-b border-border pb-ds-md text-left"><span className="inline-flex items-center gap-ds-sm"><CalendarDays size={16} strokeWidth={1.2} aria-hidden="true" /><span>{validDate ? displayDate(eventDate) : "Select dates"}</span></span><span className="type-caption underline underline-offset-4">{validDate ? "Edit" : "Choose"}</span></button>
      {removed && <div role="status" className="mt-ds-md border border-border bg-secondary p-ds-md">
        <p className="type-caption text-muted-foreground">{`${removed.name} removed.`}</p>
        <button type="button" onClick={() => { if (addToCart(removed.id, removed.quantity)) { setRemoved(null); setError(""); } else setError("We couldn’t restore that quantity. Check the current availability."); }} className="type-label mt-ds-xs inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4"><RotateCcw size={14} aria-hidden="true" />Undo removal</button>
      </div>}
      {error && <p role="alert" className="type-caption mt-ds-sm text-destructive">{error}</p>}
      {count > 0 ? <>
        <ul className="rental-selection-list my-ds-sm overflow-y-auto" aria-label="Selected rentals">
          {cart.map((line, index) => {
            const product = products.find(item => item.id === line.productId);
            const stock = available(line.productId);
            const needsReview = !product?.active || line.quantity > stock;
            const raw = drafts[line.productId] ?? String(line.quantity);
            const valid = /^\d+$/.test(raw) && Number.isSafeInteger(Number(raw)) && Number(raw) >= 1 && Number(raw) <= stock;
            const saveQuantity = () => {
              if (valid) { change(line.productId, Number(raw)); return; }
              setDrafts(previous => { const next = { ...previous }; delete next[line.productId]; return next; });
              setError(`Quantity wasn’t changed. ${stock > 0 ? `Choose a whole quantity from 1 to ${stock}.` : "This item is unavailable; remove it or change your date."}`);
            };
            return <li key={line.productId} data-line={index} className={`border-b border-border py-ds-lg ${product?.className ?? ""}`}>
              <div className="flex items-start gap-ds-sm">
                <Link to={`/rentals/${line.productId}`} state={quoteState} aria-label={`View ${product?.name ?? "rental"}`} className="block h-16 w-12 shrink-0 overflow-hidden bg-secondary">{product?.image && <img src={product.image} alt="" className="h-full w-full object-cover" onError={event => { event.currentTarget.hidden = true; }} />}</Link>
                <div className="min-w-0 flex-1"><Link to={`/rentals/${line.productId}`} state={quoteState} className="type-label hover:underline">{product?.name ?? "Rental no longer listed"}</Link><p className="type-body mt-ds-xs text-muted-foreground">{product ? `${rentalPriceLabel(product, rate(product))} / ${product.unitLabel || "piece"}` : "Please remove this item"}</p></div>
                <button type="button" aria-label={`Remove ${product?.name ?? "rental"}`} onClick={() => remove(line.productId, line.quantity, product?.name ?? "Rental")} className="flex size-11 shrink-0 items-center justify-center text-muted-foreground hover:text-destructive"><Trash2 size={15} strokeWidth={1.3} aria-hidden="true" /></button>
              </div>
              <div className="mt-ds-md flex flex-wrap items-center justify-between gap-ds-sm">
                <div className="flex items-center border border-border">
                  <button type="button" disabled={line.quantity <= 1} aria-label={`Decrease ${product?.name ?? "rental"} quantity`} onClick={() => change(line.productId, line.quantity - 1)} className="flex size-11 items-center justify-center hover:bg-secondary disabled:opacity-40"><Minus size={13} aria-hidden="true" /></button>
                  <input aria-label={`Quantity of ${product?.name ?? "rental"} in quote`} type="number" inputMode="numeric" min={1} max={stock || 1} step={1} value={raw} aria-invalid={!valid} aria-describedby={!valid ? `summary-quantity-${line.productId}` : undefined} onChange={event => { setError(""); setDrafts(previous => ({ ...previous, [line.productId]: event.target.value })); }} onBlur={saveQuantity} onKeyDown={event => { if (event.key === "Enter") { event.preventDefault(); saveQuantity(); } }} className="type-body min-h-12 w-16 bg-background px-ds-md text-center tabular-nums" />
                  <button type="button" disabled={line.quantity >= stock || !product?.active} aria-label={`Increase ${product?.name ?? "rental"} quantity`} onClick={() => change(line.productId, line.quantity + 1)} className="flex size-11 items-center justify-center hover:bg-secondary disabled:opacity-40"><Plus size={13} aria-hidden="true" /></button>
                </div>
                <p className="type-label tabular-nums">{money(product ? rate(product) * line.quantity : 0)}</p>
              </div>
              {!valid && <p id={`summary-quantity-${line.productId}`} role="alert" className="type-caption mt-ds-sm text-destructive">{stock ? `Enter 1–${stock}, then leave the field to save.` : "No quantity available. Remove this item or change your date."}</p>}
              {needsReview && <p className="type-caption mt-ds-sm flex items-start gap-ds-sm text-destructive"><CircleAlert size={15} className="shrink-0" aria-hidden="true" /><span>{!product?.active ? "No longer listed. Please remove." : `${stock} available. Adjust your quantity.`}</span></p>}
            </li>;
          })}
        </ul>
        <div className="pt-ds-md"><PricingBreakdown quote={pricing} compact showPayment /></div>
        {!cartValid && <p role="status" className="type-caption mt-ds-lg flex items-start gap-ds-sm text-destructive"><CircleAlert size={16} className="shrink-0" aria-hidden="true" /><span>Some selections need attention. Review them before sending.</span></p>}
        {!validDate && <p className="type-caption mt-ds-md text-warning-foreground">Choose a valid date to recheck these selections.</p>}
        <Link to="/quote" state={quoteState} className="ds-button ds-button-primary mt-ds-lg min-h-12 w-full justify-between gap-ds-md">Review my quote <ArrowRight size={16} aria-hidden="true" /></Link>
        <p className="type-body mt-ds-md text-muted-foreground">No payment to request a quote. Final stock, fees and arrangements need studio approval.</p>
      </> : <div className="py-ds-xl">
        <ShoppingBag size={28} strokeWidth={1} className="mb-ds-lg text-muted-foreground" aria-hidden="true" />
        <h4 className="type-label">Room for something beautiful.</h4>
        <p className="type-body mt-ds-sm text-muted-foreground">{hasInventory ? "Add your favorite pieces. Your estimate will take shape here." : "Tell the studio what you’re imagining for a tailored rental quote."}</p>
        {hasInventory ? <button type="button" onClick={onBrowse} className="type-label mt-ds-md inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4">Explore pieces <ArrowRight size={15} aria-hidden="true" /></button> : <Link to="/request-quote?service=rentals&from=rental-search" className="ds-button ds-button-primary mt-ds-lg min-h-12 w-full">Request a rental quote</Link>}
      </div>}
    </div>
  </aside>;
}
