import { Link } from "react-router-dom";
import { ArrowUpRight, Check, CircleAlert, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { money, useRentals } from "../lib/rental-store";
import { rentalRate } from "../lib/quote";
import { isEventDate } from "../lib/public-validation";
import { useRentalQuantity } from "../lib/use-rental-quantity";
import { rentalSelectionIssue } from "../lib/rental-selection-feedback";
import { QuoteSelectionGuidance } from "./QuoteSelectionGuidance";
import { removeRentalWithFocus } from "../lib/rental-focus";

type Props = { date: string; idPrefix: string; inquiry?: boolean; onEditDate?: () => void };

export function QuoteReviewRentals({ date, idPrefix, inquiry = false, onEditDate }: Props) {
  const { cart, products, available, updateQuantity, setNotice } = useRentals();
  const dated = isEventDate(date);
  const count = cart.reduce((sum, line) => sum + line.quantity, 0);
  const quantities = useRentalQuantity(date, (id, quantity) => updateQuantity(id, quantity, date));

  if (!cart.length) return <div className="border border-dashed border-border bg-secondary/50 p-ds-lg">
    <ShoppingBag size={22} strokeWidth={1.2} aria-hidden="true" />
    <p className="type-label mt-ds-md">Your collection is still taking shape.</p>
    <p className="type-body mt-ds-sm text-muted-foreground">{inquiry ? "Explore the rentals or continue for studio guidance. Your event details stay in this draft." : "Choose a rental to begin your itemized request. Your event details are kept."}</p>
    <Link to="/rentals#rental-collection" className="ds-button ds-button-primary mt-ds-lg min-h-12 gap-ds-sm">Find your first piece <ArrowUpRight size={14} aria-hidden="true" /></Link>
    {!inquiry && <Link to="/request-quote?service=rentals&from=rental-search" className="type-label mt-ds-sm flex min-h-11 items-center underline underline-offset-4">Let the studio help me choose</Link>}
  </div>;

  return <div>
    <p aria-live="polite" aria-atomic="true" className="type-caption mb-ds-md text-muted-foreground">{`${cart.length} ${cart.length === 1 ? "style" : "styles"} · ${count} ${count === 1 ? "piece" : "pieces"} · quantities update your estimate`}</p>
    <QuoteSelectionGuidance date={date} inquiry={inquiry} onEditDate={onEditDate} />
    <ul aria-label="Selected rentals and quantities" className="divide-y divide-border border-y border-border">
      {cart.map((line, index) => {
        const product = products.find(item => item.id === line.productId);
        const remaining = available(line.productId, date);
        const issue = rentalSelectionIssue(product, line.quantity, remaining, date);
        const price = product ? rentalRate(product, date) : 0;
        const quantityId = `${idPrefix}-quantity-${line.productId}`;
        const message = quantities.messages[line.productId];
        return <li key={line.productId} data-product-id={line.productId} data-product-order={index} className={product?.className ?? `quote-review-line-${index}`}>
          <div className="quote-rental-row grid grid-cols-[64px_minmax(0,1fr)] items-start gap-ds-md py-ds-lg sm:grid-cols-[80px_minmax(0,1fr)_auto] sm:gap-ds-lg">
            <div className="quote-rental-image relative aspect-[4/5] overflow-hidden bg-secondary">
              <ShoppingBag size={20} strokeWidth={1} aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-muted-foreground" />
              {product?.image && <img src={product.image} alt="" width={160} height={200} loading="lazy" className="relative h-full w-full object-cover" onError={event => { event.currentTarget.hidden = true; }} />}
            </div>
            <div className="min-w-0">
              <h4 className="type-label break-words text-pretty">{product?.name ?? "Rental needs studio review"}</h4>
              <p className="type-caption mt-ds-xs text-muted-foreground">{product?.category ?? line.productId}</p>
              <p className="type-caption mt-ds-sm text-muted-foreground">{product ? `${money(price)} each / event day` : "Price to be confirmed"}</p>
              <p id={`${quantityId}-help`} data-flagged={!!issue} className="type-caption mt-ds-sm flex items-start gap-ds-xs text-muted-foreground data-[flagged=true]:text-warning-foreground">
                {issue ? <CircleAlert size={14} className="mt-ds-xs shrink-0" aria-hidden="true" /> : dated ? <Check size={14} className="mt-ds-xs shrink-0 text-success-foreground" aria-hidden="true" /> : null}
                <span>{issue ? issue.label : dated ? `${remaining} available · subject to confirmation` : "Date needed to check stock"}</span>
              </p>
            </div>
            <dl className="quote-rental-total col-start-2 sm:col-start-3 sm:text-right">
              <dt className="type-caption text-muted-foreground">Line total</dt>
              <dd className="type-label mt-ds-xs tabular-nums" aria-live="polite" aria-atomic="true">{product ? money(price * line.quantity) : "To be confirmed"}</dd>
            </dl>
            <div className="quote-rental-controls col-span-2 min-w-0 sm:col-span-2 sm:col-start-2">
              <div className="flex flex-wrap items-end justify-between gap-ds-md">
                <div>
                  <label htmlFor={quantityId} className="type-caption mb-ds-sm block text-muted-foreground">Quantity</label>
                  <div className="inline-flex items-center border border-input bg-background">
                    <button type="button" disabled={line.quantity <= 1 || !product?.active || remaining < 1} onClick={() => quantities.adjust(line.productId, Math.min(line.quantity - 1, remaining), remaining)} aria-label={`Decrease ${product?.name ?? "rental"} quantity`} className="flex size-12 items-center justify-center hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-40"><Minus size={15} aria-hidden="true" /></button>
                    <input id={quantityId} aria-label={`Quantity of ${product?.name ?? "unlisted rental"}`} type="text" role="spinbutton" inputMode="numeric" pattern="[0-9]*" autoComplete="off" aria-valuemin={1} aria-valuemax={Math.max(1, remaining)} aria-valuenow={line.quantity} value={quantities.value(line.productId, line.quantity)} disabled={!product?.active || remaining < 1} aria-invalid={!!issue || quantities.invalid(line.productId, remaining)} aria-describedby={`${quantityId}-help${issue ? ` ${quantityId}-issue` : ""}${message ? ` ${quantityId}-message` : ""}`} onFocus={event => event.currentTarget.select()} onChange={event => quantities.edit(line.productId, event.target.value, remaining)} onBlur={() => quantities.finish(line.productId, line.quantity, remaining)} onKeyDown={event => {
                      if (event.key === "Enter") { event.preventDefault(); quantities.finish(line.productId, line.quantity, remaining); }
                      if (event.key === "ArrowUp" || event.key === "ArrowDown") { event.preventDefault(); quantities.adjust(line.productId, line.quantity + (event.key === "ArrowUp" ? 1 : -1), remaining); }
                    }} className="quote-quantity-input ds-input min-h-12 w-12 rounded-none border-x border-y-0 border-border bg-background px-ds-xs text-center disabled:opacity-50" />
                    <button type="button" disabled={!product?.active || line.quantity >= remaining} onClick={() => quantities.adjust(line.productId, line.quantity + 1, remaining)} aria-label={`Increase ${product?.name ?? "rental"} quantity`} className="flex size-12 items-center justify-center hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-40"><Plus size={15} aria-hidden="true" /></button>
                  </div>
                </div>
                <button type="button" onClick={event => removeRentalWithFocus(event.currentTarget, () => { if (!updateQuantity(line.productId, 0)) return false; setNotice(`${product?.name ?? "Rental"} removed. Your other details are kept.`); return true; })} aria-label={`Remove ${product?.name ?? "rental"} from request`} className="type-caption inline-flex min-h-12 items-center gap-ds-sm text-muted-foreground hover:text-destructive"><Trash2 size={16} aria-hidden="true" />Remove</button>
              </div>
              {message && <p id={`${quantityId}-message`} role="status" className="type-caption mt-ds-sm text-destructive">{message}</p>}
              {issue && <div className="mt-ds-md border-l-2 border-warning-foreground bg-warning p-ds-md">
                <p id={`${quantityId}-issue`} role="status" className="type-body text-warning-foreground">{issue.detail}</p>
                {inquiry && <p className="type-body mt-ds-sm text-warning-foreground">You can include this piece for studio review; availability is not promised.</p>}
                <div className="mt-ds-sm flex flex-wrap gap-x-ds-lg gap-y-ds-xs">
                  {issue.kind === "limited" && <button type="button" onClick={() => quantities.adjust(line.productId, remaining, remaining)} className="type-label min-h-11 underline underline-offset-4">{`Use ${remaining} ${remaining === 1 ? "piece" : "pieces"}`}</button>}
                  <Link to="/rentals#rental-collection" className="type-label inline-flex min-h-11 items-center underline underline-offset-4">Explore alternatives</Link>
                </div>
              </div>}
            </div>
          </div>
        </li>;
      })}
    </ul>
    <Link to="/rentals#rental-collection" className="type-caption mt-ds-sm inline-flex min-h-12 items-center gap-ds-sm underline underline-offset-4">Add more rental pieces <ArrowUpRight size={14} aria-hidden="true" /></Link>
  </div>;
}
