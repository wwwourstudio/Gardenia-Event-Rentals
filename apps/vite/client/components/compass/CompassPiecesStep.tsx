import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, ChevronLeft, ChevronRight, Plus, RotateCcw, X } from "lucide-react";
import { useGardeniaEdit } from "../../lib/gardenia-edit";
import { money, useRentals } from "../../lib/rental-store";
import { allowsRecommendation } from "../../lib/recommendation-policy";

export function CompassPiecesStep({ chooseDate }: { chooseDate: () => void }) {
  const { matches, validDate, dismissed, dismiss, restore, recommendationPreferences } = useGardeniaEdit();
  const { products, cart, eventDate, available, addToCart, rate } = useRentals();
  const [page, setPage] = useState(0);
  const [message, setMessage] = useState("");
  const eligible = products.filter(product => product.active && Number.isFinite(product.price) && product.price >= 0 && Number.isSafeInteger(product.stock) && product.stock > 0 && !cart.some(line => line.productId === product.id) && !dismissed.includes(product.id) && allowsRecommendation(product, recommendationPreferences, eventDate, validDate, validDate ? available(product.id) : undefined));
  const ranked = matches.filter(match => eligible.some(product => product.id === match.product.id));
  const fallback = eligible.filter(product => !ranked.some(match => match.product.id === product.id)).map(product => ({ product, reasons: ["From the published collection; no strong mood match yet."], className: product.className || "" }));
  const suggestions = [...ranked, ...fallback].slice(0, 6);
  const index = Math.min(page, Math.max(0, suggestions.length - 1));
  const match = suggestions[index];
  const remaining = match && validDate ? available(match.product.id) : 0;
  return <section aria-labelledby="compass-step-title">
    <span className="type-caption text-muted-foreground">04 / YOUR COLLECTION</span>
    <h3 id="compass-step-title" tabIndex={-1} className="compass-step-title type-heading mt-ds-sm">A considered little edit.</h3>
    {match ? <>
      <div className="mt-ds-md flex items-center justify-between gap-ds-sm">
        <div className="flex flex-wrap items-center gap-x-ds-md"><span className="type-caption text-muted-foreground" aria-live="polite">{`Suggestion ${index + 1} of ${suggestions.length}`}</span><Link to="/rentals" className="type-caption inline-flex min-h-11 items-center gap-ds-xs underline underline-offset-4">Full collection<ArrowUpRight size={14} aria-hidden="true" /></Link></div>
        <div className="flex gap-ds-sm"><button type="button" aria-label="Previous rental suggestion" disabled={index === 0} onClick={() => setPage(index - 1)} className="ds-button ds-button-secondary size-11 p-ds-sm"><ChevronLeft size={18} aria-hidden="true" /></button><button type="button" aria-label="Next rental suggestion" disabled={index >= suggestions.length - 1} onClick={() => setPage(index + 1)} className="ds-button ds-button-secondary size-11 p-ds-sm"><ChevronRight size={18} aria-hidden="true" /></button></div>
      </div>
      <article key={match.product.id} className={`compass-piece-card mt-ds-sm flex min-w-0 items-center gap-ds-lg border-y border-border py-ds-md ${match.className}`}>
        <Link to={`/rentals/${encodeURIComponent(match.product.id)}`} aria-label={`View full details for ${match.product.name}`} className="compass-piece-image block shrink-0 overflow-hidden bg-secondary"><img src={match.product.image} alt={match.product.name} className="h-full w-full object-cover" onError={event => { event.currentTarget.hidden = true; }} /></Link>
        <div className="min-w-0 flex-1">
          <span className="type-caption text-muted-foreground">{match.product.category}</span>
          <h4 className="type-label mt-ds-xs"><Link to={`/rentals/${encodeURIComponent(match.product.id)}`} className="underline-offset-4 hover:underline">{match.product.name}</Link></h4>
          <p className="type-body mt-ds-sm">{`${money(rate(match.product))} / rental unit`}</p>
          <p className="type-caption mt-ds-sm text-muted-foreground">{match.reasons[0]}</p>
        </div>
      </article>
      <p className="type-caption mt-ds-sm text-muted-foreground">{!validDate ? "Select a date · availability unchecked" : remaining > 0 ? `${remaining} in local calendar · studio confirmation needed` : "Unavailable in the local calendar"}</p>
      <div className="mt-ds-sm flex flex-wrap items-center gap-ds-sm">
        {!validDate ? <button type="button" onClick={chooseDate} className="ds-button ds-button-secondary min-h-12">Select date to add</button> : <button type="button" disabled={remaining < 1} onClick={() => { const name = match.product.name; if (addToCart(match.product.id, 1)) { setMessage(`${name} added to your quote. Nothing is reserved.`); setPage(0); } else setMessage("Could not add this piece. Review your date and local stock; your quote is unchanged."); }} className="ds-button ds-button-secondary min-h-12"><Plus size={15} aria-hidden="true" />Add one to quote</button>}
        <button type="button" onClick={() => { dismiss(match.product.id); setPage(0); setMessage("Suggestion hidden. Your quote is unchanged."); }} className="ds-button min-h-12" aria-label={`Hide suggestion: ${match.product.name}`}><X size={16} aria-hidden="true" /><span>Hide</span></button>
        {dismissed.length > 0 && <button type="button" onClick={() => { restore(); setPage(0); setMessage("Hidden suggestions restored."); }} className="type-caption inline-flex min-h-11 items-center gap-ds-xs underline"><RotateCcw size={14} aria-hidden="true" />Restore hidden</button>}
      </div>
    </> : <div className="mt-ds-xl border border-border bg-secondary/40 p-ds-lg"><h4 className="type-label">{products.some(product => product.active) ? "You’ve reached the end of this edit." : "Let’s begin with a conversation."}</h4><p className="type-body mt-ds-sm text-muted-foreground">{products.some(product => product.active) ? "Try another mood, adjust preferences in the planning tools, or browse the full collection." : "No rental pieces are published in this browser’s catalog. Keep shaping your brief; the studio can help with the collection."}</p><Link to={products.some(product => product.active) ? "/rentals" : "/contact"} className="type-label mt-ds-md inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4">{products.some(product => product.active) ? "Browse all rentals" : "Talk with Gardenia"}<ArrowUpRight size={15} aria-hidden="true" /></Link></div>}
    {!match && dismissed.length > 0 && <button type="button" onClick={() => { restore(); setPage(0); setMessage("Hidden suggestions restored."); }} className="type-caption mt-ds-sm inline-flex min-h-11 items-center gap-ds-sm underline"><RotateCcw size={14} aria-hidden="true" />Restore hidden suggestions</button>}
    <p role="status" className="type-caption mt-ds-sm text-accent-foreground">{message}</p>
  </section>;
}
