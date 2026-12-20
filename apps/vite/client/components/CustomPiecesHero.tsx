import { Link } from "react-router-dom";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import { gardeniaBrand } from "../lib/gardenia-brand";
import { editorial } from "../lib/gardenia-editorial";
import { WebsitePhoto } from "../lib/website-photography";

export function CustomPiecesHero() {
  return (
    <section aria-labelledby="custom-heading" className="public-hero editorial-shell">
      <div className="grid items-center gap-ds-2xl lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-6 lg:pr-ds-xl">
          <span className="type-caption mb-ds-lg block text-muted-foreground">CUSTOM CREATIONS / ENTIRELY YOURS</span>
          <h1 id="custom-heading" className="public-hero-title type-display">Your idea.<br /><em>Made real.</em></h1>
          <p className="type-body mt-ds-lg max-w-lg text-pretty text-muted-foreground">Custom backdrops and floral installations, shaped around your space and celebration.</p>
          <a href="#custom-request" className="ds-button ds-button-primary luxury-action mt-ds-xl w-full whitespace-normal sm:w-auto">Share your idea <ArrowDown size={18} strokeWidth={1.2} aria-hidden="true" className="shrink-0" /></a>
          <Link to="/rentals#rental-collection" className="type-label mt-ds-md flex min-h-11 w-fit items-center gap-ds-sm border-b border-border hover:border-foreground">Prefer an existing piece? Explore rentals <ArrowUpRight size={15} aria-hidden="true" /></Link>
        </div>
        <div className="grid min-w-0 grid-cols-5 items-end gap-ds-md lg:col-span-6 lg:gap-ds-lg">
          <figure className="col-span-3 min-w-0">
            <div className="aspect-[4/5] overflow-hidden bg-secondary">
              <WebsitePhoto slot="custom.ceremony" width={720} height={900} sizes="(min-width: 1800px) 490px, (min-width: 1024px) 30vw, 60vw" fetchPriority="high" decoding="async" className="h-full w-full object-cover object-center" />
            </div>
            <figcaption className="type-caption mt-ds-md text-pretty text-muted-foreground">THE BIG MOMENT.</figcaption>
          </figure>
          <figure className="col-span-2 min-w-0 pb-ds-2xl">
            <div className="aspect-[4/5] overflow-hidden bg-secondary">
              <WebsitePhoto slot="custom.flowers" width={480} height={600} sizes="(min-width: 1800px) 320px, (min-width: 1024px) 20vw, 40vw" decoding="async" className="h-full w-full object-cover object-center" />
            </div>
            <figcaption className="type-caption mt-ds-md text-pretty text-muted-foreground">THE DETAILS.</figcaption>
          </figure>
        </div>
      </div>
    </section>
  );
}

export function CustomPiecesProcess() {
  return (
    <section aria-labelledby="custom-process-heading" className="public-inverse bg-primary py-ds-2xl text-primary-foreground lg:py-ds-3xl">
      <div className="editorial-shell grid gap-ds-2xl lg:grid-cols-12">
        <div className="lg:col-span-5">
          <span className="type-caption mb-ds-lg block text-primary-foreground/70">THE CUSTOM PROCESS</span>
          <h2 id="custom-process-heading" className="type-heading">From spark<br /><em>to setting.</em></h2>
          <figure className="mt-ds-lg"><div className="aspect-[3/2] overflow-hidden bg-secondary"><WebsitePhoto slot="services.detail" loading="lazy" className="h-full w-full object-cover" /></div><figcaption className="type-caption mt-ds-sm text-primary-foreground/75">A palette, a texture, a starting point.</figcaption></figure>
        </div>
        <ol className="space-y-ds-xl lg:col-span-6 lg:col-start-7">
          <li className="border-t border-primary-foreground/30 pt-ds-lg">
            <h3 className="type-label">01 / Share the feeling</h3>
            <p className="type-body mt-ds-sm text-pretty text-primary-foreground/80">Bring a photo, palette or sketch. A finished plan isn’t needed.</p>
          </li>
          <li className="border-t border-primary-foreground/30 pt-ds-lg">
            <h3 className="type-label">02 / Shape the possibilities</h3>
            <p className="type-body mt-ds-sm text-pretty text-primary-foreground/80">Review scale, materials, budget and venue needs.</p>
          </li>
          <li className="border-t border-primary-foreground/30 pt-ds-lg">
            <h3 className="type-label">03 / Make a plan, together</h3>
            <p className="type-body mt-ds-sm text-pretty text-primary-foreground/80">Agree on the design, price and terms before booking.</p>
          </li>
        </ol>
      </div>
    </section>
  );
}
