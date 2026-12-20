import { Link } from "react-router-dom";
import { ArrowDown, ArrowUpRight } from "lucide-react";

export function ContactServiceGuide() {
  return <section aria-labelledby="contact-service-guide" className="editorial-shell py-ds-2xl lg:py-ds-3xl">
    <div className="grid items-start gap-ds-2xl lg:grid-cols-12">
      <div className="lg:col-span-4">
        <span className="type-caption mb-ds-lg block text-muted-foreground">CHOOSE YOUR PATH</span>
        <h2 id="contact-service-guide" className="type-heading">Where shall<br /><em>we begin?</em></h2>
        <p className="type-body mt-ds-lg max-w-sm text-pretty text-muted-foreground">A few finishing touches or a whole atmosphere. Let’s find the right kind of support.</p>
      </div>
      <div className="grid gap-ds-xl sm:grid-cols-2 lg:col-span-7 lg:col-start-6 lg:gap-ds-2xl">
        <div className="flex flex-col items-start border-t border-foreground pt-ds-lg">
          <span className="type-caption mb-ds-lg text-muted-foreground">01 / THE WHOLE FEELING</span>
          <h3 className="type-label">Floral design & event décor</h3>
          <p className="type-body mt-ds-md text-pretty text-muted-foreground">Bring us the colors, textures, and moments you’re drawn to. A finished vision isn’t required.</p>
          <a href="#inquiry" className="type-label mt-ds-lg inline-flex min-h-12 items-center gap-ds-lg border-b border-foreground">Share your vision <ArrowDown size={17} strokeWidth={1.3} aria-hidden="true" /></a>
        </div>
        <div className="flex flex-col items-start border-t border-foreground pt-ds-lg">
          <span className="type-caption mb-ds-lg text-muted-foreground">02 / THE PIECES YOU LOVE</span>
          <h3 className="type-label">Rentals & order support</h3>
          <p className="type-body mt-ds-md text-pretty text-muted-foreground">Build a rental quote, or send your order number for support.</p>
          <Link to="/rentals#rental-collection" className="type-label mt-ds-lg inline-flex min-h-12 items-center gap-ds-lg border-b border-foreground">Discover the rentals <ArrowUpRight size={17} strokeWidth={1.3} aria-hidden="true" /></Link>
        </div>
      </div>
    </div>
  </section>;
}
