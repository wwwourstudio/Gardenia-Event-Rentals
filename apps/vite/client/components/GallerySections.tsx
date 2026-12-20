import { ArrowDown, ArrowUpRight, Expand } from "lucide-react";
import { Link } from "react-router-dom";
import type { GalleryMoment } from "../lib/gallery-portfolio";

type OpenGallery = (id: string, items?: GalleryMoment[]) => void;

export function GalleryHero({ onOpen, items }: { onOpen: OpenGallery; items: GalleryMoment[] }) {
  const portrait = items.find(item => item.id === "couple") || items[0];
  const detail = items.find(item => item.id === "bouquet" && item.id !== portrait?.id) || items.find(item => item.id !== portrait?.id);
  return <section aria-labelledby="gallery-title" className="public-hero editorial-shell">
    <div className="grid items-start gap-ds-xl lg:grid-cols-12 lg:gap-x-ds-2xl">
      <div className="min-w-0 lg:col-span-6 lg:col-start-7 lg:row-start-1 lg:pt-ds-lg">
        <span className="type-caption mb-ds-lg block text-muted-foreground">THE GALLERIES / A GARDENIA PERSPECTIVE</span>
        <h1 id="gallery-title" className="public-hero-title type-display text-heading 2xl:text-display">Gathered<br /><em>with feeling.</em></h1>
        <p className="type-body mt-ds-lg max-w-lg text-pretty text-muted-foreground">A candlelit room. A sweep of flowers. The quiet details between the grand moments. Explore celebrations through the Gardenia lens.</p>
        <div className="public-hero-actions mt-ds-xl">
          <a href="#portfolio" className="ds-button ds-button-primary luxury-action">Explore collections <ArrowDown size={17} strokeWidth={1.3} aria-hidden="true" /></a>
          <Link to="/inspiration" className="type-label inline-flex min-h-12 items-center gap-ds-sm border-b border-border hover:border-foreground">Explore Inspiration <ArrowUpRight size={16} aria-hidden="true" /></Link>
        </div>
      </div>
      {portrait && <figure className="min-w-0 lg:col-span-5 lg:col-start-1 lg:row-span-2 lg:row-start-1">
        <button type="button" onClick={() => onOpen(portrait.id)} aria-haspopup="dialog" aria-label={`Enlarge photograph: ${portrait.title}`} className="public-gallery-portrait group relative block aspect-[4/5] w-full overflow-hidden bg-secondary">
          <img key={portrait.image} src={portrait.image} alt={portrait.alt} width={1000} height={1250} sizes="(min-width: 1800px) 700px, (min-width: 1024px) 42vw, 100vw" {...({ fetchpriority: "high" } as Record<string, string>)} decoding="async" className="absolute inset-0 h-full w-full object-cover object-center" onError={event => { event.currentTarget.hidden = true; }} />
          <span className="type-caption pointer-events-none absolute bottom-ds-md right-ds-md flex min-h-11 items-center gap-ds-sm bg-background px-ds-md text-foreground"><Expand size={15} aria-hidden="true" />A closer look</span>
        </button>
        <figcaption className="mt-ds-md flex flex-wrap items-center justify-between gap-ds-sm border-t border-border pt-ds-md"><span className="type-caption text-muted-foreground">{portrait.title}</span><span className="type-caption text-muted-foreground">{portrait.category}</span></figcaption>
      </figure>}
      {detail && <figure className="grid min-w-0 grid-cols-2 items-center gap-ds-lg border-t border-border pt-ds-lg lg:col-span-6 lg:col-start-7 lg:row-start-2">
        <button type="button" onClick={() => onOpen(detail.id)} aria-haspopup="dialog" aria-label={`Enlarge photograph: ${detail.title}`} className="public-gallery-detail relative block aspect-[4/3] w-full overflow-hidden bg-secondary">
          <img key={detail.image} src={detail.image} alt={detail.alt} width={600} height={400} sizes="(min-width: 1024px) 24vw, 50vw" decoding="async" className="absolute inset-0 h-full w-full object-cover object-center" onError={event => { event.currentTarget.hidden = true; }} />
          <Expand size={16} className="pointer-events-none absolute bottom-ds-sm right-ds-sm bg-background text-foreground" aria-hidden="true" />
        </button>
        <figcaption><span className="type-caption mb-ds-sm block text-muted-foreground">IN THE DETAILS</span><span className="type-label block text-pretty">{detail.title}</span><span className="type-caption mt-ds-sm block text-muted-foreground">{detail.category}</span></figcaption>
      </figure>}
    </div>
    <div className="mt-ds-xl flex flex-wrap items-center justify-between gap-ds-md border-t border-border pt-ds-md"><p className="type-caption text-muted-foreground">Original Gardenia celebrations. Inspiration, not a rental inventory.</p><Link to="/rentals#rental-collection" className="type-label inline-flex min-h-11 items-center gap-ds-sm hover:underline hover:underline-offset-4">Looking for rental pieces? <ArrowUpRight size={16} aria-hidden="true" /></Link></div>
  </section>;
}
