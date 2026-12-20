import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { displayDate, useRentals } from "../lib/rental-store";
import { isEventDate } from "../lib/public-validation";
import { WebsitePhoto } from "../lib/website-photography";

export function RentalInquiryState() {
  const { eventDate, address } = useRentals();
  return <div className="rental-personal-inquiry grid items-center gap-ds-xl bg-secondary p-ds-lg md:grid-cols-2 md:p-ds-xl lg:gap-ds-2xl">
    <div className="flex flex-col items-start lg:p-ds-lg">
      <h3 className="type-heading">Let’s find<br /><em>your setting.</em></h3>
      <p className="type-body mt-ds-lg max-w-md text-muted-foreground">The online collection isn’t published yet. Ask Gardenia for current pieces, pricing and availability.</p>
      {(isEventDate(eventDate) || address.trim()) && <dl className="mt-ds-lg flex w-full flex-col gap-ds-sm border-t border-border pt-ds-md">
        {isEventDate(eventDate) && <div className="flex flex-wrap gap-x-ds-md gap-y-ds-xs"><dt className="type-caption text-muted-foreground">Your date</dt><dd className="type-body">{displayDate(eventDate)}</dd></div>}
        {address.trim() && <div className="flex flex-wrap gap-x-ds-md gap-y-ds-xs"><dt className="type-caption text-muted-foreground">Venue</dt><dd className="type-body break-words">{address.trim()}</dd></div>}
      </dl>}
      <Link to="/request-quote?service=rentals&from=rental-search" className="ds-button ds-button-primary mt-ds-xl gap-ds-md">Request a rental quote <ArrowUpRight size={17} aria-hidden="true" /></Link>
      <p className="type-caption mt-ds-md text-muted-foreground">No payment needed to send a request.</p>
    </div>
    <figure className="min-w-0">
      <div className="relative aspect-[4/3] overflow-hidden bg-muted"><WebsitePhoto slot="rentals.celebration" loading="lazy" width={900} height={675} className="h-full w-full object-cover" /></div>
      <figcaption className="type-caption mt-ds-sm text-muted-foreground">Event inspiration. Flowers and styling quoted separately.</figcaption>
    </figure>
  </div>;
}
