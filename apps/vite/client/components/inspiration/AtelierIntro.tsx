import { ArrowDown, ArrowUpRight, Bookmark } from "lucide-react";
import { useGardeniaEdit } from "../../lib/gardenia-edit";
import { assetPath } from "../../lib/assets";

export function AtelierIntro({ onReviewSaved }: { onReviewSaved: () => void }) {
  const { ideas } = useGardeniaEdit();
  return <header className="editorial-shell py-ds-2xl">
    <div className="grid items-center gap-ds-xl lg:grid-cols-12 lg:gap-ds-2xl">
      <div className="min-w-0 lg:col-span-6">
        <p className="type-label text-muted-foreground">THE GARDENIA ATELIER</p>
        <h1 className="type-display public-hero-title mt-ds-md">An event,<br /><em>entirely yours.</em></h1>
        <p className="type-body mt-ds-lg max-w-xl text-muted-foreground">Choose a mood. Gather flowers and rental ideas. Share your brief with Gardenia.</p>
        <div className="mt-ds-xl flex flex-wrap items-center gap-ds-lg">
          <a href="#edit-mood-heading" className="ds-button ds-button-primary gap-ds-md">Start my board<ArrowDown size={16} aria-hidden="true" /></a>
          <button type="button" onClick={onReviewSaved} className="type-label inline-flex min-h-12 items-center gap-ds-sm underline underline-offset-4"><Bookmark size={16} aria-hidden="true" /><span>{`Saved ideas (${ideas.length})`}</span><ArrowUpRight size={15} aria-hidden="true" /></button>
        </div>
        <p className="type-caption mt-ds-md text-muted-foreground">No account needed. No booking or payment required.</p>
      </div>
      <figure className="atelier-hero-figure min-w-0 lg:col-span-6">
        <div className="aspect-[4/5] overflow-hidden bg-secondary">
          <img src={assetPath("mercury-stock/adobe-stock-567391722-4d436cf955d1.jpg")} alt="Flowers, glassware and candlelight layered across an elegant reception table" {...({ fetchpriority: "high" } as Record<string, string>)} className="h-full w-full object-cover" onError={event => { event.currentTarget.hidden = true; }} />
        </div>
        <figcaption className="type-caption mt-ds-sm text-muted-foreground">Inspiration, not a fixed package.</figcaption>
      </figure>
    </div>
    <nav aria-label="Your Atelier workspace" className="mt-ds-2xl border-y border-border">
      <ol className="grid sm:grid-cols-3">
        <li className="border-b border-border sm:border-b-0 sm:border-r"><a href="#edit-mood-heading" className="flex h-full items-center gap-ds-md py-ds-md sm:pr-ds-lg"><span className="type-heading text-muted-foreground">01</span><span className="type-label">Describe your celebration</span><ArrowDown size={16} aria-hidden="true" className="ml-auto shrink-0" /></a></li>
        <li className="border-b border-border sm:border-b-0 sm:border-r"><a href="#atelier-design-board" className="flex h-full items-center gap-ds-md py-ds-md sm:px-ds-lg"><span className="type-heading text-muted-foreground">02</span><span className="type-label">Create & save a design board</span><ArrowDown size={16} aria-hidden="true" className="ml-auto shrink-0" /></a></li>
        <li><a href="#saved-inspiration" className="flex h-full items-center gap-ds-md py-ds-md sm:pl-ds-lg"><span className="type-heading text-muted-foreground">03</span><span className="type-label">Review your event brief</span><ArrowDown size={16} aria-hidden="true" className="ml-auto shrink-0" /></a></li>
      </ol>
    </nav>
  </header>;
}
