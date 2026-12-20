import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { gardeniaBrand } from "../lib/gardenia-brand";
import { WebsitePhoto } from "../lib/website-photography";

function returnToCollection() {
  requestAnimationFrame(() => document.getElementById("rental-collection")?.scrollIntoView({ block: "start" }));
}

export function RentalCollectionStories() {
  return <section id="rental-stories" aria-labelledby="rental-stories-title" className="scroll-mt-ds-xl border-t border-border bg-secondary/50">
    <div className="editorial-shell py-ds-2xl lg:py-ds-3xl">
      <div className="grid items-center gap-ds-2xl lg:grid-cols-12">
        <div className="lg:col-span-4">
          <p className="type-caption mb-ds-xl text-muted-foreground">02 / A LITTLE INSPIRATION</p>
          <h2 id="rental-stories-title" className="type-heading">Find<br /><em>your mood.</em></h2>
          <p className="type-body mt-ds-xl max-w-xs text-pretty text-muted-foreground">Quiet romance or sculptural drama. Let the atmosphere lead your choices.</p>
          <Link to="/gallery" className="type-label mt-ds-xl inline-flex min-h-12 items-center gap-ds-xl border-b border-foreground hover:text-muted-foreground">Find your inspiration <ArrowUpRight size={17} strokeWidth={1.2} aria-hidden="true" /></Link>
        </div>
        <figure className="min-w-0 lg:col-span-7 lg:col-start-6">
          <Link to="/gallery" aria-label="View original Gardenia celebrations in the gallery" className="gardenia-photo block aspect-[3/2]">
            <WebsitePhoto slot="rentals.story" width={1200} height={800} sizes="(min-width: 1800px) 980px, (min-width: 1024px) 58vw, 100vw" loading="lazy" decoding="async" className="h-full w-full object-cover object-center" />
          </Link>
          <figcaption className="type-caption mt-ds-md flex flex-wrap justify-between gap-ds-sm text-muted-foreground"><span>THE SETTING IS ONLY THE BEGINNING.</span><span>Original Gardenia event photography</span></figcaption>
        </figure>
        <figure className="min-w-0 lg:col-span-5 lg:pr-ds-2xl">
          <div className="aspect-[4/5] overflow-hidden bg-secondary">
            <WebsitePhoto slot="rentals.portrait" width={800} height={1000} sizes="(min-width: 1800px) 660px, (min-width: 1024px) 42vw, 100vw" loading="lazy" decoding="async" className="h-full w-full object-cover object-[50%_45%]" />
          </div>
          <figcaption className="type-caption mt-ds-md text-muted-foreground">Inspiration only. Florals and styling are quoted separately.</figcaption>
        </figure>
        <div className="lg:col-span-6 lg:col-start-7">
          <h3 className="type-heading">Build the setting.</h3>
          <p className="type-body mt-ds-lg max-w-md text-pretty text-muted-foreground">Begin with the room’s focal point. Layer in glass, linen, and candlelight until the setting feels like your own.</p>
          <nav aria-label="Rental inspiration collections" className="mt-ds-xl border-t border-border">
            <Link to="/rentals?category=Arches%20%26%20backdrops#rental-collection" onClick={returnToCollection} className="flex min-h-20 items-center justify-between gap-ds-lg border-b border-border py-ds-lg hover:bg-secondary">
              <span className="type-body"><span className="type-caption mr-ds-lg text-muted-foreground">I.</span>Frame the moment</span><span className="type-caption ml-auto hidden text-muted-foreground sm:block">ARCHES & BACKDROPS</span><ArrowUpRight size={19} strokeWidth={1.2} className="shrink-0" />
            </Link>
            <Link to="/rentals?category=Tabletop%20%26%20glassware#rental-collection" onClick={returnToCollection} className="flex min-h-20 items-center justify-between gap-ds-lg border-b border-border py-ds-lg hover:bg-secondary">
              <span className="type-body"><span className="type-caption mr-ds-lg text-muted-foreground">II.</span>Gather around</span><span className="type-caption ml-auto hidden text-muted-foreground sm:block">GLASSWARE & TABLETOP</span><ArrowUpRight size={19} strokeWidth={1.2} className="shrink-0" />
            </Link>
            <Link to="/rentals?category=Candlelight#rental-collection" onClick={returnToCollection} className="flex min-h-20 items-center justify-between gap-ds-lg border-b border-border py-ds-lg hover:bg-secondary">
              <span className="type-body"><span className="type-caption mr-ds-lg text-muted-foreground">III.</span>Let the evening glow</span><span className="type-caption ml-auto hidden text-muted-foreground sm:block">CANDLELIGHT</span><ArrowUpRight size={19} strokeWidth={1.2} className="shrink-0" />
            </Link>
          </nav>
          <div className="mt-ds-xl flex flex-wrap items-center gap-ds-md"><p className="type-caption text-muted-foreground">Imagining something entirely your own?</p><Link to="/custom-pieces" className="type-label inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4">Explore custom pieces <ArrowUpRight size={14} /></Link></div>
        </div>
      </div>
    </div>
  </section>;
}
