import { Link } from "react-router-dom";
import { ArrowUpRight, Flower2 } from "lucide-react";
import { displayDate, money } from "../../lib/rental-store";
import { editorial, contactEmail } from "../../lib/gardenia-editorial";
import { WebsitePhoto } from "../../lib/website-photography";
import type { QuoteRequestController } from "./useQuoteRequest";

export function QuoteRequestSummary({ controller }: { controller: QuoteRequestController }) {
  const { draft, rentals, rentalReviewSubtotal, canSend } = controller;
  const quantity = rentals.cart.reduce((sum, line) => sum + line.quantity, 0);
  const ideaCount = controller.atelierBoard ? controller.atelierBoard.references.length : rentals.eventPlan.inspiration?.length || 0;
  return <aside aria-label="Inquiry summary" className="min-w-0 space-y-ds-lg">
    <figure className="hidden lg:block">
      <div className="aspect-[16/7] overflow-hidden bg-secondary"><WebsitePhoto slot="inquiry.table" width={800} height={350} decoding="async" className="h-full w-full object-cover object-center" /></div>
      <figcaption className="type-caption mt-ds-sm text-muted-foreground">A setting that feels like you.</figcaption>
    </figure>
    <div className="bg-primary p-ds-lg text-primary-foreground">
      <div className="mb-ds-md flex items-center justify-between gap-ds-md"><h2 className="type-label text-primary-foreground">YOUR INQUIRY AT A GLANCE</h2><Flower2 size={23} strokeWidth={1} aria-hidden="true" /></div>
      <dl className="divide-y divide-primary-foreground/25">
        <div className="grid grid-cols-[1fr_2fr] gap-ds-md pb-ds-sm"><dt className="type-caption text-primary-foreground/75">Occasion</dt><dd className="type-body text-right">{draft.occasion || "Still deciding"}</dd></div>
        <div className="grid grid-cols-[1fr_2fr] gap-ds-md py-ds-sm"><dt className="type-caption text-primary-foreground/75">Date</dt><dd className="type-body text-right">{draft.flexibleDate ? "Flexible" : draft.date ? displayDate(draft.date) : "To be decided"}</dd></div>
        <div className="grid grid-cols-[1fr_2fr] gap-ds-md py-ds-sm"><dt className="type-caption text-primary-foreground/75">Location</dt><dd className="type-body break-words text-right">{draft.venue || "Open to ideas"}</dd></div>
        {draft.guests && <div className="grid grid-cols-[1fr_2fr] gap-ds-md py-ds-sm"><dt className="type-caption text-primary-foreground/75">Guests</dt><dd className="type-body text-right">{draft.guests}</dd></div>}
        {draft.services.length > 0 && <div className="py-ds-sm"><dt className="type-caption text-primary-foreground/75">Design direction</dt><dd className="type-body mt-ds-xs">{draft.services.join(" · ")}</dd></div>}
        {draft.budget && <div className="py-ds-sm"><dt className="type-caption text-primary-foreground/75">Planning budget</dt><dd className="type-body mt-ds-xs">{draft.budget}</dd></div>}
      </dl>
      {(quantity > 0 || ideaCount > 0) && <p className="type-caption border-t border-primary-foreground/25 pt-ds-md text-primary-foreground/85">{[quantity > 0 ? `${quantity} rental pieces included` : "", ideaCount > 0 ? `${ideaCount} inspiration ${ideaCount === 1 ? "idea" : "ideas"} included` : ""].filter(Boolean).join(" · ")}</p>}
      {quantity > 0 && <p className="type-body mt-ds-sm tabular-nums">{`${money(rentalReviewSubtotal)} preliminary rental subtotal`}</p>}
      <p className="type-caption mt-ds-md text-primary-foreground/75">Inquiry only. No date, inventory, delivery, or price is confirmed. No payment is taken.</p>
    </div>
    {controller.atelierBoard && <section className="border border-border bg-secondary p-ds-lg" aria-labelledby="inquiry-atelier-title"><p className="type-label text-muted-foreground">ATELIER BOARD ATTACHED</p><h3 id="inquiry-atelier-title" className="type-heading mt-ds-sm">{controller.atelierBoard.title}</h3><p className="type-body mt-ds-md">{`${controller.atelierBoard.picks.filter(pick => pick.selected).length} rental references · mood, palette & floral direction`}</p><p className="type-caption mt-ds-sm text-muted-foreground">The complete design snapshot is included in Review & send and your prepared message. References do not add rental charges.</p></section>}
    {controller.atelierHandoffMissing && <section className="border border-input bg-secondary p-ds-lg"><h3 className="type-label">No ATELIER board attached</h3><p className="type-body mt-ds-sm text-muted-foreground">The board was removed or is unavailable in this tab. You can continue without it or reopen a saved board to attach it again.</p><Link to="/inspiration#atelier-design-board" className="type-label mt-ds-sm inline-flex min-h-11 items-center underline underline-offset-4">Reopen saved boards</Link></section>}
    <div className="border-t border-border pt-ds-md">
      <p className="type-caption text-muted-foreground">{canSend ? "Online sending · Configured. You’ll review before anything sends." : "Online sending · Not connected. We’ll prepare an email for you to send."}</p>
      <div className="mt-ds-sm flex flex-wrap gap-x-ds-lg">
        <a href={`mailto:${contactEmail}`} className="type-label inline-flex min-h-11 items-center gap-ds-xs underline underline-offset-4">Email us instead<ArrowUpRight size={15} aria-hidden="true" /></a>
        <Link to="/rentals" className="type-label inline-flex min-h-11 items-center gap-ds-xs underline underline-offset-4">Rentals only<ArrowUpRight size={15} aria-hidden="true" /></Link>
      </div>
    </div>
  </aside>;
}
