import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { WebsitePhoto } from "../lib/website-photography";

export function SignatureServices() {
  return <section id="home-services" data-no-depth aria-labelledby="signature-services-heading" className="home-section home-dark bg-primary py-ds-2xl text-primary-foreground lg:py-ds-3xl">
    <div className="editorial-shell grid items-center gap-ds-xl lg:grid-cols-12 lg:gap-ds-2xl">
      <figure className="home-services-figure order-2 min-w-0 lg:order-1 lg:col-span-5">
        <div className="aspect-[4/5] overflow-hidden bg-secondary">
          <WebsitePhoto slot="home.services" width={800} height={1000} loading="lazy" decoding="async" className="h-full w-full object-cover object-[50%_45%]" />
        </div>
        <figcaption className="type-caption mt-ds-md text-primary-foreground/70"><Link to="/journal/ivory-flowers-and-candlelit-holiday-tables" className="type-label inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4">Behind the details <ArrowUpRight size={15} aria-hidden="true" /></Link></figcaption>
      </figure>
      <div className="order-1 min-w-0 lg:order-2 lg:col-span-6 lg:col-start-7">
        <p className="type-caption mb-ds-lg text-primary-foreground/70">FLORALS & STYLING</p>
        <h2 id="signature-services-heading" className="type-heading text-primary-foreground">More than the details.<br /><em>The whole feeling.</em></h2>
        <p className="type-body mt-ds-lg max-w-lg text-primary-foreground/80">Flowers, color, and texture, composed around you. From one beautiful bouquet to the feeling of the whole room.</p>
        <nav aria-label="Explore Gardenia services" className="mt-ds-xl">
          <Link to="/services#floral-design" className="flex min-h-20 items-center justify-between gap-ds-lg border-t border-primary-foreground/30 py-ds-lg hover:text-primary-foreground/70"><h3 className="home-item-title type-heading">Floral design</h3><ArrowUpRight size={23} strokeWidth={1} className="shrink-0" aria-hidden="true" /></Link>
          <Link to="/services#event-design" className="flex min-h-20 items-center justify-between gap-ds-lg border-t border-primary-foreground/30 py-ds-lg hover:text-primary-foreground/70"><h3 className="home-item-title type-heading">Event styling</h3><ArrowUpRight size={23} strokeWidth={1} className="shrink-0" aria-hidden="true" /></Link>
          <Link to="/custom-pieces" className="flex min-h-20 items-center justify-between gap-ds-lg border-y border-primary-foreground/30 py-ds-lg hover:text-primary-foreground/70"><h3 className="home-item-title type-heading">Custom pieces</h3><ArrowUpRight size={23} strokeWidth={1} className="shrink-0" aria-hidden="true" /></Link>
        </nav>
        <Link to="/contact#inquiry" className="ds-button ds-button-secondary home-light-action luxury-action mt-ds-xl w-full sm:w-auto">Start your inquiry <ArrowUpRight size={18} strokeWidth={1.2} aria-hidden="true" /></Link>
      </div>
    </div>
  </section>;
}
