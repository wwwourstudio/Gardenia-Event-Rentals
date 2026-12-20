import { Link } from "react-router-dom";
import { ArrowUpRight, Plus } from "lucide-react";

export function AboutPlanning() {
  return (
    <section id="working-together" tabIndex={-1} aria-labelledby="about-planning-title" className="about-section bg-secondary">
      <div className="editorial-shell grid items-start gap-ds-2xl md:grid-cols-12">
        <div className="md:col-span-5">
          <p className="type-caption mb-ds-lg text-muted-foreground">04 / WORKING TOGETHER</p>
          <h2 id="about-planning-title" className="type-heading">Your occasion.<br /><em>Our next conversation.</em></h2>
          <p className="type-body mt-ds-lg max-w-lg text-pretty text-muted-foreground">A date, a place, a little inspiration. Share what you know; there’s room to work out the rest.</p>
          <Link to="/contact#inquiry" className="ds-button ds-button-primary luxury-action mt-ds-xl w-full whitespace-normal sm:w-auto">Start your inquiry <ArrowUpRight size={18} strokeWidth={1.3} aria-hidden="true" className="shrink-0" /></Link>
          <p className="type-body mt-ds-md max-w-lg text-muted-foreground">An inquiry starts a conversation, not a reservation.</p>
        </div>

        <div className="min-w-0 md:col-span-7 lg:col-span-6 lg:col-start-7">
          <h3 className="type-heading public-card-title mb-ds-lg">Before we begin</h3>
          <details className="group border-t border-border">
            <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-ds-lg py-ds-lg marker:content-none">
              <span className="type-label">What should I share?</span>
              <Plus size={19} strokeWidth={1.3} aria-hidden="true" className="shrink-0 group-open:rotate-45" />
            </summary>
            <p className="type-body max-w-xl pb-ds-lg text-pretty text-muted-foreground">Your event date, venue and guest count, if known. Add any colors or inspiration you love. Early ideas are welcome.</p>
          </details>
          <details className="group border-t border-border">
            <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-ds-lg py-ds-lg marker:content-none">
              <span className="type-label">Just looking for rentals?</span>
              <Plus size={19} strokeWidth={1.3} aria-hidden="true" className="shrink-0 group-open:rotate-45" />
            </summary>
            <div className="pb-ds-lg">
              <p className="type-body max-w-xl text-pretty text-muted-foreground">Choose pieces, dates and quantities, then request a quote. Gardenia reviews availability; sending a request does not reserve inventory.</p>
              <Link to="/rentals" className="type-label mt-ds-sm inline-flex min-h-11 items-center gap-ds-md underline underline-offset-4 hover:text-muted-foreground">Browse rentals <ArrowUpRight size={16} strokeWidth={1.3} aria-hidden="true" className="shrink-0" /></Link>
            </div>
          </details>
          <details className="group border-y border-border">
            <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-ds-lg py-ds-lg marker:content-none">
              <span className="type-label">Can I share a gallery photo?</span>
              <Plus size={19} strokeWidth={1.3} aria-hidden="true" className="shrink-0 group-open:rotate-45" />
            </summary>
            <p className="type-body max-w-xl pb-ds-lg text-pretty text-muted-foreground">Yes. Include it with your inquiry and tell us what draws you in: the flowers, palette or atmosphere. Gallery images are inspiration, not a promise of specific rental stock.</p>
          </details>
          <div className="mt-ds-lg flex flex-wrap items-center gap-x-ds-lg gap-y-ds-xs">
            <p className="type-body text-muted-foreground">Prefer to talk?</p>
            <a href="tel:+14699955226" className="type-label inline-flex min-h-11 items-center underline underline-offset-4 hover:text-muted-foreground">Call (469) 995-5226</a>
          </div>
          <Link to="/contact" className="type-label mt-ds-sm inline-flex min-h-11 items-center gap-ds-md underline underline-offset-4 hover:text-muted-foreground">Contact the studio <ArrowUpRight size={16} strokeWidth={1.3} className="shrink-0" aria-hidden="true" /></Link>
        </div>
      </div>
    </section>
  );
}
