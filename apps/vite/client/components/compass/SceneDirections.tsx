import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Check, Plus, RotateCcw, X } from "lucide-react";
import { useGardeniaEdit } from "../../lib/gardenia-edit";
import { editMoods, matchRentalPieces, moodFromText } from "../../lib/gardenia-matching";
import { galleryCover, useGallery } from "../../lib/gallery-store";
import { useJournal } from "../../lib/journal-store";
import { money, useRentals } from "../../lib/rental-store";
import { useCompass } from "./CompassProvider";
import { allowsRecommendation } from "../../lib/recommendation-policy";
import { useCompassSourcePath } from "./useCompassSourcePath";

export function SceneDirections() {
  const pathname = useCompassSourcePath();
  const { mood, chooseMood, chooseAlbum, matches, galleries, validDate, image, sourceAlbum, dismiss, dismissed, restore, ideas, recommendationPreferences, scoreDirection } = useGardeniaEdit();
  const { products, cart, eventPlan, eventDate, address, available, addToCart, rate } = useRentals();
  const { entries, loading, error } = useGallery();
  const { publicPosts } = useJournal();
  const { setView } = useCompass();
  const [mode, setMode] = useState<"companions" | "alternatives">("companions");
  const [message, setMessage] = useState("");
  const reference = pathname.startsWith("/rentals/") ? products.find(product => product.id === decodeURIComponent(pathname.split("/")[2])) : undefined;
  const virtualCart = reference && !cart.some(line => line.productId === reference.id) ? [...cart, { productId: reference.id, quantity: 1 }] : cart;
  const pool = products.filter(product => product.active && Number.isFinite(product.price) && product.price >= 0 && Number.isSafeInteger(product.stock) && product.stock > 0 && allowsRecommendation(product, recommendationPreferences, eventDate, validDate, validDate ? available(product.id) : undefined) && (mode !== "alternatives" || !reference || product.category === reference.category));
  const ranked = reference ? matchRentalPieces({ products: pool, cart: virtualCart, plan: eventPlan, venue: address, mood, palette: image?.palette.direction, sourceText: ideas.map(idea => idea.text).join(" "), sourceLabel: "Shares design details with your saved ideas.", dismissed, hasDate: validDate, available, preferences: recommendationPreferences, eventDate, learnedSimilarity: scoreDirection }) : matches.filter(match => pool.some(product => product.id === match.product.id));
  const fallback = pool.filter(product => !virtualCart.some(line => line.productId === product.id) && !dismissed.includes(product.id) && !ranked.some(match => match.product.id === product.id)).map(product => ({ product, reasons: [mode === "alternatives" ? "Same catalog category. Compare dimensions and suitability with the studio." : "A published catalog piece; no strong mood match yet."], remaining: validDate ? available(product.id) : null, className: product.className || "" }));
  const suggestions = [...ranked, ...fallback].slice(0, 3);
  const articleSlug = pathname.startsWith("/journal/") ? decodeURIComponent(pathname.split("/")[2]) : "";
  const article = publicPosts.find(post => post.published?.slug === articleSlug)?.published;
  const storyTerms = article ? `${article.title} ${article.tags.join(" ")}`.toLowerCase().split(/[^a-z]+/).filter(term => term.length > 4) : [];
  const stories = publicPosts.filter(post => post.published && post.published.slug !== articleSlug).map(post => {
    const content = post.published!;
    const text = `${content.title} ${content.excerpt} ${content.tags.join(" ")}`.toLowerCase();
    const topic = storyTerms.some(term => text.includes(term));
    const score = editMoods[mood].terms.filter(term => text.includes(term)).length + (topic ? 3 : 0);
    return { post, content, score, topic, className: "compass-story" };
  }).sort((a, b) => b.score - a.score).slice(0, 2);
  const needDate = () => { setView("prepare"); requestAnimationFrame(() => document.getElementById("compass-plan-date")?.focus()); };
  return <div className="space-y-ds-xl">
    <div>
      <span className="type-caption text-muted-foreground">01 / YOUR DIRECTION</span>
      <h3 className="type-heading mt-ds-sm text-balance">Follow the feeling.</h3>
      <p className="type-body mt-ds-sm max-w-2xl text-muted-foreground">Choose a mood. Suggestions adapt across Gardenia, using your existing event plan.</p>
      <div className="mt-ds-lg grid grid-cols-2 gap-ds-sm lg:grid-cols-4" aria-label="Event mood">
        <button type="button" onClick={() => chooseMood("romantic")} aria-pressed={mood === "romantic"} className="type-label min-h-12 border border-border bg-background px-ds-md py-ds-sm text-foreground hover:bg-secondary aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground">Timeless romance</button>
        <button type="button" onClick={() => chooseMood("garden")} aria-pressed={mood === "garden"} className="type-label min-h-12 border border-border bg-background px-ds-md py-ds-sm text-foreground hover:bg-secondary aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground">Garden poetry</button>
        <button type="button" onClick={() => chooseMood("sculptural")} aria-pressed={mood === "sculptural"} className="type-label min-h-12 border border-border bg-background px-ds-md py-ds-sm text-foreground hover:bg-secondary aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground">Sculpted simplicity</button>
        <button type="button" onClick={() => chooseMood("candlelit")} aria-pressed={mood === "candlelit"} className="type-label min-h-12 border border-border bg-background px-ds-md py-ds-sm text-foreground hover:bg-secondary aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground">Candlelit intimacy</button>
      </div>
      {article && <button type="button" onClick={() => { chooseMood(moodFromText(`${article.title} ${article.excerpt} ${article.tags.join(" ")}`)); setMessage("Direction chosen from this story’s descriptive text, not its photographs."); }} className="type-label mt-ds-sm inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4">Use this story’s direction<ArrowUpRight size={15} aria-hidden="true" /></button>}
      {(image || sourceAlbum) && <p className="type-body mt-ds-md border-l border-border pl-ds-md text-muted-foreground">{sourceAlbum ? `Drawing on ${sourceAlbum.title}, your chosen inspiration collection.` : `Also considering the ${image?.palette.direction} color palette from your uploaded inspiration.`}</p>}
    </div>
    <section aria-labelledby="compass-pieces">
      <div className="mb-ds-lg flex flex-wrap items-center justify-between gap-ds-md"><h4 id="compass-pieces" className="type-label">{reference ? `Considered alongside ${reference.name}` : "Considered for your celebration"}</h4><Link to="/rentals" className="type-caption inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4">Full collection<ArrowUpRight size={14} aria-hidden="true" /></Link></div>
      {reference && <div className="mb-ds-lg flex gap-ds-sm"><button type="button" aria-pressed={mode === "companions"} onClick={() => setMode("companions")} className="ds-button ds-button-secondary min-h-11 aria-pressed:bg-accent">Companions</button><button type="button" aria-pressed={mode === "alternatives"} onClick={() => setMode("alternatives")} className="ds-button ds-button-secondary min-h-11 aria-pressed:bg-accent">Same-category alternatives</button></div>}
      {suggestions.length ? <div className="grid gap-ds-lg sm:grid-cols-2 xl:grid-cols-3">
        {suggestions.map((match, index) => <article key={match.product.id} className={`min-w-0 border-b border-border pb-ds-lg ${match.className}`}>
          <div className="relative aspect-[4/3] overflow-hidden bg-secondary"><Link to={`/rentals/${encodeURIComponent(match.product.id)}`} aria-label={`View ${match.product.name}`} className="block h-full"><img src={match.product.image} alt={match.product.name} loading="lazy" className="h-full w-full object-cover" onError={event => { event.currentTarget.hidden = true; }} /></Link><button type="button" onClick={() => { dismiss(match.product.id); setMessage("Suggestion hidden. Your quote is unchanged."); }} aria-label={`Hide suggestion: ${match.product.name}`} className="absolute right-ds-sm top-ds-sm flex size-11 items-center justify-center border border-border bg-background text-foreground"><X size={16} aria-hidden="true" /></button></div>
          <span className="type-caption mt-ds-md block text-muted-foreground">{match.product.category}</span>
          <h5 className="type-label mt-ds-xs"><Link to={`/rentals/${encodeURIComponent(match.product.id)}`} className="underline-offset-4 hover:underline">{match.product.name}</Link></h5>
          <p className="type-body mt-ds-sm">{`${money(rate(match.product))} / rental unit`}</p>
          <p className="type-body mt-ds-sm text-muted-foreground">{match.reasons[0]}</p>
          <span className="type-caption mt-ds-md inline-flex items-center gap-ds-xs text-muted-foreground">{!validDate ? "Select dates · availability unchecked" : match.remaining === 0 ? "Unavailable in the local calendar" : `${match.remaining} in local calendar · studio confirmation required`}</span>
          {!validDate ? <button type="button" onClick={needDate} className="ds-button ds-button-secondary mt-ds-md min-h-11 w-full">Select dates</button> : <button type="button" disabled={!match.remaining} onClick={() => { if (addToCart(match.product.id, 1)) setMessage(`${match.product.name} added to your existing quote.`); else setMessage("This piece could not be added. Review your date and remaining stock."); }} className="ds-button ds-button-secondary mt-ds-md min-h-11 w-full"><Plus size={15} aria-hidden="true" />Add one to quote</button>}
        </article>)}
      </div> : <div className="border border-border bg-secondary/50 p-ds-lg"><h5 className="type-label">{products.some(product => product.active) ? "No further matching pieces to show." : "Your direction is ready for a studio conversation."}</h5><p className="type-body mt-ds-sm text-muted-foreground">{products.some(product => product.active) ? "Try another mood, restore hidden suggestions, or browse the full collection." : "There are no published rental pieces in this browser’s catalog. We won’t invent inventory or prices from portfolio photographs."}</p><Link to="/contact" className="ds-button ds-button-secondary mt-ds-md min-h-11">Talk with Gardenia<ArrowUpRight size={15} aria-hidden="true" /></Link></div>}
      <div className="mt-ds-md flex flex-wrap items-center justify-between gap-ds-sm"><p className="type-body text-muted-foreground">Suggestions are optional. Quantities, suitability, and reservations need studio review.</p>{dismissed.length > 0 && <button type="button" onClick={restore} className="type-caption inline-flex min-h-11 items-center gap-ds-sm underline"><RotateCcw size={14} aria-hidden="true" />Restore hidden pieces</button>}</div>
      <p role="status" aria-live="polite" className="type-body mt-ds-sm flex items-center gap-ds-sm text-accent-foreground">{message && <Check size={16} className="shrink-0" aria-hidden="true" />}{message}</p>
    </section>
    <section aria-labelledby="compass-gallery-title" className="border-t border-border pt-ds-xl">
      <div className="mb-ds-lg flex items-center justify-between gap-ds-md"><h4 id="compass-gallery-title" className="type-label">An atmosphere to borrow</h4><Link to="/gallery" className="type-caption inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4">View galleries<ArrowUpRight size={14} aria-hidden="true" /></Link></div>
      {loading ? <p className="type-body text-muted-foreground" role="status">Opening the portfolio…</p> : error ? <p className="type-body text-destructive" role="alert">The portfolio could not be loaded. You can still plan your event and browse published rentals.</p> : !galleries.length ? <p className="type-body text-muted-foreground">No public collections are available yet.</p> : <div className="grid gap-ds-lg sm:grid-cols-2">{galleries.slice(0, 2).map((match, index) => { const cover = galleryCover(match.album, entries, true); return <article key={match.album.id} className={`min-w-0 ${match.className}`}><Link to={`/gallery/${encodeURIComponent(match.album.id)}`} className="block aspect-[2/1] overflow-hidden bg-secondary" aria-label={`View ${match.album.title}`}>{cover && <img src={cover.image} alt={cover.alt} className="h-full w-full object-cover" loading="lazy" onError={event => { event.currentTarget.hidden = true; }} />}</Link><div className="mt-ds-md flex flex-wrap items-center justify-between gap-ds-sm"><div><h5 className="type-label">{match.album.title}</h5><span className="type-caption mt-ds-xs block text-muted-foreground">{match.reason}</span></div><button type="button" onClick={() => { chooseAlbum(match.album.id); setMessage(`Your direction now draws on ${match.album.title}.`); }} aria-pressed={sourceAlbum?.id === match.album.id} className="ds-button ds-button-secondary min-h-11 aria-pressed:bg-accent">{sourceAlbum?.id === match.album.id ? "In your direction" : "Use this mood"}</button></div></article>; })}</div>}
    </section>
    {stories.length > 0 && <section aria-labelledby="compass-stories-title" className="border-t border-border pt-ds-xl"><h4 id="compass-stories-title" className="type-label">A little more to imagine</h4><div className="mt-ds-md grid gap-ds-lg sm:grid-cols-2">{stories.map((story, index) => <Link key={story.post.id} to={`/journal/${story.content.slug}`} className={`flex items-start justify-between gap-ds-md border-b border-border py-ds-md hover:bg-secondary/50 ${story.className}`}><div><span className="type-caption text-muted-foreground">{story.topic ? "A related story" : story.score ? "In your chosen mood" : "From the Gardenia Journal"}</span><h5 className="type-label mt-ds-sm">{story.content.title}</h5></div><ArrowUpRight size={17} className="shrink-0" aria-hidden="true" /></Link>)}</div></section>}
  </div>;
}
