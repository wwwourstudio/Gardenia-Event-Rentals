import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { WebsitePhoto } from "../lib/website-photography";

export function AboutApproach() {
  return (
    <section id="studio-approach" tabIndex={-1} aria-labelledby="approach-title" className="about-section editorial-shell">
      <div className="mb-ds-xl grid items-end gap-ds-lg md:grid-cols-12 lg:mb-ds-2xl lg:gap-ds-2xl">
        <div className="md:col-span-7">
          <p className="type-caption mb-ds-lg text-muted-foreground">02 / THE DETAILS</p>
          <h2 id="approach-title" className="type-heading max-w-2xl">Every element.<br /><em>One feeling.</em></h2>
        </div>
        <p className="type-body max-w-lg text-pretty text-muted-foreground md:col-span-5 lg:col-span-4 lg:col-start-9">Flowers, linens, candlelight. Considered individually, composed together.</p>
      </div>

      <div className="about-approach-layout grid items-center gap-ds-xl lg:grid-cols-12 lg:gap-ds-2xl">
        <figure className="min-w-0 lg:col-span-7">
          <div className="aspect-[4/3] overflow-hidden bg-secondary md:aspect-[3/2] lg:aspect-[6/5]">
            <WebsitePhoto slot="about.table" width={1000} height={834} sizes="(min-width: 1600px) 820px, (min-width: 1024px) 54vw, 90vw" loading="lazy" decoding="async" className="h-full w-full object-cover object-[50%_55%]" />
          </div>
          <figcaption className="type-caption mt-ds-md text-muted-foreground">Texture, light and a place to gather.</figcaption>
        </figure>

        <div className="min-w-0 lg:col-span-4 lg:col-start-9">
          <ol className="about-detail-list grid list-none gap-x-ds-lg lg:block">
            <li className="border-t border-border py-ds-lg">
              <p className="type-caption mb-ds-sm text-muted-foreground">I / FLORAL DESIGN</p>
              <h3 className="type-heading public-card-title">A little wild. Entirely you.</h3>
              <p className="type-body mt-ds-sm max-w-lg text-pretty text-muted-foreground">Expressive color and garden-like movement, from bouquets to centerpieces.</p>
            </li>
            <li className="border-t border-border py-ds-lg">
              <p className="type-caption mb-ds-sm text-muted-foreground">II / RENTALS</p>
              <h3 className="type-heading public-card-title">Pieces with presence.</h3>
              <p className="type-body mt-ds-sm max-w-lg text-pretty text-muted-foreground">Arches, linens and candleholders that give your setting shape and warmth.</p>
              <Link to="/rentals" className="type-label mt-ds-sm inline-flex min-h-11 items-center gap-ds-md underline underline-offset-4 hover:text-muted-foreground">Browse rentals <ArrowUpRight size={17} strokeWidth={1.3} aria-hidden="true" className="shrink-0" /></Link>
            </li>
            <li className="border-y border-border py-ds-lg">
              <p className="type-caption mb-ds-sm text-muted-foreground">III / EVENT STYLING</p>
              <h3 className="type-heading public-card-title">The whole picture.</h3>
              <p className="type-body mt-ds-sm max-w-lg text-pretty text-muted-foreground">Softness, structure and thoughtful details, brought into balance.</p>
            </li>
          </ol>
        </div>
      </div>
    </section>
  );
}
