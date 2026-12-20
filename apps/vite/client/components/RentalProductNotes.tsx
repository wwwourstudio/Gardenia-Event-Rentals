import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight, Plus, Sparkles } from "lucide-react";
import { money, useRentals, type Product } from "../lib/rental-store";
import { useBrowserJepa } from "../lib/browser-jepa";
import { rentalPriceLabel } from "../lib/rental-pricing";

export function RentalProductNotes({ product }: { product: Product }) {
  return <section aria-labelledby="piece-details-heading" className="editorial-shell py-ds-2xl lg:py-ds-3xl">
    <div className="grid gap-ds-xl border-t border-border pt-ds-2xl md:grid-cols-[0.8fr_1.2fr] lg:gap-ds-3xl">
      <div><p className="type-caption mb-ds-lg text-muted-foreground">THE BEAUTY IS IN THE DETAILS</p><h2 id="piece-details-heading" className="type-heading">A considered piece.<br /><em>A beautiful possibility.</em></h2><p className="type-body mt-ds-lg max-w-sm text-muted-foreground">Layer it with pieces you love, and make it entirely your own. Here’s what to know as you plan.</p></div>
      <div>
        <details open className="border-b border-border pb-ds-lg"><summary className="type-label flex min-h-11 cursor-pointer list-none items-center justify-between gap-ds-md">Dimensions & rental details <Plus size={16} strokeWidth={1} aria-hidden="true" /></summary><p className="type-body mt-ds-md text-muted-foreground">{product.dimensions || "Dimensions have not been provided. Ask Gardenia to confirm this piece’s measurements before planning your layout."}</p><p className="type-body mt-ds-md text-muted-foreground">Confirm final dimensions and quantities with the studio before completing your event design.</p></details>
        <details className="border-b border-border py-ds-lg"><summary className="type-label flex min-h-11 cursor-pointer list-none items-center justify-between gap-ds-md">What is included? <Plus size={16} strokeWidth={1} /></summary><p className="type-body mt-ds-md text-muted-foreground">{product.description}</p><p className="type-body mt-ds-md text-muted-foreground">Gallery imagery may show additional florals, candles, linens and styling. Only the named rental is included; additional pieces belong on their own quote lines.</p></details>
        <details className="border-b border-border py-ds-lg"><summary className="type-label flex min-h-11 cursor-pointer list-none items-center justify-between gap-ds-md">Delivery, pickup & reserving your date <Plus size={16} strokeWidth={1} /></summary><p className="type-body mt-ds-md text-muted-foreground">Build and download an estimate at any time. The studio confirms inventory, delivery eligibility within 25 miles, pickup suitability, setup needs and return timing before booking. An estimate does not hold a date or reserve stock.</p><Link to="/contact" className="type-caption mt-ds-md inline-flex min-h-11 items-center gap-ds-lg underline">Ask the studio a question <ArrowUpRight size={15} /></Link></details>
      </div>
    </div>
  </section>;
}

