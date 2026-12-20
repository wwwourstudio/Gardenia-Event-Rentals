import { Link } from "react-router-dom";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import { gardeniaBrand } from "../lib/gardenia-brand";
import { editorial } from "../lib/gardenia-editorial";
import { useWebsitePhotography } from "../lib/website-photography";

export function HeroSection() {
  const { assigned } = useWebsitePhotography();
  const occasion = assigned["home.occasion"];
  const atmosphere = assigned["home.atmosphere"];
  const detail = assigned["home.detail"];

  return <section aria-labelledby="gardenia-welcome" className="home-stage editorial-shell editorial-shell-wide">
    <div className="home-stage-layout grid items-center gap-ds-2xl lg:grid-cols-12">
      <div className="home-stage-copy min-w-0 lg:col-span-5">
        <p className="type-caption mb-ds-xl flex items-center gap-ds-md text-muted-foreground"><span className="h-px w-12 shrink-0 bg-input" aria-hidden="true" />GARDENIA · DALLAS, TEXAS</p>
        <h1 id="gardenia-welcome" className="home-hero-title public-hero-title type-display">For the love<br /><em>of gathering.</em></h1>
        <p className="type-body mt-ds-xl max-w-md text-muted-foreground">Thoughtful flowers, beautiful rentals, and the details that make a celebration yours.</p>
        <div className="home-hero-actions public-hero-actions mt-ds-xl flex flex-wrap items-center gap-x-ds-xl gap-y-ds-md">
          <Link to="/rentals#rental-collection" className="ds-button ds-button-primary luxury-action">Browse rentals <ArrowUpRight size={18} strokeWidth={1.3} aria-hidden="true" /></Link>
          <Link to="/gallery" className="type-label inline-flex min-h-12 items-center gap-ds-lg border-b border-foreground hover:text-muted-foreground">View gallery <ArrowUpRight size={17} strokeWidth={1.3} aria-hidden="true" /></Link>
        </div>
        <Link to="/contact#inquiry" className="home-hero-inquiry type-label mt-ds-lg inline-flex min-h-12 items-center gap-ds-sm text-muted-foreground underline underline-offset-4 hover:text-foreground">Start your inquiry <ArrowUpRight size={15} className="shrink-0" aria-hidden="true" /></Link>
      </div>
      <div className="home-stage-mosaic grid min-w-0 grid-cols-12 items-center gap-ds-lg lg:col-span-7">
        <figure className="col-span-7 min-w-0">
          <Link to="/gallery" aria-label="Explore Gardenia celebrations in the gallery" className="home-stage-main photo-link relative block overflow-hidden bg-secondary">
            <img key={occasion?.image} src={occasion?.image || gardeniaBrand.candelabra} alt={occasion ? occasion.alt || occasion.title : "Crystal candelabras and white florals at a Gardenia reception"} width={900} height={1125} sizes="(min-width: 1800px) 510px, (min-width: 1024px) 33vw, (min-width: 640px) 52vw, calc(100vw - 32px)" {...({ fetchpriority: "high" } as Record<string, string>)} decoding="async" className="absolute inset-0 h-full w-full object-cover object-[50%_45%]" onError={event => { event.currentTarget.hidden = true; }} />
          </Link>
          <figcaption className="type-caption mt-ds-md flex items-center justify-between gap-ds-sm text-muted-foreground"><span>The occasion</span><ArrowUpRight size={15} aria-hidden="true" /></figcaption>
        </figure>
        <div className="col-span-5 min-w-0 space-y-ds-xl">
          <figure>
            <Link to="/gallery" aria-label="Discover Gardenia tablescapes" className="home-stage-detail photo-link relative block overflow-hidden bg-primary">
              <img key={atmosphere?.image} src={atmosphere?.image || gardeniaBrand.tablescape} alt={atmosphere ? atmosphere.alt || atmosphere.title : "A richly layered Gardenia tablescape with floral centerpieces"} width={600} height={450} sizes="(min-width: 1800px) 360px, (min-width: 1024px) 23vw, (min-width: 640px) 38vw, calc((100vw - 48px) / 2)" decoding="async" className="absolute inset-0 h-full w-full object-cover object-center" onError={event => { event.currentTarget.hidden = true; }} />
            </Link>
            <figcaption className="type-caption mt-ds-sm text-muted-foreground">The atmosphere</figcaption>
          </figure>
          <figure>
            <Link to="/services" aria-label="Explore Gardenia floral design" className="home-stage-floral photo-link relative block aspect-[3/2] overflow-hidden bg-secondary">
              <img key={detail?.image} src={detail?.image || editorial.bouquet} alt={detail ? detail.alt || detail.title : "Jewel-toned bridal flowers with green foliage"} width={600} height={400} sizes="(min-width: 1800px) 360px, (min-width: 1024px) 23vw, (min-width: 640px) 38vw, calc((100vw - 48px) / 2)" decoding="async" className="absolute inset-0 h-full w-full object-cover object-center" onError={event => { event.currentTarget.hidden = true; }} />
            </Link>
            <figcaption className="type-caption mt-ds-sm text-muted-foreground">The details</figcaption>
          </figure>
        </div>
      </div>
    </div>
    <div className="home-stage-bottom mt-ds-2xl flex flex-wrap items-center justify-between gap-ds-md border-t border-border pt-ds-md">
      <a href="#home-rental-finder" className="type-caption inline-flex min-h-11 items-center gap-ds-md text-muted-foreground hover:text-foreground">Find your starting point <ArrowDown size={16} strokeWidth={1.3} aria-hidden="true" /></a>
      <nav aria-label="Explore the Home page" className="flex flex-wrap items-center gap-x-ds-xl gap-y-ds-sm">
        <a href="#home-collections" className="type-label inline-flex min-h-11 items-center text-muted-foreground hover:text-foreground hover:underline underline-offset-4">Rentals</a>
        <a href="#home-services" className="type-label inline-flex min-h-11 items-center text-muted-foreground hover:text-foreground hover:underline underline-offset-4">Services</a>
        <a href="#home-gallery" className="type-label inline-flex min-h-11 items-center text-muted-foreground hover:text-foreground hover:underline underline-offset-4">Gallery</a>
        <a href="#how-it-works" className="type-label inline-flex min-h-11 items-center text-muted-foreground hover:text-foreground hover:underline underline-offset-4">How it works</a>
      </nav>
    </div>
  </section>;
}
