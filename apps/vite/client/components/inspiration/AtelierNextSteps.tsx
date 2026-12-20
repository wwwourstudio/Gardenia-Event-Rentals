import { Link } from "react-router-dom";
import { ArrowUpRight, ChevronDown } from "lucide-react";
import { WebsitePhoto } from "../../lib/website-photography";

export function AtelierNextSteps() {
  return <section className="border-t border-border bg-secondary" aria-labelledby="atelier-next-heading">
    <div className="editorial-shell grid items-start gap-ds-2xl py-ds-2xl lg:grid-cols-12 lg:gap-ds-2xl">
      <div className="lg:col-span-5">
        <p className="type-label text-muted-foreground">BEFORE YOU SHARE</p>
        <h2 id="atelier-next-heading" className="type-heading mt-ds-lg">Good <em>to know.</em></h2>
        <p className="type-body mt-ds-lg max-w-lg text-muted-foreground">A few ideas are enough to start.</p>
        <figure className="mt-ds-lg"><div className="aspect-[16/9] overflow-hidden bg-background"><WebsitePhoto slot="about.table" loading="lazy" className="h-full w-full object-cover" /></div><figcaption className="type-caption mt-ds-sm text-muted-foreground">Your references help shape the conversation.</figcaption></figure>
        <a href="#saved-inspiration" className="type-label mt-ds-lg inline-flex min-h-12 items-center gap-ds-sm underline underline-offset-4">Review your event brief<ArrowUpRight size={16} aria-hidden="true" /></a>
      </div>
      <div className="min-w-0 lg:col-span-6 lg:col-start-7">
        <details className="group border-t border-border">
          <summary className="type-label flex min-h-12 cursor-pointer list-none items-center justify-between gap-ds-lg py-ds-lg"><span>What’s the difference between an idea and a quote?</span><ChevronDown size={17} className="shrink-0" aria-hidden="true" /></summary>
          <p className="type-body pb-ds-lg text-muted-foreground">Ideas are style references, not reservations. For a rental quote, add dates, quantities and pieces from Rentals. Gardenia confirms stock, delivery and final costs.</p>
        </details>
        <details className="group border-t border-border">
          <summary className="type-label flex min-h-12 cursor-pointer list-none items-center justify-between gap-ds-lg py-ds-lg"><span>Can I explore without a date or venue?</span><ChevronDown size={17} className="shrink-0" aria-hidden="true" /></summary>
          <p className="type-body pb-ds-lg text-muted-foreground">Yes. Save ideas now and add dates later for rental pricing. Venue details guide styling, not delivery approval.</p>
        </details>
        <details className="group border-y border-border">
          <summary className="type-label flex min-h-12 cursor-pointer list-none items-center justify-between gap-ds-lg py-ds-lg"><span>Will my edit be saved or sent to Gardenia?</span><ChevronDown size={17} className="shrink-0" aria-hidden="true" /></summary>
          <p className="type-body pb-ds-lg text-muted-foreground">References stay in this tab when storage is available; uploaded photos stay in memory. Download a copy before leaving. Nothing is sent until you continue through the inquiry or contact flow.</p>
        </details>
        <Link to="/contact" className="type-label mt-ds-lg inline-flex min-h-12 items-center gap-ds-sm underline underline-offset-4">Have another question? Contact the studio<ArrowUpRight size={15} aria-hidden="true" /></Link>
      </div>
    </div>
  </section>;
}
