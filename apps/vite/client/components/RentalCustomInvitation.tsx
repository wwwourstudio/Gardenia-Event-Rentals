import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { gardeniaBrand } from "../lib/gardenia-brand";
import { WebsitePhoto } from "../lib/website-photography";

export function RentalCustomInvitation() {
  return <section aria-labelledby="bespoke-rentals-title" className="bg-primary text-primary-foreground">
    <div className="editorial-shell grid items-center gap-ds-2xl py-ds-2xl lg:grid-cols-12 lg:gap-ds-2xl lg:py-ds-3xl">
      <div className="lg:col-span-5">
        <p className="type-caption mb-ds-xl text-primary-foreground/70">BEYOND THE COLLECTION</p>
        <h2 id="bespoke-rentals-title" className="type-heading">For the idea<br />you can’t stop<br /><em>dreaming about.</em></h2>
        <p className="type-body mt-ds-xl max-w-md text-primary-foreground/80">An arch with a little more presence. A backdrop that belongs only to your story. Flowers that make a familiar room feel entirely new.</p>
        <p className="type-body mt-ds-lg max-w-md text-primary-foreground/80">Share your inspiration, your date, and your wish list. Let’s explore a piece made around your celebration.</p>
        <Link to="/custom-pieces" className="ds-button ds-button-secondary mt-ds-xl min-h-14 gap-ds-xl whitespace-normal border-primary-foreground px-ds-xl text-primary-foreground hover:bg-primary-foreground hover:text-primary">Explore custom pieces <ArrowUpRight size={18} strokeWidth={1.2} className="shrink-0" /></Link>
        <p className="type-caption mt-ds-xl border-t border-primary-foreground/20 pt-ds-lg text-primary-foreground/60">ARCHES · BACKDROPS · FLORALS · INSTALLATIONS</p>
      </div>
      <figure className="min-w-0 lg:col-span-6 lg:col-start-7">
        <div className="aspect-[1.1] overflow-hidden bg-secondary"><WebsitePhoto slot="rentals.custom" loading="lazy" className="h-full w-full object-cover" /></div>
        <figcaption className="type-caption mt-ds-md flex flex-wrap justify-between gap-ds-sm text-primary-foreground/60"><span>YOUR VISION. OUR NEXT CONVERSATION.</span><span>Bespoke design, quoted separately.</span></figcaption>
      </figure>
    </div>
  </section>;
}
