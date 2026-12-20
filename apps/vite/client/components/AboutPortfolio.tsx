import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { WebsitePhoto } from "../lib/website-photography";

export function AboutPortfolio() {
  return (
    <section id="about-work" tabIndex={-1} aria-labelledby="about-work-title" className="about-section border-t border-border">
      <div className="editorial-shell">
        <div className="mb-ds-xl grid items-end gap-ds-lg md:grid-cols-12 lg:mb-ds-2xl lg:gap-ds-2xl">
          <div className="md:col-span-7">
            <p className="type-caption mb-ds-lg text-muted-foreground">03 / IN CELEBRATION</p>
            <h2 id="about-work-title" className="type-heading max-w-2xl">Days to<br /><em>hold close.</em></h2>
          </div>
          <div className="md:col-span-5 lg:col-span-4 lg:col-start-9">
            <p className="type-body max-w-lg text-pretty text-muted-foreground">From a bouquet held close to a room transformed. A few details from the Gardenia galleries.</p>
            <Link to="/gallery" className="type-label mt-ds-lg inline-flex min-h-12 items-center gap-ds-lg border-b border-foreground hover:text-muted-foreground">View the galleries <ArrowUpRight size={18} strokeWidth={1.3} aria-hidden="true" className="shrink-0" /></Link>
          </div>
        </div>

        <div className="about-portfolio-grid grid items-start gap-ds-xl md:grid-cols-12 lg:gap-ds-2xl">
          <Link to="/gallery/flowers-close-to-the-moment" aria-label="Explore bouquets and wedding flowers in the Gardenia galleries" className="group block min-w-0 md:col-span-5 md:mt-ds-2xl lg:col-span-4">
            <figure>
              <div className="aspect-[4/5] overflow-hidden bg-secondary">
                <WebsitePhoto slot="about.flowers" width={800} height={1200} sizes="(min-width: 1536px) 432px, (min-width: 1024px) 30vw, (min-width: 768px) 39vw, calc(100vw - 32px)" loading="lazy" decoding="async" className="h-full w-full object-cover object-center" />
              </div>
              <figcaption className="mt-ds-md border-b border-border pb-ds-lg">
                <span className="type-label flex items-center justify-between gap-ds-md underline-offset-4 group-hover:underline group-focus-visible:underline">Flowers, held close <ArrowUpRight size={18} strokeWidth={1.3} aria-hidden="true" className="shrink-0" /></span>
              </figcaption>
            </figure>
          </Link>

          <div className="min-w-0 md:col-span-7 lg:col-span-8">
            <Link to="/gallery/white-flowers-wedding-moments" aria-label="Explore white floral wedding design in the Gardenia galleries" className="group block">
              <figure>
                <div className="aspect-[4/3] overflow-hidden bg-secondary sm:aspect-[3/2]">
                  <WebsitePhoto slot="about.staircase" width={1200} height={800} sizes="(min-width: 1536px) 928px, (min-width: 1024px) 62vw, (min-width: 768px) 55vw, calc(100vw - 32px)" loading="lazy" decoding="async" className="h-full w-full object-cover object-[50%_45%]" />
                </div>
                <figcaption className="mt-ds-md border-b border-border pb-ds-lg">
                  <span className="type-label flex items-center justify-between gap-ds-md underline-offset-4 group-hover:underline group-focus-visible:underline">The room, transformed <ArrowUpRight size={18} strokeWidth={1.3} aria-hidden="true" className="shrink-0" /></span>
                </figcaption>
              </figure>
            </Link>
          </div>
        </div>
        <p className="type-body mt-ds-xl max-w-prose text-pretty text-muted-foreground">Save a favorite for your inquiry. Gallery scenes are inspiration; rental availability is confirmed separately.</p>
      </div>
    </section>
  );
}
