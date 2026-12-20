import { Link, useLocation, useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, ChevronRight, Plus, ShoppingBag } from "lucide-react";
import { ProductBooking } from "../components/ProductBooking";
import { RentalGallery } from "../components/RentalGallery";
import { RentalProductNotes, RelatedRentals } from "../components/RentalProductNotes";
import { RentalAssistant } from "../components/RentalAssistant";
import { PublicPageState } from "../components/PublicPageState";
import { displayDate, money, useRentals } from "../lib/rental-store";
import { isEventDate } from "../lib/public-validation";
import { hasRentalPrice, rentalPriceLabel } from "../lib/rental-pricing";

export default function RentalProduct() {
  const { productId } = useParams();
  const location = useLocation();
  const candidate = (location.state as { rentalReturnTo?: unknown } | null)?.rentalReturnTo;
  const returnTo = typeof candidate === "string" && /^\/(?:rentals|inspiration)(?:\?|#|$)/.test(candidate) ? candidate : "/rentals#rental-collection";
  const { products, rate, cart, eventDate } = useRentals();
  const product = products.find(item => item.id === productId && item.active);
  const dated = isEventDate(eventDate);
  if (!product) return <main className="min-h-screen bg-background text-foreground"><PublicPageState eyebrow="THE GARDENIA COLLECTION" title="This piece isn’t currently listed." description="It may no longer be available to browse. Your other quote selections are unchanged; explore the collection or ask Gardenia about this piece."><Link to={returnTo} className="ds-button ds-button-primary">Return to the collection</Link><Link to="/contact" className="type-label inline-flex min-h-12 items-center underline underline-offset-4">Ask the studio</Link></PublicPageState></main>;
  return <main className="rental-product-page min-h-screen bg-background text-foreground">
    <section className="editorial-shell pb-ds-2xl pt-ds-lg lg:pt-ds-xl" aria-labelledby="rental-product-heading">
      <nav aria-label="Rental browsing" className="mb-ds-xl flex flex-wrap items-center justify-between gap-ds-md border-b border-border pb-ds-md">
        <Link to={returnTo} className="type-label inline-flex min-h-11 items-center gap-ds-sm text-muted-foreground hover:text-foreground"><ArrowLeft size={16} aria-hidden="true" />Back to your collection</Link>
        <Link to="/quote" state={{ rentalReturnTo: returnTo }} className="type-label inline-flex min-h-11 items-center gap-ds-sm hover:underline hover:underline-offset-4"><ShoppingBag size={16} aria-hidden="true" /><span>{`Your quote (${cart.reduce((total, line) => total + line.quantity, 0)})`}</span><ArrowRight size={16} aria-hidden="true" /></Link>
      </nav>
      <div className="grid items-start gap-ds-lg lg:grid-cols-[1.15fr_0.85fr] lg:grid-rows-[auto_1fr] lg:gap-x-ds-2xl">
        <header className="min-w-0 lg:col-start-2 lg:row-start-1">
          <p className="type-caption flex flex-wrap items-center gap-ds-sm text-muted-foreground"><Link to="/rentals#rental-collection" className="inline-flex min-h-11 items-center hover:underline">THE COLLECTION</Link><ChevronRight size={13} aria-hidden="true" /><span>{product.category}</span></p>
          <h1 id="rental-product-heading" className="type-heading mt-ds-sm break-words">{product.name}</h1>
          <div className="mt-ds-lg flex flex-wrap items-baseline gap-ds-sm"><p className="type-heading tabular-nums">{rentalPriceLabel(product, rate(product))}</p>{hasRentalPrice(product) && <span className="type-body text-muted-foreground">{`/ ${product.unitLabel || "piece"} · event day`}</span>}</div>
          <p className="type-body mt-ds-sm text-muted-foreground">{!hasRentalPrice(product) ? "A studio quote is needed · No price has been assumed" : dated ? `Rate for ${displayDate(eventDate)} · Before tax and fulfillment` : "Base rental rate · Select your event date to preview pricing"}</p>
          <a href="#product-booking" className="type-label mt-ds-sm inline-flex min-h-12 items-center gap-ds-sm underline underline-offset-4 lg:hidden">Select date & quantity <ArrowRight size={16} aria-hidden="true" /></a>
        </header>
        <div className="min-w-0 lg:col-start-1 lg:row-span-2 lg:row-start-1"><RentalGallery key={product.id} product={product} /></div>
        <div className="min-w-0 lg:col-start-2 lg:row-start-2">
          <p className="type-body max-w-prose text-muted-foreground">{product.description || "Ask the studio for the material, finish and styling details of this piece."}</p>
          <dl className="mt-ds-lg grid grid-cols-2 gap-ds-lg border-y border-border py-ds-lg">
            <div className="min-w-0"><dt className="type-caption text-muted-foreground">DETAILS & DIMENSIONS</dt><dd className="type-body mt-ds-sm break-words">{product.dimensions || "Confirm with the studio"}</dd></div>
            <div className="min-w-0"><dt className="type-caption text-muted-foreground">STUDIO REFERENCE</dt><dd className="type-body mt-ds-sm break-all">{product.id}</dd><dd className="type-caption mt-ds-xs text-muted-foreground">{`Rental unit: ${product.unitLabel || "piece"}`}</dd></div>
          </dl>
          <ProductBooking key={product.id} product={product} />
          <p className="type-body mt-ds-lg text-muted-foreground">A question about fit, finish or styling? <Link to="/contact?service=rentals#inquiry" className="underline underline-offset-4">Ask Gardenia before you choose.</Link></p>
        </div>
      </div>
    </section>
    <RentalProductNotes product={product} />
    <RelatedRentals key={product.id} product={product} />
    <section aria-label="More rental planning guidance" className="border-y border-border">
      <details className="group"><summary className="editorial-shell flex cursor-pointer list-none items-center justify-between gap-ds-lg py-ds-xl"><div><p className="type-caption text-muted-foreground">A LITTLE MORE GUIDANCE</p><h2 className="type-heading mt-ds-sm">Plan the whole <em>setting.</em></h2></div><Plus size={24} className="shrink-0 group-open:rotate-45" aria-hidden="true" /></summary><RentalAssistant /></details>
    </section>
    <div className="editorial-shell flex flex-wrap items-center justify-between gap-ds-md py-ds-xl"><Link to={returnTo} className="type-label inline-flex min-h-12 items-center gap-ds-sm underline underline-offset-4"><ArrowLeft size={16} aria-hidden="true" />Keep exploring your collection</Link><Link to="/quote" state={{ rentalReturnTo: returnTo }} className="ds-button ds-button-primary gap-ds-lg">Review rental quote<ArrowRight size={16} aria-hidden="true" /></Link></div>
  </main>;
}
