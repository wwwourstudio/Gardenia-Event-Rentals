import { Link } from "react-router-dom";
import { ArrowUpRight, Plus } from "lucide-react";
import { contactEmail } from "../../lib/gardenia-editorial";

export function RequestQuoteQuestions() {
  return <section id="inquiry-questions" aria-labelledby="request-faq-title" className="editorial-shell grid gap-ds-xl py-ds-2xl lg:grid-cols-12 lg:gap-ds-2xl">
    <div className="lg:col-span-5">
      <p className="type-caption mb-ds-md text-muted-foreground">A LITTLE REASSURANCE</p>
      <h2 id="request-faq-title" className="type-heading">Still wondering?</h2>
      <p className="type-body mt-ds-md max-w-sm text-muted-foreground">There’s no perfect brief. Share where you are, and let’s begin there.</p>
      <a href={`mailto:${contactEmail}`} className="type-label mt-ds-md flex min-h-11 w-fit max-w-full items-center gap-ds-sm break-all underline underline-offset-4">gardeniaeventdecor@gmail.com<ArrowUpRight size={15} className="shrink-0" aria-hidden="true" /></a>
      <a href="tel:+14699955226" className="type-body flex min-h-11 w-fit items-center text-muted-foreground underline underline-offset-4">(469) 995-5226</a>
      <Link to="/contact" className="type-label inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4">All contact options<ArrowUpRight size={15} aria-hidden="true" /></Link>
    </div>
    <div className="lg:col-span-7">
      <details className="group border-t border-border"><summary className="type-label flex min-h-14 cursor-pointer list-none items-center justify-between gap-ds-md py-ds-md">Do I need a finished vision?<Plus size={18} className="shrink-0 group-open:rotate-45" aria-hidden="true" /></summary><p className="type-body pb-ds-lg text-muted-foreground">Not at all. Choose “Help me decide” and share a color, mood, or idea you love. Estimates and open plans are welcome.</p></details>
      <details className="group border-t border-border"><summary className="type-label flex min-h-14 cursor-pointer list-none items-center justify-between gap-ds-md py-ds-md">Can I request rentals only?<Plus size={18} className="shrink-0 group-open:rotate-45" aria-hidden="true" /></summary><p className="type-body pb-ds-md text-muted-foreground">Yes. Choose “Curated rentals.” Your current selected pieces and quantities are included for review, separately from inspiration ideas.</p><Link to="/rentals" className="type-label mb-ds-md inline-flex min-h-11 items-center underline underline-offset-4">Browse the rental collection</Link></details>
      <details className="group border-t border-border"><summary className="type-label flex min-h-14 cursor-pointer list-none items-center justify-between gap-ds-md py-ds-md">What if my date or venue isn’t decided?<Plus size={18} className="shrink-0 group-open:rotate-45" aria-hidden="true" /></summary><p className="type-body pb-ds-lg text-muted-foreground">Select “Flexible or still deciding” below the date. Leave the venue blank or share a general city or area.</p></details>
      <details className="group border-t border-border"><summary className="type-label flex min-h-14 cursor-pointer list-none items-center justify-between gap-ds-md py-ds-md">Is there a cost, or does this reserve my date?<Plus size={18} className="shrink-0 group-open:rotate-45" aria-hidden="true" /></summary><p className="type-body pb-ds-lg text-muted-foreground">No payment is taken and nothing is reserved. Budget ranges are a planning guide. The studio must approve availability, pricing, delivery eligibility, and terms before booking.</p></details>
      <details className="group border-y border-border"><summary className="type-label flex min-h-14 cursor-pointer list-none items-center justify-between gap-ds-md py-ds-md">How do I know my inquiry was sent?<Plus size={18} className="shrink-0 group-open:rotate-45" aria-hidden="true" /></summary><p className="type-body pb-ds-lg text-muted-foreground">The final screen tells you whether the form service accepted your request or an email was only prepared. For prepared emails, press Send in your mail app. A saved browser draft isn’t delivery to Gardenia; contact the studio with your reference if you’re unsure.</p></details>
    </div>
  </section>;
}
