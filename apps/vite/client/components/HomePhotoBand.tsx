import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { assetPath } from "../lib/assets";

/** Keep the four Gardenia photographs and their destinations independently editable. */
export function HomePhotoBand() {
  return <div className="home-photo-band" data-no-depth>
    <div className="home-photo-band-grid grid grid-cols-2 gap-ds-md md:grid-cols-12 md:gap-ds-lg">
      <Link to="/gallery" className="home-moment home-moment-reception photo-link col-span-2 min-w-0 md:col-span-5 md:row-span-2">
        <figure className="flex h-full flex-col">
          <div className="home-moment-image relative min-h-0 flex-1 overflow-hidden bg-secondary">
            <img src={assetPath("mercury-attachments/gardenia-festive-candlelit-banquet.jpg")} alt="A candlelit Gardenia banquet with flowers along long tables" width={800} height={1000} sizes="(min-width: 1600px) 600px, (min-width: 768px) 38vw, 90vw" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" onError={event => { event.currentTarget.hidden = true; }} />
          </div>
          <figcaption className="type-caption mt-ds-sm flex items-center justify-between gap-ds-sm"><span>The celebration</span><ArrowUpRight size={16} aria-hidden="true" /></figcaption>
        </figure>
      </Link>
      <Link to="/rentals#rental-collection" className="home-moment home-moment-candle photo-link min-w-0 md:col-span-3">
        <figure className="flex h-full flex-col">
          <div className="home-moment-image relative min-h-0 flex-1 overflow-hidden bg-secondary">
            <img src={assetPath("mercury-attachments/gardenia-glass-candelabra-ivory-flowers.jpg")} alt="Glass candelabra and ivory flowers at a Gardenia reception" width={600} height={800} sizes="(min-width: 1600px) 350px, (min-width: 768px) 22vw, 43vw" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover object-[50%_45%]" onError={event => { event.currentTarget.hidden = true; }} />
          </div>
          <figcaption className="type-caption mt-ds-sm flex items-center justify-between gap-ds-sm"><span>Candlelight</span><ArrowUpRight size={16} aria-hidden="true" /></figcaption>
        </figure>
      </Link>
      <Link to="/rentals#rental-collection" className="home-moment home-moment-ceremony photo-link min-w-0 md:col-span-4">
        <figure className="flex h-full flex-col">
          <div className="home-moment-image relative min-h-0 flex-1 overflow-hidden bg-secondary">
            <img src={assetPath("mercury-attachments/gardenia-white-floral-garden-arch.jpg")} alt="A white floral Gardenia ceremony arch in a garden" width={800} height={800} sizes="(min-width: 1600px) 470px, (min-width: 768px) 29vw, 43vw" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover object-center" onError={event => { event.currentTarget.hidden = true; }} />
          </div>
          <figcaption className="type-caption mt-ds-sm flex items-center justify-between gap-ds-sm"><span>The ceremony</span><ArrowUpRight size={16} aria-hidden="true" /></figcaption>
        </figure>
      </Link>
      <Link to="/services" className="home-moment home-moment-florals photo-link col-span-2 min-w-0 md:col-span-7">
        <figure className="flex h-full flex-col">
          <div className="home-moment-image relative min-h-0 flex-1 overflow-hidden bg-secondary">
            <img src={assetPath("mercury-attachments/gardenia-jewel-tone-rose-bouquet.jpg")} alt="A jewel-toned Gardenia rose bouquet" width={1000} height={450} sizes="(min-width: 1600px) 840px, (min-width: 768px) 52vw, 90vw" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover object-[50%_45%]" onError={event => { event.currentTarget.hidden = true; }} />
          </div>
          <figcaption className="type-caption mt-ds-sm flex items-center justify-between gap-ds-sm"><span>The personal touches</span><ArrowUpRight size={16} aria-hidden="true" /></figcaption>
        </figure>
      </Link>
    </div>
  </div>;
}
