import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { WebsitePhoto } from "../lib/website-photography";

export function RentalHowItWorks() {
  return <section id="rental-process" aria-labelledby="rental-process-heading" className="border-y border-border bg-secondary">
    <div className="editorial-shell grid items-center gap-ds-xl py-ds-2xl lg:grid-cols-12 lg:gap-ds-2xl">
      <figure className="min-w-0 lg:col-span-5">
        <div className="relative aspect-[4/3] overflow-hidden bg-muted"><WebsitePhoto slot="rentals.detail" loading="lazy" width={800} height={600} className="h-full w-full object-cover" /></div>
        <figcaption className="type-caption mt-ds-sm text-muted-foreground">The details make the setting.</figcaption>
      </figure>
      <div className="lg:col-span-6 lg:col-start-7">
        <p className="type-caption mb-ds-md text-muted-foreground">HOW RENTALS WORK</p>
        <h2 id="rental-process-heading" className="type-heading">A few simple <em>steps.</em></h2>
        <ol className="mt-ds-xl border-t border-border">
          <li className="grid grid-cols-[auto_1fr] gap-ds-lg border-b border-border py-ds-lg">
            <span className="type-caption pt-ds-xs text-muted-foreground" aria-hidden="true">01</span>
            <div><h3 className="type-label font-label text-label">Choose your pieces</h3><p className="type-body mt-ds-xs text-muted-foreground">Add your date, then select pieces and quantities.</p></div>
          </li>
          <li className="grid grid-cols-[auto_1fr] gap-ds-lg border-b border-border py-ds-lg">
            <span className="type-caption pt-ds-xs text-muted-foreground" aria-hidden="true">02</span>
            <div><h3 className="type-label font-label text-label">Review your quote</h3><p className="type-body mt-ds-xs text-muted-foreground">Check your selections, venue and delivery preferences.</p></div>
          </li>
          <li className="grid grid-cols-[auto_1fr] gap-ds-lg border-b border-border py-ds-lg">
            <span className="type-caption pt-ds-xs text-muted-foreground" aria-hidden="true">03</span>
            <div><h3 className="type-label font-label text-label">Send your request</h3><p className="type-body mt-ds-xs text-muted-foreground">Gardenia confirms stock, pricing and terms. Requesting a quote is free and does not reserve pieces.</p></div>
          </li>
        </ol>
        <Link to="/contact?service=rentals#inquiry" className="type-label mt-ds-lg inline-flex min-h-12 items-center gap-ds-md underline underline-offset-4">Have a question? <ArrowUpRight size={16} aria-hidden="true" /></Link>
      </div>
    </div>
  </section>;
}
