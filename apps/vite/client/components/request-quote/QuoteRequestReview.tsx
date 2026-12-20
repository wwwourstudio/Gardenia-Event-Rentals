import { Link } from "react-router-dom";
import { Pencil } from "lucide-react";
import { displayDate, money } from "../../lib/rental-store";
import { QuoteReviewRentals } from "../QuoteReviewRentals";
import { InspirationBrief } from "../inspiration/InspirationBrief";
import { InquiryBoardReview } from "./InquiryInspirationBoard";
import { AtelierInquiryReview } from "./AtelierInquiryReview";
import type { QuoteRequestController } from "./useQuoteRequest";

export function QuoteRequestReview({ controller }: { controller: QuoteRequestController }) {
  const { draft, navigateStep, reviewConfirmed, setReviewConfirmed, rentalReviewDate, rentalReviewSubtotal, rentals } = controller;
  return <div className="space-y-ds-lg">
    <section aria-labelledby="rq-review-occasion" className="border-t border-border pt-ds-sm">
      <div className="flex items-center justify-between gap-ds-md"><h4 id="rq-review-occasion" className="type-label">Your event</h4><button type="button" onClick={() => navigateStep(0)} className="type-label inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4"><Pencil size={13} aria-hidden="true" />Edit event</button></div>
      <dl className="grid gap-x-ds-xl gap-y-ds-sm sm:grid-cols-2">
        <div><dt className="type-caption text-muted-foreground">Occasion</dt><dd className="type-body">{draft.occasion}</dd></div>
        <div><dt className="type-caption text-muted-foreground">Date</dt><dd className="type-body">{draft.flexibleDate ? "Flexible / still deciding" : displayDate(draft.date)}</dd></div>
        <div><dt className="type-caption text-muted-foreground">Venue / city</dt><dd className="type-body break-words">{draft.venue || "To be decided"}</dd></div>
        <div><dt className="type-caption text-muted-foreground">Guests</dt><dd className="type-body">{draft.guests || "To be decided"}</dd></div>
      </dl>
    </section>
    <section aria-labelledby="rq-review-vision" className="border-t border-border pt-ds-sm">
      <div className="flex items-center justify-between gap-ds-md"><h4 id="rq-review-vision" className="type-label">Design & arrangements</h4><button type="button" onClick={() => navigateStep(1)} className="type-label inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4"><Pencil size={13} aria-hidden="true" />Edit design</button></div>
      <p className="type-body">{draft.services.join(" · ")}</p>
      <dl className="mt-ds-sm grid gap-ds-md sm:grid-cols-2"><div><dt className="type-caption text-muted-foreground">Planning budget</dt><dd className="type-body">{draft.budget || "Guidance requested"}</dd></div><div><dt className="type-caption text-muted-foreground">Fulfillment preference</dt><dd className="type-body">{draft.fulfillment}</dd></div></dl>
      {controller.hasPlanningContext && !controller.atelierBoard && <dl className="mt-ds-md grid gap-ds-md sm:grid-cols-2"><div><dt className="type-caption text-muted-foreground">Compass direction</dt><dd className="type-body">{rentals.eventPlan.style || "Open to guidance"}</dd></div><div><dt className="type-caption text-muted-foreground">Setting</dt><dd className="type-body">{rentals.eventPlan.setting || "To be decided"}</dd></div>{rentals.eventPlan.focus.length > 0 && <div className="sm:col-span-2"><dt className="type-caption text-muted-foreground">Styling focus</dt><dd className="type-body">{rentals.eventPlan.focus.join(" · ")}</dd></div>}</dl>}
      {draft.vision && <p className="type-body mt-ds-sm whitespace-pre-wrap break-words text-muted-foreground">{draft.vision}</p>}
      {draft.inspiration && <a href={draft.inspiration.trim()} target="_blank" rel="noopener noreferrer" className="type-label mt-ds-sm inline-flex min-h-11 items-center underline underline-offset-4">Open inspiration link<span className="sr-only"> (new tab)</span></a>}
      <p className="type-caption mt-ds-sm text-muted-foreground">{draft.fulfillment === "Delivery & setup" ? "Delivery requires studio verification of the owner-confirmed origin, 25-mile service area, access, and setup." : draft.fulfillment === "Pickup (rentals only)" ? "Pickup location, timing, and return arrangements require studio approval." : "The studio will help confirm suitable delivery or pickup arrangements."}</p>
      <InquiryBoardReview controller={controller} />
      {!controller.atelierBoard && <InspirationBrief disabled={controller.sending} />}
    </section>
    <AtelierInquiryReview controller={controller} />
    <section aria-labelledby="rq-review-contact" className="border-t border-border pt-ds-sm">
      <div className="flex items-center justify-between gap-ds-md"><h4 id="rq-review-contact" className="type-label">Contact details</h4><button type="button" onClick={() => navigateStep(2)} className="type-label inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4"><Pencil size={13} aria-hidden="true" />Edit contact</button></div>
      <p className="type-body">{draft.name}</p><p className="type-body break-all text-muted-foreground">{draft.email}</p>{draft.phone && <p className="type-body text-muted-foreground">{draft.phone}</p>}
    </section>
    {rentals.cart.length > 0 ? <section aria-labelledby="rq-review-rentals" className="border-t border-border pt-ds-md">
      <h4 id="rq-review-rentals" className="type-label mb-ds-md">Selected rentals & quantities</h4>
      <QuoteReviewRentals date={rentalReviewDate} idPrefix="inquiry-review" inquiry onEditDate={() => navigateStep(0)} />
      <dl className="mt-ds-md flex flex-wrap justify-between gap-ds-md bg-secondary p-ds-md"><dt className="type-body">Preliminary rental subtotal</dt><dd className="type-body tabular-nums">{money(rentalReviewSubtotal)}</dd></dl>
      <p className="type-caption mt-ds-sm text-muted-foreground">{draft.flexibleDate ? "Base rates only. Delivery, taxes, design services, availability, and final pricing require studio review." : "Rates reflect your inquiry date. Delivery, taxes, design services, availability, and final pricing require studio review."}</p>
    </section> : <p className="type-caption border-t border-border pt-ds-md text-muted-foreground">No rental pieces selected. That’s fine — ask for guidance, or <Link to="/rentals" className="inline-flex min-h-11 items-center text-foreground underline underline-offset-4">browse rentals</Link>.</p>}
    <div className="border border-input bg-secondary p-ds-md">
      <label className="type-body flex min-h-11 cursor-pointer items-start gap-ds-sm"><input id="rq-review-confirm" type="checkbox" required checked={reviewConfirmed} onChange={event => setReviewConfirmed(event.target.checked)} className="mt-ds-xs size-5 shrink-0 accent-primary" aria-describedby="rq-review-confirm-help" /><span>I’ve reviewed my details, rental quantities, and delivery or pickup preference.</span></label>
      <p id="rq-review-confirm-help" className="type-caption mt-ds-sm text-muted-foreground">An inquiry is not a booking. No payment is taken; dates, stock, pricing, and arrangements need studio approval. Changes require a fresh confirmation.</p>
    </div>
  </div>;
}
