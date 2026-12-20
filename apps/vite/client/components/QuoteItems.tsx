import { Link } from "react-router-dom";
import { ArrowUpRight, CircleAlert, Minus, Plus, Trash2 } from "lucide-react";
import { money, useRentals } from "../lib/rental-store";
import { useRentalQuantity } from "../lib/use-rental-quantity";
import { rentalSelectionIssue } from "../lib/rental-selection-feedback";
import { QuoteSelectionGuidance } from "./QuoteSelectionGuidance";
import { removeRentalWithFocus } from "../lib/rental-focus";

export function QuoteItems({ returnTo = "/rentals#rental-collection", onEditDate }: { returnTo?: string; onEditDate?: () => void }) {
  const { cart, products, available, updateQuantity, eventDate, rate, setNotice } = useRentals();
  const quantities = useRentalQuantity(eventDate, updateQuantity);
  const count = cart.reduce((sum, line) => sum + line.quantity, 0);
  return <section aria-labelledby="quote-items-heading" className="border-t border-border pt-ds-xl">
    <div className="mb-ds-md flex flex-wrap items-baseline justify-between gap-ds-md">
      <h2 id="quote-items-heading" tabIndex={-1} className="type-heading">Your selected pieces.</h2>
      <Link to={returnTo} className="type-caption flex min-h-12 items-center gap-ds-sm border-b border-foreground">Add more pieces <ArrowUpRight size={16} aria-hidden="true" /></Link>
    </div>
    <p aria-live="polite" aria-atomic="true" className="type-caption mb-ds-md text-muted-foreground">{`${cart.length} ${cart.length === 1 ? "style" : "styles"} · ${count} ${count === 1 ? "piece" : "pieces"} · quantities update your estimate`}</p>
    <QuoteSelectionGuidance date={eventDate} onEditDate={onEditDate} />
    <ul className="divide-y divide-border">{cart.map((line, index) => {
      const product = products.find(item => item.id === line.productId);
      const remaining = available(line.productId);
      const unitRate = product ? rate(product) : 0;
      const issue = rentalSelectionIssue(product, line.quantity, remaining, eventDate);
      const flagged = !!issue;
      const id = `quote-qty-${line.productId}`;
      const message = quantities.messages[line.productId];
      return <li key={line.productId} className={product?.className ?? `quote-editable-line-${index}`}>
        <div className="quote-rental-row grid grid-cols-[72px_minmax(0,1fr)] gap-ds-md py-ds-lg sm:grid-cols-[96px_minmax(0,1fr)_auto] sm:gap-ds-lg">
          <Link to={`/rentals/${line.productId}`} aria-label={product?.name ?? "View rental"} className="block aspect-[0.9] overflow-hidden bg-secondary">{product && <img src={product.image} alt="" className="h-full w-full object-cover" onError={event => { event.currentTarget.hidden = true; }} />}</Link>
          <div className="min-w-0">
            <p className="type-caption text-muted-foreground">{product?.category ?? "Item needs review"}</p>
            <h3 className="type-label mt-ds-xs break-words"><Link to={`/rentals/${line.productId}`} className="inline-flex min-h-11 items-center hover:underline">{product?.name ?? "Unlisted rental"}</Link></h3>
            <p className="type-body mt-ds-sm tabular-nums text-muted-foreground">{product ? `${money(unitRate)} / event day` : "Pricing requires review"}</p>
          </div>
          <dl className="col-start-2 sm:col-start-3 sm:text-right"><dt className="type-label text-muted-foreground">Line total</dt><dd className="type-body mt-ds-xs tabular-nums" aria-live="polite" aria-atomic="true">{product ? money(unitRate * line.quantity) : "To be confirmed"}</dd></dl>
          <div className="quote-rental-controls col-span-2 min-w-0 sm:col-span-2 sm:col-start-2">
            <label htmlFor={id} className="type-caption mb-ds-sm block text-muted-foreground">Quantity</label>
            <div className="flex flex-wrap items-center justify-between gap-ds-sm">
              <div className="inline-flex shrink-0 items-center border border-border bg-background">
                <button type="button" disabled={line.quantity <= 1 || !product?.active || remaining < 1} onClick={() => quantities.adjust(line.productId, Math.min(line.quantity - 1, remaining), remaining)} className="flex size-12 items-center justify-center hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-40" aria-label={`Decrease ${product?.name ?? "item"} quantity`}><Minus size={16} aria-hidden="true" /></button>
                <input id={id} aria-label={`Quantity of ${product?.name ?? "unlisted rental"}`} type="text" role="spinbutton" inputMode="numeric" pattern="[0-9]*" autoComplete="off" aria-valuemin={1} aria-valuemax={Math.max(1, remaining)} aria-valuenow={line.quantity} value={quantities.value(line.productId, line.quantity)} disabled={!product?.active || remaining < 1} aria-invalid={flagged || quantities.invalid(line.productId, remaining)} aria-describedby={`${id}-help${message ? ` ${id}-message` : ""}`} onFocus={event => event.currentTarget.select()} onChange={event => quantities.edit(line.productId, event.target.value, remaining)} onBlur={() => quantities.finish(line.productId, line.quantity, remaining)} onKeyDown={event => {
                  if (event.key === "Enter") { event.preventDefault(); quantities.finish(line.productId, line.quantity, remaining); }
                  if (event.key === "ArrowUp" || event.key === "ArrowDown") { event.preventDefault(); quantities.adjust(line.productId, line.quantity + (event.key === "ArrowUp" ? 1 : -1), remaining); }
                }} className="quote-quantity-input ds-input min-h-12 w-12 rounded-none border-x border-y-0 border-border bg-background px-ds-xs text-center disabled:opacity-50" />
                <button type="button" disabled={!product?.active || line.quantity >= remaining} onClick={() => quantities.adjust(line.productId, line.quantity + 1, remaining)} className="flex size-12 items-center justify-center hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-40" aria-label={`Increase ${product?.name ?? "item"} quantity`}><Plus size={16} aria-hidden="true" /></button>
              </div>
              <button type="button" onClick={event => removeRentalWithFocus(event.currentTarget, () => { if (!updateQuantity(line.productId, 0)) return false; setNotice(`${product?.name ?? "Rental"} removed from your quote. Your other event details are kept.`); return true; })} className="type-caption inline-flex min-h-12 min-w-12 items-center justify-center gap-ds-sm text-muted-foreground hover:text-destructive" aria-label={`Remove ${product?.name ?? "item"} from quote`}><Trash2 size={17} aria-hidden="true" /><span>Remove</span></button>
            </div>
            {issue && <p className="type-label mt-ds-md flex items-start gap-ds-sm text-destructive"><CircleAlert size={17} className="mt-ds-xs shrink-0" aria-hidden="true" />{issue.label}</p>}
            <p id={`${id}-help`} role={flagged ? "status" : undefined} className="type-caption mt-ds-sm text-muted-foreground data-[flagged=true]:text-destructive" data-flagged={flagged}>{issue?.detail ?? (!eventDate ? "Select dates to check stock." : `${remaining} available · subject to confirmation`)}</p>
            {issue && <div className="mt-ds-sm flex flex-wrap gap-x-ds-lg gap-y-ds-xs">
              {issue.kind === "limited" && <button type="button" onClick={() => quantities.adjust(line.productId, remaining, remaining)} className="type-label min-h-11 underline underline-offset-4">{`Use ${remaining} ${remaining === 1 ? "piece" : "pieces"}`}</button>}
              <Link to={returnTo} className="type-label inline-flex min-h-11 items-center underline underline-offset-4">Explore alternatives</Link>
            </div>}
            {message && <p id={`${id}-message`} role="status" className="type-caption mt-ds-sm text-destructive">{message}</p>}
          </div>
        </div>
      </li>;
    })}</ul>
  </section>;
}
