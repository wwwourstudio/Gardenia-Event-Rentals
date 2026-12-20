import { forwardRef } from "react";
import { gardeniaBrand } from "../lib/gardenia-brand";
import { displayDate, money, useRentals } from "../lib/rental-store";
import { eventNotes } from "../lib/quote";
import { PricingBreakdown } from "./PricingBreakdown";

export const QuoteDocument = forwardRef<HTMLDivElement, { reference: string; prepared: string }>(function QuoteDocument({ reference, prepared }, ref) {
  const { cart, products, eventPlan, eventDate, address, pricing, cartValid, rate } = useRentals();
  const chunks = Array.from({ length: Math.max(1, Math.ceil(cart.length / 3)) }, (_, index) => cart.slice(index * 3, index * 3 + 3));
  return <div ref={ref} className="quote-print-root space-y-ds-xl" aria-label="Gardenia rental estimate document">
    {chunks.map((lines, pageIndex) => <article key={pageIndex} data-quote-page className="quote-paper flex flex-col bg-background p-ds-2xl text-foreground">
      <header className="flex items-start justify-between gap-ds-xl border-b border-border pb-ds-lg">
        <div><img src={gardeniaBrand.logo} alt="Gardenia Event Decor" width="150" height="83" className="h-auto w-36 object-contain" onError={event => { event.currentTarget.hidden = true; }} /><p className="type-caption mt-ds-sm text-muted-foreground">EVENT RENTALS · FLORAL DESIGN · CELEBRATIONS</p></div>
        <div className="pt-ds-md text-right"><p className="type-label">RENTAL ESTIMATE</p><p className="type-caption mt-ds-sm text-muted-foreground">{reference}</p><p className="type-caption mt-ds-xs text-muted-foreground">{`Prepared ${prepared}`}</p><p className="type-caption mt-ds-xs text-muted-foreground">{`Page ${pageIndex + 1} of ${chunks.length}`}</p></div>
      </header>
      <div className="py-ds-lg"><p className="type-caption mb-ds-sm text-muted-foreground">THOUGHTFULLY CHOSEN. BEAUTIFULLY CELEBRATED.</p><h2 className="type-heading">{pageIndex === 0 ? "A celebration, considered." : "The beautiful details, continued."}</h2><p className="type-body mt-ds-sm">{eventPlan.eventName || "Your Gardenia event collection"}</p></div>
      <dl className="grid grid-cols-3 gap-ds-lg border-y border-border py-ds-md">
        <div><dt className="type-caption text-muted-foreground">PREPARED FOR</dt><dd className="type-label mt-ds-sm break-words">{eventPlan.clientName || "Client to be confirmed"}</dd><dd className="type-caption mt-ds-xs break-words text-muted-foreground">{eventPlan.email || "Contact details to follow"}</dd></div>
        <div><dt className="type-caption text-muted-foreground">THE OCCASION</dt><dd className="type-label mt-ds-sm">{eventPlan.eventType}</dd><dd className="type-caption mt-ds-xs text-muted-foreground">{eventDate ? displayDate(eventDate) : "Event date to be confirmed"}</dd>{eventPlan.guests && <dd className="type-caption mt-ds-xs text-muted-foreground">{`${eventPlan.guests} guests`}</dd>}</div>
        <div><dt className="type-caption text-muted-foreground">THE SETTING</dt><dd className="type-caption mt-ds-sm break-words">{address || "Venue to be confirmed"}</dd><dd className="type-caption mt-ds-xs text-muted-foreground">{eventPlan.fulfillment === "delivery" ? "Local delivery · Not yet verified" : "Pickup requested · Approval pending"}</dd></div>
      </dl>
      <table className="mt-ds-lg w-full table-fixed border-collapse text-left"><caption className="sr-only">Rental pieces with quantities, unit prices and line totals</caption><thead><tr className="border-b border-border"><th scope="col" className="type-caption w-[55%] pb-ds-sm text-muted-foreground">YOUR SELECTED PIECES</th><th scope="col" className="type-caption w-[10%] pb-ds-sm text-center text-muted-foreground">QTY</th><th scope="col" className="type-caption w-[16%] pb-ds-sm text-right text-muted-foreground">EACH</th><th scope="col" className="type-caption pb-ds-sm text-right text-muted-foreground">AMOUNT</th></tr></thead>
        <tbody>{lines.map((line, index) => { const product = products.find(item => item.id === line.productId); return <tr key={line.productId} className={product?.className ?? "estimate-line"}>
          <td className="border-b border-border py-ds-md pr-ds-md"><div className="flex items-center gap-ds-md"><div className="h-20 w-16 shrink-0 overflow-hidden bg-secondary">{product?.image && <img src={product.image} alt={product.name} className="h-full w-full object-cover" onError={event => { event.currentTarget.hidden = true; }} />}</div><div className="min-w-0"><p className="type-label break-words">{product?.name ?? "Unlisted rental · review required"}</p><p className="type-caption mt-ds-xs text-muted-foreground">{product?.category ?? line.productId}</p><p className="type-caption mt-ds-xs text-muted-foreground">{product?.id ?? ""}</p></div></div></td>
          <td className="type-body border-b border-border py-ds-md text-center">{line.quantity}</td><td className="type-caption border-b border-border py-ds-md text-right">{product ? money(rate(product)) : "TBC"}</td><td className="type-label border-b border-border py-ds-md text-right">{product ? money(rate(product) * line.quantity) : "TBC"}</td>
        </tr>; })}</tbody>
      </table>
      {pageIndex === chunks.length - 1 ? <div className="mt-ds-lg grid grid-cols-[1fr_0.9fr] gap-ds-2xl">
        <div><p className="type-label">A note on your estimate</p><p className="type-caption mt-ds-sm text-muted-foreground">This is a planning estimate using sample pricing and device-local inventory, not an invoice or confirmed reservation. Gardenia must approve pricing, stock, logistics and payment before booking.</p><p className="type-caption mt-ds-sm text-muted-foreground">Only listed pieces are included. Styling and florals shown in images are not a package. No payment has been received.</p>{!cartValid && <p className="type-caption mt-ds-sm text-destructive">Some items need inventory review before booking.</p>}</div>
        <div><PricingBreakdown quote={pricing} compact showPayment /><p className="type-body mt-ds-md text-muted-foreground">Nothing due now. Product/category payment rules included; payable only after studio confirmation.</p></div>
      </div> : <p className="type-caption mt-ds-lg text-right text-muted-foreground">More selected pieces and the complete estimate summary follow on the next page.</p>}
      {pageIndex === chunks.length - 1 && eventNotes(eventPlan) && <div className="mt-ds-lg border-t border-border pt-ds-md"><p className="type-label">Your event notes & inspiration</p><p className="type-caption mt-ds-sm whitespace-pre-wrap break-words text-muted-foreground">{eventNotes(eventPlan)}</p></div>}
      <footer className="mt-auto pt-ds-xl"><div className="flex items-end justify-between gap-ds-xl border-t border-border pt-ds-md"><div><p className="type-label">GARDENIA EVENT DECOR</p><p className="type-caption mt-ds-xs text-muted-foreground">gardeniaeventdecor@gmail.com</p></div><p className="type-caption text-right text-muted-foreground">Beautifully imagined.<br />Unforgettably yours.</p></div></footer>
    </article>)}
  </div>;
});
