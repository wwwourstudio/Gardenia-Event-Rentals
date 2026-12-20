import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { WebsitePhoto } from "../lib/website-photography";

export function ServiceCollections() {
  return <div className="services-section editorial-shell py-ds-2xl lg:py-ds-3xl">
    <section id="rental-service" tabIndex={-1} aria-labelledby="rental-service-title" className="services-anchor grid items-center gap-ds-2xl lg:grid-cols-12">
      <div className="lg:col-span-5">
        <p className="type-label mb-ds-lg text-muted-foreground">03 / CURATED RENTALS</p>
        <h2 id="rental-service-title" className="type-heading">Your vision.<br /><em>Our collection.</em></h2>
        <p className="type-body mt-ds-lg max-w-lg text-pretty text-muted-foreground">Bring your own vision to life with statement pieces and finishing touches from the collection.</p>
        <ul className="services-rental-list mt-ds-xl grid gap-x-ds-lg gap-y-ds-md border-y border-border py-ds-lg sm:grid-cols-2">
          <li className="type-body text-muted-foreground">Arches & backdrops</li>
          <li className="type-body text-muted-foreground">Pedestals</li>
          <li className="type-body text-muted-foreground">Glassware & linens</li>
          <li className="type-body text-muted-foreground">Candleholders</li>
        </ul>
        <Link to="/rentals" className="ds-button ds-button-primary luxury-action mt-ds-xl w-full sm:w-auto">Browse rentals <ArrowUpRight size={18} strokeWidth={1.2} aria-hidden="true" /></Link>
        <p className="type-body mt-ds-lg max-w-lg text-muted-foreground">Choose dates to start a quote; the studio confirms availability. A quote does not reserve items.</p>
      </div>
      <figure className="lg:col-span-6 lg:col-start-7">
        <Link to="/rentals" aria-label="Browse the Gardenia rental collection" className="block aspect-[4/3] overflow-hidden bg-secondary">
          <WebsitePhoto slot="services.table" width={1100} height={825} sizes="(min-width: 1536px) 720px, (min-width: 1024px) 45vw, 100vw" loading="lazy" decoding="async" className="h-full w-full object-cover" />
        </Link>
        <figcaption className="type-caption mt-ds-md text-muted-foreground">Styling inspiration. Browse the catalog for rental items.</figcaption>
      </figure>
    </section>

    <section id="bespoke-service" tabIndex={-1} aria-labelledby="bespoke-title" className="services-bespoke services-anchor mt-ds-2xl grid items-center gap-ds-2xl border-t border-border pt-ds-2xl lg:grid-cols-12 lg:mt-ds-3xl lg:pt-ds-3xl">
      <figure className="order-2 lg:order-1 lg:col-span-5">
        <div className="aspect-[4/3] overflow-hidden bg-secondary lg:aspect-square">
          <WebsitePhoto slot="services.stage" width={800} height={800} sizes="(min-width: 1536px) 576px, (min-width: 1024px) 40vw, 100vw" loading="lazy" decoding="async" className="h-full w-full object-cover" />
        </div>
      </figure>
      <div className="order-1 lg:order-2 lg:col-span-6 lg:col-start-7">
        <p className="type-label mb-ds-lg text-muted-foreground">04 / CUSTOM CREATIONS</p>
        <h2 id="bespoke-title" className="type-heading">Your idea.<br /><em>Made to fit.</em></h2>
        <p className="type-body mt-ds-lg max-w-lg text-pretty text-muted-foreground">An arch, backdrop or installation imagined for your space. Share your inspiration, dimensions and date; we’ll review what’s possible.</p>
        <Link to="/custom-pieces" className="type-label mt-ds-xl inline-flex min-h-12 items-center gap-ds-xl border-b border-foreground hover:text-muted-foreground">Explore custom pieces <ArrowUpRight size={18} strokeWidth={1.2} aria-hidden="true" /></Link>
        <p className="type-body mt-ds-md max-w-lg text-muted-foreground">Feasibility and pricing are confirmed after studio review.</p>
      </div>
    </section>
  </div>;
}
