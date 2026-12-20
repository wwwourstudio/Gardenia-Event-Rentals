import { ArrowDown, ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import { WebsitePhoto } from "../lib/website-photography";
import "./rentals-hero.css";

export function RentalsHero() {
  return <section aria-labelledby="rentals-title" className="rentals-stage bg-background">
    <div className="rentals-stage-layout editorial-shell grid items-center gap-ds-xl py-ds-2xl lg:grid-cols-12 lg:gap-ds-2xl">
      <div className="min-w-0 lg:col-span-5">
        <p className="type-caption mb-ds-lg text-muted-foreground">GARDENIA / RENTALS</p>
        <h1 id="rentals-title" className="public-hero-title type-display">Set the<br /><em>occasion.</em></h1>
        <p className="type-body mt-ds-lg max-w-sm text-muted-foreground">Backdrops, candlelight and thoughtful finishing touches. Build a rental quote for your celebration, one piece at a time.</p>
        <div className="public-hero-actions mt-ds-xl">
          <a href="#rental-collection" className="ds-button ds-button-primary gap-ds-lg">Browse the collection <ArrowDown size={17} strokeWidth={1.3} aria-hidden="true" /></a>
          <a href="#rental-process" className="type-label inline-flex min-h-12 items-center gap-ds-sm underline underline-offset-4">How it works <ArrowUpRight size={16} strokeWidth={1.3} aria-hidden="true" /></a>
        </div>
      </div>
      <figure className="min-w-0 lg:col-span-7">
        <div className="rentals-stage-main relative overflow-hidden bg-secondary">
          <span aria-hidden="true" className="type-caption pointer-events-none absolute inset-0 flex items-center justify-center text-muted-foreground">A GARDENIA CELEBRATION</span>
          <WebsitePhoto slot="rentals.hero" width={1200} height={800} fetchPriority="high" decoding="async" className="relative h-full w-full object-cover object-center" />
        </div>
        <figcaption className="mt-ds-sm flex flex-wrap items-center justify-between gap-x-ds-md gap-y-ds-xs">
          <span className="type-caption text-muted-foreground">Event inspiration. Explore individual pieces below.</span>
          <Link to="/gallery" className="type-caption inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4">View gallery <ArrowUpRight size={14} aria-hidden="true" /></Link>
        </figcaption>
      </figure>
    </div>
  </section>;
}
