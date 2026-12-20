import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { WebsitePhoto } from "../lib/website-photography";

export function GalleryNextChapter() {
  return <section aria-labelledby="gallery-next-heading" className="gallery-next-chapter public-inverse bg-primary py-ds-2xl text-primary-foreground lg:py-ds-3xl">
    <div className="editorial-shell grid items-center gap-ds-xl md:grid-cols-12 lg:gap-ds-2xl">
      <figure className="order-2 md:order-1 md:col-span-6"><div className="aspect-[4/3] overflow-hidden bg-secondary"><WebsitePhoto slot="services.ceremony" loading="lazy" className="h-full w-full object-cover" /></div><figcaption className="type-caption mt-ds-sm text-primary-foreground/75">A reference for your celebration, not a rental package.</figcaption></figure>
      <div className="order-1 md:order-2 md:col-span-6 lg:col-span-5 lg:col-start-8">
        <p className="type-caption text-primary-foreground/75">YOUR NEXT CHAPTER</p>
        <h2 id="gallery-next-heading" className="type-heading mt-ds-md text-primary-foreground">Inspired?<br /><em>Make it yours.</em></h2>
        <p className="type-body mt-ds-lg max-w-md text-primary-foreground/85">Bring us the flowers, palette or details you love.</p>
        <Link to="/contact#inquiry" className="ds-button ds-button-secondary gallery-inverse-action luxury-action mt-ds-xl min-h-12 w-full sm:w-auto">Start your inquiry <ArrowUpRight size={17} aria-hidden="true" /></Link>
        <nav aria-label="Bring your inspiration to life" className="mt-ds-xl flex flex-wrap gap-x-ds-lg gap-y-ds-sm border-t border-primary-foreground/30 pt-ds-md">
          <Link to="/services" className="type-label inline-flex min-h-12 items-center gap-ds-sm text-primary-foreground underline underline-offset-4">Event design <ArrowUpRight size={15} aria-hidden="true" /></Link>
          <Link to="/rentals" className="type-label inline-flex min-h-12 items-center gap-ds-sm text-primary-foreground underline underline-offset-4">Browse rentals <ArrowUpRight size={15} aria-hidden="true" /></Link>
          <Link to="/contact" className="type-label inline-flex min-h-12 items-center text-primary-foreground underline underline-offset-4">Contact</Link>
        </nav>
        <a href="#gallery-title" className="type-caption mt-ds-md inline-flex min-h-12 items-center text-primary-foreground/75 underline underline-offset-4">Back to top</a>
      </div>
    </div>
  </section>;
}
