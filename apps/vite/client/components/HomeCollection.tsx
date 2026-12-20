import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { WebsitePhoto } from "../lib/website-photography";
import { useRentals } from "../lib/rental-store";
import { sameRentalCategory } from "../lib/rental-categories";

export function HomeCollection() {
  const { categories } = useRentals();
  const categoryLink = (name: string) => {
    const category = categories.find((candidate) => sameRentalCategory(candidate, name));
    return category ? `/rentals?category=${encodeURIComponent(category)}#rental-collection` : "/rentals#rental-collection";
  };

  return (
    <section id="home-collections" data-no-depth aria-labelledby="home-collection-heading" className="home-section editorial-shell py-ds-2xl lg:py-ds-3xl">
      <p className="type-caption text-muted-foreground">THE RENTAL COLLECTION</p>
      <div className="mt-ds-xl grid items-end gap-ds-lg lg:grid-cols-12 lg:gap-ds-2xl">
        <h2 id="home-collection-heading" className="type-heading min-w-0 text-balance lg:col-span-7">Considered pieces.<br /><em>Endless possibilities.</em></h2>
        <div className="lg:col-span-4 lg:col-start-9">
          <p className="type-body max-w-md text-pretty text-muted-foreground">Ceremony frames, candlelight, and finishing touches. Build a setting that feels like you.</p>
          <Link to="/rentals#rental-collection" className="type-label mt-ds-md inline-flex min-h-11 items-center gap-ds-lg border-b border-foreground hover:text-muted-foreground">Explore every rental <ArrowUpRight size={18} strokeWidth={1.2} aria-hidden="true" /></Link>
        </div>
      </div>

      <div className="home-collection-grid mt-ds-2xl grid items-start gap-x-ds-xl gap-y-ds-2xl md:grid-cols-12 lg:gap-x-ds-2xl">
        <Link to={categoryLink("Candlelight")} className="photo-link block min-w-0 md:col-span-6 lg:col-span-5">
          <figure>
            <div className="relative aspect-[6/5] overflow-hidden bg-secondary sm:aspect-[4/5]">
              <WebsitePhoto slot="home.candlelight" width={800} height={1000} loading="lazy" decoding="async" className="h-full w-full object-cover object-[50%_55%]" />
              <div className="pointer-events-none absolute inset-0 bg-primary/5" aria-hidden="true" />
            </div>
            <figcaption className="type-caption mt-ds-md text-muted-foreground">For evenings that linger.</figcaption>
          </figure>
          <div className="mt-ds-sm flex items-center justify-between gap-ds-md border-b border-border pb-ds-md">
            <h3 className="home-item-title type-heading">Candlelight</h3>
            <ArrowUpRight size={25} strokeWidth={1} className="shrink-0" aria-hidden="true" />
          </div>
        </Link>

        <Link to={categoryLink("Arches & backdrops")} className="photo-link block min-w-0 md:col-span-6 md:mt-ds-2xl lg:col-span-4">
          <figure>
            <div className="aspect-[6/5] overflow-hidden bg-secondary sm:aspect-[3/4]">
              <WebsitePhoto slot="home.arch" width={650} height={865} loading="lazy" decoding="async" className="h-full w-full object-cover object-center" />
            </div>
            <figcaption className="type-caption mt-ds-md text-muted-foreground">A setting for your vows.</figcaption>
          </figure>
          <div className="mt-ds-sm flex items-center justify-between gap-ds-md border-b border-border pb-ds-md">
            <h3 className="home-item-title type-heading">Arches & canopies</h3>
            <ArrowUpRight size={25} strokeWidth={1} className="shrink-0" aria-hidden="true" />
          </div>
        </Link>

        <div className="min-w-0 md:col-span-12 md:grid md:grid-cols-2 md:gap-ds-xl lg:col-span-3 lg:mt-ds-xl lg:block">
          <Link to={categoryLink("Decorative walls")} className="photo-link block">
            <figure>
              <div className="aspect-[4/3] overflow-hidden bg-secondary">
                <WebsitePhoto slot="home.wall" width={500} height={500} loading="lazy" decoding="async" className="h-full w-full object-cover" />
              </div>
              <figcaption className="type-caption mt-ds-md text-muted-foreground">Make an entrance.</figcaption>
            </figure>
            <div className="mt-ds-sm flex items-center justify-between gap-ds-md border-b border-border pb-ds-md">
              <h3 className="home-item-title type-heading">Decorative walls</h3>
              <ArrowUpRight size={20} strokeWidth={1.2} className="shrink-0" aria-hidden="true" />
            </div>
          </Link>
          <div className="mt-ds-xl md:mt-0 lg:mt-ds-2xl">
            <span className="type-caption mb-ds-sm block text-muted-foreground">THE FINISHING TOUCHES</span>
            <nav aria-label="More rental categories">
              <Link to={categoryLink("Glassware")} className="type-label flex min-h-12 items-center justify-between gap-ds-md border-b border-border hover:text-muted-foreground">Glassware <ArrowUpRight size={16} strokeWidth={1.2} aria-hidden="true" /></Link>
              <Link to={categoryLink("Tablecloths")} className="type-label flex min-h-12 items-center justify-between gap-ds-md border-b border-border hover:text-muted-foreground">Tablecloths <ArrowUpRight size={16} strokeWidth={1.2} aria-hidden="true" /></Link>
              <Link to={categoryLink("Sweetheart Tables")} className="type-label flex min-h-12 items-center justify-between gap-ds-md border-b border-border hover:text-muted-foreground">Sweetheart tables <ArrowUpRight size={16} strokeWidth={1.2} aria-hidden="true" /></Link>
              <Link to={categoryLink("Pedestals")} className="type-label flex min-h-12 items-center justify-between gap-ds-md border-b border-border hover:text-muted-foreground">Pedestals <ArrowUpRight size={16} strokeWidth={1.2} aria-hidden="true" /></Link>
              <Link to="/rentals#rental-collection" className="type-label flex min-h-12 items-center justify-between gap-ds-md border-b border-border hover:text-muted-foreground">All rental pieces <ArrowUpRight size={16} strokeWidth={1.2} aria-hidden="true" /></Link>
            </nav>
          </div>
        </div>
      </div>
      <p className="type-body mt-ds-xl max-w-3xl text-pretty text-muted-foreground">Explore the look, then choose individual pieces. Florals and styling are quoted separately.</p>
    </section>);

}