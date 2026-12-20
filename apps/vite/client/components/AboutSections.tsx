import { Link } from "react-router-dom";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import { WebsitePhoto } from "../lib/website-photography";

export function AboutIntro() {
  return (
    <>
      <section aria-labelledby="about-title" className="public-hero editorial-shell about-hero">
        <div className="about-hero-layout grid items-start gap-x-ds-xl gap-y-ds-xl md:grid-cols-12 lg:grid-rows-[auto_1fr] lg:gap-x-ds-2xl lg:gap-y-ds-2xl">
          <div className="about-hero-copy min-w-0 md:col-span-7 md:row-start-1 lg:pt-ds-lg">
            <p className="type-caption mb-ds-lg text-muted-foreground">THE HEART OF GARDENIA / DALLAS</p>
            <h1 id="about-title" className="public-hero-title type-display">Nature’s art.<br /><em>Your story.</em></h1>
            <p className="type-body mt-ds-lg max-w-lg text-pretty text-muted-foreground">Floral design, event styling and considered rentals. For celebrations that feel as personal as they are beautiful.</p>
            <div className="public-hero-actions mt-ds-md md:mt-ds-xl">
              <Link to="/contact#inquiry" className="ds-button ds-button-primary luxury-action w-full whitespace-normal sm:w-auto">Start your inquiry <ArrowUpRight size={18} strokeWidth={1.3} aria-hidden="true" className="shrink-0" /></Link>
              <a href="#studio-story" className="type-label inline-flex min-h-12 items-center gap-ds-lg border-b border-foreground hover:text-muted-foreground">Our point of view <ArrowDown size={16} strokeWidth={1.3} aria-hidden="true" className="shrink-0" /></a>
            </div>
          </div>

          <figure className="about-hero-portrait w-full min-w-0 sm:max-w-lg sm:justify-self-center md:col-span-5 md:col-start-8 md:row-start-1 md:self-center lg:row-span-2 lg:max-w-xl lg:self-center lg:justify-self-end">
            <div className="aspect-[5/6] overflow-hidden bg-secondary">
              <WebsitePhoto slot="about.portrait" width={900} height={1080} sizes="(min-width: 1536px) 560px, (min-width: 1024px) 38vw, (min-width: 768px) 39vw, (min-width: 640px) 512px, calc(100vw - 32px)" loading="eager" fetchPriority="high" decoding="async" className="h-full w-full object-cover object-center" />
            </div>
            <figcaption className="type-caption mt-ds-md text-muted-foreground">A celebration, in full bloom.</figcaption>
          </figure>

          <div data-no-depth className="about-bouquet-note grid grid-cols-[28%_minmax(0,1fr)] items-center gap-ds-md border-t border-border pt-ds-xl sm:gap-ds-xl md:col-span-12 md:row-start-2 lg:col-span-6">
            <figure className="w-full min-w-0">
              <div className="aspect-[4/5] overflow-hidden bg-secondary">
                <WebsitePhoto slot="about.bouquet" width={480} height={600} sizes="(min-width: 1280px) 176px, (min-width: 1024px) 160px, (min-width: 640px) 128px, 96px" loading="lazy" decoding="async" className="h-full w-full object-cover object-center" />
              </div>
            </figure>
            <div className="min-w-0">
              <p className="type-caption mb-ds-sm text-muted-foreground">OUR SIGNATURE</p>
              <p className="type-body max-w-xs text-pretty text-muted-foreground">Natural movement. Expressive color. Room for your story.</p>
            </div>
          </div>
        </div>
      </section>

      <nav aria-label="Explore the About page" className="about-jump-nav border-y border-border">
        <div className="editorial-shell grid grid-cols-2 gap-x-ds-lg md:grid-cols-4 lg:gap-x-ds-2xl">
          <a href="#studio-story" className="type-label flex min-h-14 items-center justify-between gap-ds-sm py-ds-md underline-offset-4 hover:underline">Our philosophy <ArrowDown size={16} strokeWidth={1.2} aria-hidden="true" className="shrink-0" /></a>
          <a href="#studio-approach" className="type-label flex min-h-14 items-center justify-between gap-ds-sm py-ds-md underline-offset-4 hover:underline">The details <ArrowDown size={16} strokeWidth={1.2} aria-hidden="true" className="shrink-0" /></a>
          <a href="#about-work" className="type-label flex min-h-14 items-center justify-between gap-ds-sm py-ds-md underline-offset-4 hover:underline">Celebrations <ArrowDown size={16} strokeWidth={1.2} aria-hidden="true" className="shrink-0" /></a>
          <a href="#working-together" className="type-label flex min-h-14 items-center justify-between gap-ds-sm py-ds-md underline-offset-4 hover:underline">Plan with us <ArrowDown size={16} strokeWidth={1.2} aria-hidden="true" className="shrink-0" /></a>
        </div>
      </nav>
    </>
  );
}
