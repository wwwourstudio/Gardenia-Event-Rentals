import { Link } from "react-router-dom";
import { ArrowUpRight, Plus } from "lucide-react";
import { contactEmail } from "../lib/gardenia-editorial";

export function ContactQuestions() {
  return (
    <section id="contact-questions" aria-labelledby="contact-faq-title" className="editorial-shell py-ds-2xl lg:py-ds-3xl">
      <div className="grid items-start gap-ds-xl lg:grid-cols-12 lg:gap-ds-2xl">
        <div className="lg:col-span-4">
          <p className="type-caption mb-ds-lg text-muted-foreground">BEFORE WE BEGIN</p>
          <h2 id="contact-faq-title" className="type-heading">A little<br /><em>clarity.</em></h2>
          <p className="type-body mt-ds-lg max-w-sm text-pretty text-muted-foreground">A few helpful answers about inquiries, rentals, and what comes next.</p>
          <a href={`mailto:${contactEmail}`} className="type-label mt-ds-lg inline-flex min-h-12 items-center gap-ds-lg border-b border-foreground hover:text-muted-foreground">Ask the studio <ArrowUpRight size={17} strokeWidth={1.3} aria-hidden="true" /></a>
        </div>
        <div className="min-w-0 lg:col-span-7 lg:col-start-6">
          <details className="group border-t border-border">
            <summary className="type-label flex min-h-14 cursor-pointer list-none items-center justify-between gap-ds-lg py-ds-lg">Can I inquire before plans are final?<Plus size={19} strokeWidth={1.3} className="shrink-0 group-open:rotate-45" aria-hidden="true" /></summary>
            <p className="type-body max-w-2xl pb-ds-lg text-pretty text-muted-foreground">Absolutely. Share what you know; dates, venues, and guest counts can still be taking shape.</p>
          </details>
          <details className="group border-t border-border">
            <summary className="type-label flex min-h-14 cursor-pointer list-none items-center justify-between gap-ds-lg py-ds-lg">Can I rent individual pieces?<Plus size={19} strokeWidth={1.3} className="shrink-0 group-open:rotate-45" aria-hidden="true" /></summary>
            <p className="type-body max-w-2xl text-pretty text-muted-foreground">Yes. Full-service design is optional. Choose pieces from the collection to begin a rental quote.</p>
            <Link to="/rentals" className="type-label mb-ds-md mt-ds-sm inline-flex min-h-11 items-center gap-ds-md underline underline-offset-4">Explore rental pieces <ArrowUpRight size={16} aria-hidden="true" /></Link>
          </details>
          <details className="group border-t border-border">
            <summary className="type-label flex min-h-14 cursor-pointer list-none items-center justify-between gap-ds-lg py-ds-lg">How is my inquiry sent?<Plus size={19} strokeWidth={1.3} className="shrink-0 group-open:rotate-45" aria-hidden="true" /></summary>
            <p className="type-body max-w-2xl pb-ds-lg text-pretty text-muted-foreground">The form prepares an email. After review, open your email app and press Send, or copy the message into webmail. This page cannot confirm delivery.</p>
          </details>
          <details className="group border-t border-border">
            <summary className="type-label flex min-h-14 cursor-pointer list-none items-center justify-between gap-ds-lg py-ds-lg">Does an inquiry reserve my date?<Plus size={19} strokeWidth={1.3} className="shrink-0 group-open:rotate-45" aria-hidden="true" /></summary>
            <p className="type-body max-w-2xl pb-ds-lg text-pretty text-muted-foreground">Not yet. A booking requires confirmed availability, agreed terms, and the required payment.</p>
          </details>
          <details className="group border-t border-border">
            <summary className="type-label flex min-h-14 cursor-pointer list-none items-center justify-between gap-ds-lg py-ds-lg">Can you create a custom piece?<Plus size={19} strokeWidth={1.3} className="shrink-0 group-open:rotate-45" aria-hidden="true" /></summary>
            <p className="type-body max-w-2xl text-pretty text-muted-foreground">We’d love to explore it. Share your inspiration, dimensions, and setting so we can review what’s possible.</p>
            <Link to="/custom-pieces" className="type-label mb-ds-md mt-ds-sm inline-flex min-h-11 items-center gap-ds-md underline underline-offset-4">Discuss a custom piece <ArrowUpRight size={16} aria-hidden="true" /></Link>
          </details>
          <details className="group border-y border-border">
            <summary className="type-label flex min-h-14 cursor-pointer list-none items-center justify-between gap-ds-lg py-ds-lg">What about delivery or pickup?<Plus size={19} strokeWidth={1.3} className="shrink-0 group-open:rotate-45" aria-hidden="true" /></summary>
            <p className="type-body max-w-2xl pb-ds-md text-pretty text-muted-foreground">Include your venue address, access needs, and timing. Service eligibility and fees are confirmed separately; the studio address is not a confirmed delivery origin.</p>
            <p className="type-body max-w-2xl pb-ds-lg text-pretty text-muted-foreground">For pickup, confirm eligible pieces, collection point, transport needs, and return times with us.</p>
          </details>
        </div>
      </div>
      <div className="mt-ds-2xl flex flex-col items-start justify-between gap-ds-xl border-t border-border pt-ds-2xl md:flex-row md:items-center lg:mt-ds-3xl">
        <div>
          <p className="type-caption mb-ds-sm text-muted-foreground">A LITTLE INSPIRATION</p>
          <h3 className="type-heading">Picture the <em>possibilities.</em></h3>
        </div>
        <Link to="/gallery" className="ds-button ds-button-secondary luxury-action w-full shrink-0 whitespace-normal md:w-auto">Explore the galleries <ArrowUpRight size={18} className="shrink-0" aria-hidden="true" /></Link>
      </div>
    </section>
  );
}
