import { Link } from "react-router-dom";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import { WebsitePhoto } from "../../lib/website-photography";

export function RequestQuoteHero() {
  return <header className="editorial-shell py-ds-lg md:py-ds-xl lg:py-ds-2xl" aria-labelledby="request-quote-title">
    <div className="grid items-center gap-ds-xl lg:grid-cols-12 lg:gap-ds-2xl">
      <div className="lg:col-span-7">
        <p className="type-caption mb-ds-md text-muted-foreground">YOUR DESIGN INQUIRY</p>
        <h1 id="request-quote-title" className="inquiry-title type-display">Let’s make it <em>yours.</em></h1>
        <p className="type-body mt-ds-lg max-w-xl text-muted-foreground">Four short steps, about three minutes. No payment, no commitment — just the start of a conversation.</p>
        <a href="#quote-request-form" className="ds-button ds-button-primary mt-ds-lg inline-flex min-h-12 items-center gap-ds-sm px-ds-lg lg:hidden">Start your inquiry <ArrowDown size={16} aria-hidden="true" /></a>
        <Link to="/gallery" className="type-label mt-ds-md hidden min-h-12 items-center gap-ds-sm underline underline-offset-4 lg:inline-flex">Find inspiration first <ArrowUpRight size={16} aria-hidden="true" /></Link>
      </div>
      <figure className="hidden md:block lg:col-span-5"><div className="aspect-[3/2] overflow-hidden bg-secondary"><WebsitePhoto slot="services.hero" loading="eager" fetchPriority="high" className="h-full w-full object-cover" /></div><figcaption className="type-caption mt-ds-sm text-muted-foreground">Start with the details you know. Leave room for the rest.</figcaption></figure>
    </div>
  </header>;
}
