import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { photos } from "../lib/assets";

export function CollectionSection() {
  return <section className="mx-auto max-w-[1600px] px-ds-lg py-ds-2xl lg:px-ds-2xl">
    <div className="mb-ds-xl flex flex-wrap items-end justify-between gap-ds-md"><div><p className="type-caption mb-ds-sm uppercase text-muted-foreground">The rental collection</p><h2 className="type-heading">Beautiful pieces. Endless possibilities.</h2></div><Link to="/rentals" className="type-label flex items-center gap-ds-lg border-b border-primary pb-ds-sm">View all rentals <ArrowRight size={16} /></Link></div>
    <div className="grid grid-cols-2 gap-ds-lg lg:grid-cols-4">
      <Link to="/rentals?category=Candlelight" className="group"><div className="relative aspect-[1.35] overflow-hidden bg-secondary"><img src={photos.candles} alt="Glowing gold candlesticks and romantic reception flowers" loading="lazy" className="h-full w-full object-cover" onError={e => { e.currentTarget.hidden = true; }} /></div><h3 className="type-heading mt-ds-md">Candlelight & centerpieces</h3><p className="type-caption mt-ds-xs text-muted-foreground">Set the mood, beautifully.</p></Link>
      <Link to="/rentals?category=Arches%20%26%20backdrops" className="group"><div className="relative aspect-[1.35] overflow-hidden bg-secondary"><img src={photos.arches} alt="A gold ceremony arch dressed in white flowers" loading="lazy" className="h-full w-full object-cover" onError={e => { e.currentTarget.hidden = true; }} /></div><h3 className="type-heading mt-ds-md">Arches & backdrops</h3><p className="type-caption mt-ds-xs text-muted-foreground">A frame for your forever moment.</p></Link>
      <Link to="/rentals?category=Tabletop%20%26%20glassware" className="group"><div className="relative aspect-[1.35] overflow-hidden bg-secondary"><img src={photos.glassware} alt="Elegant glassware and carefully layered reception place settings" loading="lazy" className="h-full w-full object-cover" onError={e => { e.currentTarget.hidden = true; }} /></div><h3 className="type-heading mt-ds-md">Tabletop & glassware</h3><p className="type-caption mt-ds-xs text-muted-foreground">Gather around something special.</p></Link>
      <Link to="/rentals?category=Tables%20%26%20linens" className="group"><div className="relative aspect-[1.35] overflow-hidden bg-secondary"><img src={photos.tables} alt="A sunlit garden table with soft white linens and floral arrangements" loading="lazy" className="h-full w-full object-cover" onError={e => { e.currentTarget.hidden = true; }} /></div><h3 className="type-heading mt-ds-md">Tables & linens</h3><p className="type-caption mt-ds-xs text-muted-foreground">The foundation of a lovely gathering.</p></Link>
    </div>
  </section>;
}
