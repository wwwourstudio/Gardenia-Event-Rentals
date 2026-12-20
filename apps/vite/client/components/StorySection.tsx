import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { WebsitePhoto } from "../lib/website-photography";

export function StorySection() {
  return (
    <section id="story" data-no-depth aria-labelledby="gardenia-story" className="home-section bg-secondary py-ds-2xl lg:py-ds-3xl">
      <div className="editorial-shell grid items-center gap-ds-xl md:grid-cols-12 lg:gap-ds-2xl">
        <figure className="order-2 md:order-1 md:col-span-5">
          <Link to="/journal/sweetheart-tables-gold-greenery-and-antique-mirrors" aria-label="Read A table for two in the Journal" className="photo-link block aspect-square overflow-hidden bg-background">
            <WebsitePhoto slot="home.story" width={1200} height={1199} loading="lazy" decoding="async" className="h-full w-full object-cover object-center" />
          </Link>
          <figcaption className="type-caption mt-ds-md text-pretty text-muted-foreground"><Link to="/journal/sweetheart-tables-gold-greenery-and-antique-mirrors" className="type-label inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4">A table for two <ArrowUpRight size={15} aria-hidden="true" /></Link></figcaption>
        </figure>
        <div className="order-1 min-w-0 md:order-2 md:col-span-6 md:col-start-7 lg:col-span-5">
          <p className="type-caption mb-ds-lg text-muted-foreground">THE HEART OF GARDENIA</p>
          <h2 id="gardenia-story" className="type-heading text-balance">Dallas roots.<br /><em>Made personal.</em></h2>
          <p className="type-body mt-ds-lg max-w-lg text-pretty text-muted-foreground">A favorite bloom. A color with a memory. From our Dallas studio, we bring flowers, styling, and rentals into one conversation—starting with what matters to you.</p>
          <Link to="/about" className="type-label mt-ds-xl inline-flex min-h-12 items-center gap-ds-xl border-b border-foreground hover:text-muted-foreground">Discover our story <ArrowUpRight size={18} strokeWidth={1.2} aria-hidden="true" /></Link>
        </div>
      </div>
    </section>);

}