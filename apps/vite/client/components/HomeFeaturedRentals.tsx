import { Link } from "react-router-dom";
import { ArrowUpRight, CalendarDays, Check, CircleAlert, ImageIcon } from "lucide-react";
import { useRentals } from "../lib/rental-store";
import { isEventDate } from "../lib/public-validation";
import { rentalCategoryShortLabel } from "../lib/rental-categories";
import { hasRentalPrice, needsRentalInquiry, rentalPriceLabel } from "../lib/rental-pricing";

/** Three published pieces, studio favorites first. Prices come from the same
 * helpers as Rentals; availability is only shown for a valid selected date. */
export function HomeFeaturedRentals() {
  const { products, available, eventDate, rate } = useRentals();
  const validDate = isEventDate(eventDate);
  const picks = products
    .filter(product => product.active && product.image)
    .sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)))
    .slice(0, 3);
  if (!picks.length) return null;

  return <section id="home-featured-rentals" data-no-depth aria-labelledby="home-featured-heading" className="editorial-shell scroll-mt-ds-xl pb-ds-2xl lg:pb-ds-3xl">
    <div className="flex flex-col items-start justify-between gap-ds-md border-t border-border pt-ds-md sm:flex-row sm:items-end">
      <div className="min-w-0">
        <p className="type-caption text-muted-foreground">STUDIO FAVORITES</p>
        <h2 id="home-featured-heading" className="type-heading mt-ds-sm">Featured <em>rentals.</em></h2>
      </div>
      <Link to="/rentals#rental-collection" className="type-label inline-flex min-h-11 shrink-0 items-center gap-ds-sm border-b border-foreground hover:text-muted-foreground">View all rentals <ArrowUpRight size={17} strokeWidth={1.3} aria-hidden="true" /></Link>
    </div>
    <ul className="home-featured-grid mt-ds-xl grid gap-x-ds-lg gap-y-ds-xl sm:grid-cols-2 lg:grid-cols-3 lg:gap-x-ds-xl">
      {picks.map((product, index) => {
        const inquiryOnly = needsRentalInquiry(product);
        const stock = validDate ? available(product.id) : 0;
        const state = inquiryOnly ? "review" : !validDate ? "undated" : stock === 0 ? "unavailable" : stock <= 3 ? "limited" : "available";
        const availability = inquiryOnly ? "Studio quote required" : !validDate ? "Choose a date" : stock === 0 ? "Snapshot: unavailable" : stock <= 3 ? `Snapshot: ${stock} left · limited` : `Snapshot: ${stock} remaining`;
        return <li key={product.id} data-index={index} data-home-product={product.id} className="home-featured-item min-w-0 border-b border-border pb-ds-md">
          <Link to={`/rentals/${product.id}`} state={{ rentalReturnTo: "/rentals#rental-collection" }} className="photo-link group block flex-1">
            <div className="home-featured-image relative aspect-[5/4] overflow-hidden bg-secondary">
              <span aria-hidden="true" className="pointer-events-none absolute inset-0 flex items-center justify-center"><ImageIcon size={26} strokeWidth={1} className="text-muted-foreground" /></span>
              <img src={product.image} alt={product.name} width={640} height={512} sizes="(min-width: 1600px) 460px, (min-width: 768px) 29vw, 90vw" loading="lazy" decoding="async" className="relative h-full w-full object-cover" onError={event => { event.currentTarget.hidden = true; }} />
            </div>
            <p className="type-caption mt-ds-md text-muted-foreground">{rentalCategoryShortLabel(product.category)}</p>
            <div className="mt-ds-xs flex items-start justify-between gap-ds-md"><h3 className="home-item-title type-heading group-hover:underline group-hover:underline-offset-4">{product.name}</h3><ArrowUpRight size={20} strokeWidth={1.2} aria-hidden="true" className="mt-ds-sm shrink-0" /></div>
          </Link>
          <div className="mt-ds-sm flex flex-wrap items-baseline gap-x-ds-sm">
            <p className="type-body font-semibold tabular-nums">{rentalPriceLabel(product, rate(product))}</p>
            {hasRentalPrice(product) && <span className="type-body text-muted-foreground">{`/ ${product.unitLabel || "piece"} / day`}</span>}
          </div>
          <p data-availability={state} className="type-caption mt-ds-xs flex min-h-11 items-center gap-ds-sm text-muted-foreground data-[availability=limited]:text-warning-foreground data-[availability=unavailable]:text-destructive data-[availability=available]:text-success-foreground">
            {state === "available" ? <Check size={15} className="shrink-0" aria-hidden="true" /> : state === "undated" ? <CalendarDays size={15} className="shrink-0" aria-hidden="true" /> : <CircleAlert size={15} className="shrink-0" aria-hidden="true" />}
            {state === "undated" ? <a href="#home-event-date" className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-foreground">{availability}</a> : <span>{availability}</span>}
          </p>
        </li>;
      })}
    </ul>
    <p className="type-body mt-ds-lg max-w-3xl text-muted-foreground">Availability is a snapshot. The studio confirms prices and stock; a quote is not a reservation.</p>
  </section>;
}
