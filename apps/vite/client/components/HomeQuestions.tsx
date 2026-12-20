import { Link } from "react-router-dom";
import { ArrowUpRight, Plus } from "lucide-react";
import { WebsitePhoto } from "../lib/website-photography";

export function HomeQuestions() {
  return (
    <section id="home-questions" data-no-depth aria-labelledby="home-questions-heading" className="home-section editorial-shell py-ds-2xl lg:py-ds-3xl">
      <div className="grid items-start gap-ds-2xl lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-4">
          <p className="type-caption mb-ds-lg text-muted-foreground">A LITTLE CLARITY</p>
          <h2 id="home-questions-heading" className="type-heading text-balance">Good to<br /><em>know.</em></h2>
          <Link to="/contact" className="type-label mt-ds-lg inline-flex min-h-11 items-center gap-ds-lg border-b border-border hover:border-foreground">Ask us something else <ArrowUpRight size={18} strokeWidth={1.2} aria-hidden="true" /></Link>
          <figure className="mt-ds-xl">
            <div className="aspect-[4/3] overflow-hidden bg-secondary"><WebsitePhoto slot="home.galleryDetail" loading="lazy" decoding="async" width={800} height={600} className="h-full w-full object-cover" /></div>
            <figcaption className="type-caption mt-ds-sm text-muted-foreground">Room for your own details.</figcaption>
          </figure>
        </div>
        <div className="min-w-0 lg:col-span-7 lg:col-start-6">
          <details className="group border-t border-border">
            <summary className="type-label flex min-h-20 cursor-pointer list-none items-center justify-between gap-ds-lg py-ds-lg"><span>Can I rent pieces without full-service design?</span><Plus size={19} strokeWidth={1.2} className="shrink-0 group-open:rotate-45" aria-hidden="true" /></summary>
            <p className="type-body max-w-2xl pb-ds-lg text-pretty text-muted-foreground sm:pr-ds-xl">Absolutely. Choose the pieces that complement your own vision. Floral design, styling, and installations are quoted separately.</p>
            <Link to="/rentals" className="type-label mb-ds-lg inline-flex min-h-11 items-center gap-ds-md underline underline-offset-4">Explore the collection <ArrowUpRight size={16} strokeWidth={1.2} aria-hidden="true" /></Link>
          </details>
          <details className="group border-t border-border">
            <summary className="type-label flex min-h-20 cursor-pointer list-none items-center justify-between gap-ds-lg py-ds-lg"><span>How do I reserve rental pieces?</span><Plus size={19} strokeWidth={1.2} className="shrink-0 group-open:rotate-45" aria-hidden="true" /></summary>
            <p className="type-body max-w-2xl pb-ds-xl text-pretty text-muted-foreground sm:pr-ds-xl">Send your dates and selections for review. A quote does not hold stock; booking requires studio confirmation, agreed terms and payment.</p>
          </details>
          <details className="group border-t border-border">
            <summary className="type-label flex min-h-20 cursor-pointer list-none items-center justify-between gap-ds-lg py-ds-lg"><span>What about delivery and setup?</span><Plus size={19} strokeWidth={1.2} className="shrink-0 group-open:rotate-45" aria-hidden="true" /></summary>
            <p className="type-body max-w-2xl pb-ds-xl text-pretty text-muted-foreground sm:pr-ds-xl">Tell us where you’re gathering. We’ll review delivery eligibility, access, timing, and fees with you; setup is confirmed separately.</p>
          </details>
          <details className="group border-t border-border">
            <summary className="type-label flex min-h-20 cursor-pointer list-none items-center justify-between gap-ds-lg py-ds-lg"><span>Can I pick up and return my rental pieces?</span><Plus size={19} strokeWidth={1.2} className="shrink-0 group-open:rotate-45" aria-hidden="true" /></summary>
            <p className="type-body max-w-2xl pb-ds-xl text-pretty text-muted-foreground sm:pr-ds-xl">Request pickup, then confirm eligible pieces, location, return times and transport with the studio.</p>
          </details>
          <details className="group border-t border-border">
            <summary className="type-label flex min-h-20 cursor-pointer list-none items-center justify-between gap-ds-lg py-ds-lg"><span>Can I review my quote before sending it?</span><Plus size={19} strokeWidth={1.2} className="shrink-0 group-open:rotate-45" aria-hidden="true" /></summary>
            <p className="type-body max-w-2xl pb-ds-lg text-pretty text-muted-foreground sm:pr-ds-xl">Of course. Take a moment to adjust your dates, selections, and quantities before sending. Your request begins a conversation; it doesn’t reserve stock.</p>
            <Link to="/quote" className="type-label mb-ds-lg inline-flex min-h-11 items-center gap-ds-md underline underline-offset-4">Review your rental quote <ArrowUpRight size={16} strokeWidth={1.2} aria-hidden="true" /></Link>
          </details>
          <details className="group border-y border-border">
            <summary className="type-label flex min-h-20 cursor-pointer list-none items-center justify-between gap-ds-lg py-ds-lg"><span>Have an idea for something custom?</span><Plus size={19} strokeWidth={1.2} className="shrink-0 group-open:rotate-45" aria-hidden="true" /></summary>
            <p className="type-body max-w-2xl pb-ds-lg text-pretty text-muted-foreground sm:pr-ds-xl">Send a photo, flower, or color you love. We’ll explore the possibilities together.</p>
            <Link to="/request-quote" className="type-label mb-ds-lg inline-flex min-h-11 items-center gap-ds-md underline underline-offset-4">Tell us what you have in mind <ArrowUpRight size={16} strokeWidth={1.2} aria-hidden="true" /></Link>
          </details>
        </div>
      </div>
    </section>);

}