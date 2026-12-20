import { Link } from "react-router-dom";
import { ArrowUp, ArrowUpRight } from "lucide-react";
import { WebsitePhoto } from "../lib/website-photography";

export function HomeInvitation() {
  return (
    <section data-no-depth aria-labelledby="home-invitation-heading" className="home-dark bg-primary py-ds-2xl text-primary-foreground lg:py-ds-3xl">
      <div className="editorial-shell grid items-center gap-ds-xl md:grid-cols-12 lg:gap-ds-2xl">
        <div className="min-w-0 md:col-span-7">
          <p className="type-caption mb-ds-lg text-primary-foreground/70">YOUR NEXT OCCASION</p>
          <h2 id="home-invitation-heading" className="home-invitation-title type-display text-balance text-primary-foreground">A day<br /><em>all your own.</em></h2>
          <p className="type-body mt-ds-lg max-w-lg text-pretty text-primary-foreground/80">A date, a venue, or the beginning of an idea. Tell us what you’re imagining.</p>
          <div className="home-invitation-actions mt-ds-xl flex flex-wrap items-center gap-x-ds-xl gap-y-ds-md">
            <Link to="/contact#inquiry" className="ds-button ds-button-primary home-invitation-action luxury-action whitespace-normal">Start your inquiry <ArrowUpRight size={18} strokeWidth={1.2} aria-hidden="true" className="shrink-0" /></Link>
            <Link to="/rentals#rental-collection" className="type-label inline-flex min-h-12 items-center gap-ds-lg border-b border-primary-foreground/60 hover:text-primary-foreground/70">Explore the rentals <ArrowUpRight size={18} strokeWidth={1.2} aria-hidden="true" /></Link>
          </div>
        </div>
        <figure className="home-invitation-portrait mx-auto w-full max-w-sm md:col-span-4 md:col-start-9 md:max-w-none">
          <div className="aspect-[4/5] overflow-hidden bg-secondary">
            <WebsitePhoto slot="home.invitation" width={1200} height={800} loading="lazy" decoding="async" className="h-full w-full object-cover object-center" />
          </div>
          <figcaption className="type-caption mt-ds-md text-primary-foreground/70">Your people. Your kind of beautiful.</figcaption>
        </figure>
      </div>
      <div className="editorial-shell mt-ds-2xl">
        <div className="flex flex-wrap items-center justify-between gap-ds-lg border-t border-primary-foreground/30 pt-ds-lg">
          <p className="type-caption max-w-2xl text-primary-foreground/80">Dallas, Texas · Floral design, styling & rentals</p>
          <a href="#gardenia-top" className="type-label inline-flex min-h-11 items-center gap-ds-md hover:underline">Back to top <ArrowUp size={16} strokeWidth={1.2} aria-hidden="true" /></a>
        </div>
      </div>
    </section>
  );
}