export function RelatedRentals({ product }: { product: Product }) {
  const { products, rate } = useRentals();
  const { active, scoreMetadata } = useBrowserJepa();
  const [brief, setBrief] = useState("");
  const [direction, setDirection] = useState("");
  const related = useMemo(() => {
    const query = direction || `${product.name} ${product.category} ${product.description}`;
    const words = new Set(query.toLowerCase().match(/[a-z]{3,}/g) ?? []);
    return products.filter(item => item.active && item.id !== product.id).map(item => {
      const metadata = `${item.name} ${item.category} ${item.description} ${item.dimensions}`;
      const learned = active ? scoreMetadata(query, metadata) : null;
      const overlap = [...new Set(metadata.toLowerCase().match(/[a-z]{3,}/g) ?? [])].filter(word => words.has(word)).length;
      return { item, score: learned ?? overlap + Number(item.category === product.category) * 2 };
    }).sort((a, b) => b.score - a.score || a.item.name.localeCompare(b.item.name)).slice(0, 4);
  }, [products, product, direction, active, scoreMetadata]);
  return <section aria-labelledby="related-heading" className="border-y border-border bg-secondary py-ds-2xl lg:py-ds-3xl"><div className="editorial-shell grid items-start gap-ds-xl lg:grid-cols-[0.9fr_1.1fr] lg:gap-ds-2xl">
    <div>
      <p className="type-caption mb-ds-lg flex items-center gap-ds-sm text-muted-foreground"><Sparkles size={16} aria-hidden="true" />JEPA · PROTOTYPE GUIDANCE</p>
      <h2 id="related-heading" className="type-heading">A little direction.<br /><em>A setting of your own.</em></h2>
      <p className="type-body mt-ds-lg max-w-lg text-muted-foreground">Start with this piece, then explore other rentals with related details. Share the mood you have in mind to refine the starting point.</p>
      <form onSubmit={event => { event.preventDefault(); setDirection(brief.trim()); }} className="mt-ds-xl">
        <div className="ds-field"><label htmlFor="rental-pairing-brief" className="ds-field-label">What are you imagining?</label><textarea id="rental-pairing-brief" value={brief} onChange={event => setBrief(event.target.value)} maxLength={600} rows={3} placeholder="An intimate garden dinner, soft ivory and candlelight…" className="ds-input w-full resize-y bg-background" /></div>
        <div className="mt-ds-md flex flex-wrap items-center gap-ds-md"><button type="submit" className="ds-button ds-button-primary gap-ds-sm">Find a starting point<ArrowRight size={16} aria-hidden="true" /></button>{direction && <button type="button" onClick={() => { setBrief(""); setDirection(""); }} className="type-label min-h-12 underline underline-offset-4">Reset direction</button>}</div>
      </form>
      <p className="type-caption mt-ds-lg max-w-lg text-muted-foreground">{active ? "Experimental local JEPA metadata ranking is active. It compares descriptions, not images; suggestions are not design approval or an availability check." : "Text-matched suggestions · The learned JEPA model is not active. This is prototype planning guidance, not image analysis or an availability check."}</p>
      <Link to="/request-quote" className="type-label mt-ds-md inline-flex min-h-12 items-center gap-ds-sm underline underline-offset-4">Share an inspiration board with the studio<ArrowUpRight size={16} aria-hidden="true" /></Link>
    </div>
    <div>
      <div className="flex flex-wrap items-center justify-between gap-ds-md border-b border-border pb-ds-md"><h3 className="type-label">Pieces to consider</h3><p className="type-caption text-muted-foreground">Rented separately · Date pricing applies</p></div>
      <p role="status" className="sr-only">{`${related.length} suggestions${direction ? ` for ${direction}` : ` related to ${product.name}`}`}</p>
      {related.length ? <ol className="divide-y divide-border">{related.map(({ item }, index) => <li key={item.id} className={item.className ?? "rental-pairing-row"}>
        <article className="grid grid-cols-[auto_minmax(0,1fr)] gap-ds-lg py-ds-xl"><span className="type-caption pt-ds-xs tabular-nums text-muted-foreground">{String(index + 1).padStart(2, "0")}</span><div className="min-w-0"><p className="type-caption text-muted-foreground">{item.category}</p><h4 className="type-body mt-ds-xs font-bold"><Link to={`/rentals/${item.id}`} className="underline-offset-4 hover:underline">{item.name}</Link></h4>{item.description && <p className="type-body mt-ds-sm line-clamp-2 text-muted-foreground">{item.description}</p>}<div className="mt-ds-md flex flex-wrap items-center justify-between gap-ds-md"><p className="type-body tabular-nums">{item.priceOnRequest ? "Price on request" : `${rentalPriceLabel(item, rate(item))} / ${item.unitLabel || "piece"} · event day`}</p><Link to={`/rentals/${item.id}`} className="type-label inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4">View piece<ArrowUpRight size={15} aria-hidden="true" /></Link></div></div></article>
      </li>)}</ol> : <p className="type-body py-ds-xl text-muted-foreground">There aren’t other published rentals to suggest yet. Share your inspiration board and the studio can help you plan the rest.</p>}
      <Link to="/rentals#rental-collection" className="type-label mt-ds-md inline-flex min-h-12 items-center gap-ds-sm underline underline-offset-4">Explore the full collection<ArrowRight size={16} aria-hidden="true" /></Link>
    </div>
  </div></section>;
}
