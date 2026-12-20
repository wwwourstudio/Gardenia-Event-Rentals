import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight, Check, CircleHelp, Network, ThumbsUp, X } from "lucide-react";
import { useGardeniaEdit } from "../../lib/gardenia-edit";
import { displayDate, money, useRentals } from "../../lib/rental-store";
import { editMoods } from "../../lib/gardenia-matching";
import type { CompassView } from "../../lib/compass";
import { useCompass } from "./CompassProvider";
import { usePathway } from "./usePathway";
import { PathwayPreferences } from "./PathwayPreferences";
import { useCompassSourcePath } from "./useCompassSourcePath";

export function PathwayWorkbench() {
  const pathname = useCompassSourcePath();
  const { action, state } = usePathway();
  const { setView } = useCompass();
  const { eventDate, rate, products } = useRentals();
  const { mood, matches, reactToRecommendation, recommendationPreferences, guidanceNotice, venueRules } = useGardeniaEdit();
  const knownVenueRules = Object.values(venueRules).filter(value => value !== "unknown").length;
  const openTool = (view: CompassView) => {
    setView(view);
    if (view === "prepare" && !state.hasDate && !state.conflicts) requestAnimationFrame(() => document.getElementById("compass-plan-date")?.focus());
  };
  const hideSuggestion = (id: string, category: string) => {
    reactToRecommendation(id, category, "not-for-me", pathname);
    requestAnimationFrame(() => document.getElementById("pathway-connections-title")?.focus({ preventScroll: true }));
  };
  return <div className="space-y-ds-xl">
    <header>
      <span className="type-caption inline-flex items-center gap-ds-sm text-muted-foreground"><Network size={17} aria-hidden="true" />YOUR PATHWAY / CONTEXT INTO POSSIBILITY</span>
      <h3 className="type-heading mt-ds-md text-balance">A little foresight.<br /><em>A clearer next step.</em></h3>
      <p className="type-body mt-ds-md max-w-3xl text-pretty text-muted-foreground">Not another to-do list. A considered connection between where you are, what you have shared, and what would help next.</p>
    </header>
    <dl className="grid grid-cols-2 gap-ds-lg border-y border-border py-ds-lg lg:grid-cols-4">
      <div><dt className="type-caption text-muted-foreground">01 / Direction</dt><dd className="type-label mt-ds-sm">{state.hasMood ? editMoods[mood].title : "Romance · starting suggestion"}</dd></div>
      <div><dt className="type-caption text-muted-foreground">02 / Event date</dt><dd className="type-label mt-ds-sm">{state.hasDate ? displayDate(eventDate) : "Not yet selected"}</dd></div>
      <div><dt className="type-caption text-muted-foreground">03 / The collection</dt><dd className="type-label mt-ds-sm">{`${state.selected} selected · ${state.ideas} saved references`}</dd></div>
      <div><dt className="type-caption text-muted-foreground">04 / Venue context</dt><dd className="type-label mt-ds-sm">{`${state.hasVenue ? "Location noted" : "Location unknown"} · ${knownVenueRules}/3 venue notes`}</dd></div>
    </dl>
    <div className="grid items-start gap-ds-xl lg:grid-cols-12">
      <div className="min-w-0 space-y-ds-xl lg:col-span-7">
        <section className="bg-primary p-ds-lg text-primary-foreground lg:p-ds-xl" aria-labelledby="pathway-action-title">
          <span className="type-caption flex items-center gap-ds-sm text-primary-foreground/70"><ArrowUpRight size={17} aria-hidden="true" />A CONSIDERED NEXT MOVE</span>
          <h4 id="pathway-action-title" className="type-heading mt-ds-lg text-balance">{action.title}</h4>
          <p className="type-body mt-ds-lg max-w-2xl text-primary-foreground/80">{action.detail}</p>
          {action.to ? <Link to={action.to} className="ds-button ds-button-secondary mt-ds-xl min-h-12 gap-ds-md">{action.label}<ArrowRight size={17} aria-hidden="true" /></Link> : <button type="button" onClick={() => openTool(action.view || "context")} className="ds-button ds-button-secondary mt-ds-xl min-h-12 gap-ds-md">{action.label}<ArrowRight size={17} aria-hidden="true" /></button>}
          <details className="mt-ds-xl border-t border-primary-foreground/25 pt-ds-md"><summary className="type-label min-h-11 cursor-pointer py-ds-sm">Why this next step?</summary><p className="type-body mt-ds-sm text-primary-foreground/80">{action.reason}</p><p className="type-body mt-ds-md text-primary-foreground/80">Rule-based guidance using this page and your explicit plan. Not a prediction of your behavior or a trained JEPA model.</p></details>
        </section>
        {state.conflicts > 0 && <p role="status" className="type-body border-l border-destructive bg-destructive/5 p-ds-lg text-destructive">Your selection needs review. Guidance never replaces pieces, changes quantities, or reserves stock.</p>}
        <section aria-labelledby="pathway-facts-title">
          <h4 id="pathway-facts-title" className="type-label">What is known. What still needs a conversation.</h4>
          <ul className="mt-ds-md divide-y divide-border">
            <li className="flex items-start gap-ds-md py-ds-md"><Check size={18} className="mt-ds-xs shrink-0" aria-hidden="true" /><p className="type-body text-muted-foreground">Only published catalog details and your explicit choices inform this guidance.</p></li>
            <li className="flex items-start gap-ds-md py-ds-md"><CircleHelp size={18} className="mt-ds-xs shrink-0" aria-hidden="true" /><p className="type-body text-muted-foreground">Venue suitability, delivery eligibility, installation, and final availability need studio confirmation.</p></li>
          </ul>
          <div className="mt-ds-md flex flex-wrap gap-ds-md"><button type="button" onClick={() => setView("context")} className="type-label inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4">Check the setting<ArrowUpRight size={15} aria-hidden="true" /></button><button type="button" onClick={() => setView("simulate")} className="type-label inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4">Rehearse another possibility<ArrowUpRight size={15} aria-hidden="true" /></button></div>
        </section>
      </div>
      <div className="min-w-0 lg:col-span-5"><PathwayPreferences /></div>
    </div>
    <section aria-labelledby="pathway-connections-title" className="border-t border-border pt-ds-xl">
      <div className="flex flex-wrap items-end justify-between gap-ds-lg"><div><span className="type-caption text-muted-foreground">YOUR CHOICES, MADE VISIBLE</span><h3 id="pathway-connections-title" tabIndex={-1} className="type-heading mt-ds-sm focus-visible:outline-2 focus-visible:outline-ring">A few considered connections.</h3></div><Link to="/rentals" className="type-label inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4">The full collection<ArrowUpRight size={16} aria-hidden="true" /></Link></div>
      <p className="type-body mt-ds-md max-w-3xl text-muted-foreground">“More like this” gives a category more weight. “Not for me” hides that piece from suggestions in this tab. Neither changes your quote.</p>
      {recommendationPreferences.maximumUnitPrice !== "" && <p className="type-body mt-ds-md text-muted-foreground">{`Suggestion ceiling: ${money(Number(recommendationPreferences.maximumUnitPrice))} per piece · ${state.hasDate ? "date-specific rental rates" : "base rental rates until a date is selected"}`}</p>}
      <div className="mt-ds-xl grid gap-ds-xl lg:grid-cols-3">
        {matches.slice(0, 3).map((match, index) => <article key={match.product.id} className={`min-w-0 border-t border-border pt-ds-lg ${match.className}`}>
          <Link to={`/rentals/${encodeURIComponent(match.product.id)}`} className="block aspect-[4/3] overflow-hidden bg-muted" aria-label={`View ${match.product.name}`}><img src={match.product.image} alt={match.product.name} className="h-full w-full object-cover" loading="lazy" onError={event => { event.currentTarget.hidden = true; }} /></Link>
          <span className="type-caption mt-ds-md block text-muted-foreground">{match.product.category}</span>
          <h4 className="type-label mt-ds-sm"><Link to={`/rentals/${encodeURIComponent(match.product.id)}`} className="underline-offset-4 hover:underline">{match.product.name}</Link></h4>
          <p className="type-body mt-ds-sm">{`${money(state.hasDate ? rate(match.product) : match.product.price)} per piece`}</p>
          <p className="type-body mt-ds-md text-muted-foreground">{match.reasons[0]}</p>
          <span className="type-label mt-ds-md block text-muted-foreground">{match.remaining === null ? "Select dates · availability unknown" : match.remaining > 0 ? `${match.remaining} locally available · studio to confirm` : "Unavailable locally for this date"}</span>
          <div className="mt-ds-md flex flex-wrap gap-ds-sm"><button type="button" aria-label={`Show more from ${match.product.category}`} disabled={recommendationPreferences.preferredCategories.includes(match.product.category)} onClick={() => reactToRecommendation(match.product.id, match.product.category, "more-like-this", pathname)} className="type-label inline-flex min-h-11 items-center gap-ds-sm border border-border px-ds-md hover:bg-secondary disabled:opacity-50"><ThumbsUp size={15} aria-hidden="true" />More like this</button><button type="button" aria-label={`Hide ${match.product.name} from suggestions`} onClick={() => hideSuggestion(match.product.id, match.product.category)} className="type-label inline-flex min-h-11 items-center gap-ds-sm px-ds-sm underline underline-offset-4"><X size={15} aria-hidden="true" />Not for me</button></div>
        </article>)}
      </div>
      {matches.length === 0 && <div className="mt-ds-lg border border-border bg-secondary/40 p-ds-lg"><p className="type-body text-muted-foreground">{products.some(product => product.active) ? "No published pieces match this combination yet. Broaden your preferences above or browse the complete collection; nothing in your quote has changed." : "The studio has not published rental pieces yet. Explore the galleries for inspiration or ask the studio about your occasion."}</p><Link to={products.some(product => product.active) ? "/rentals" : "/contact"} className="type-label mt-ds-md inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4">{products.some(product => product.active) ? "Browse all rental pieces" : "Speak with the studio"}<ArrowUpRight size={16} aria-hidden="true" /></Link></div>}
    </section>
    <p role="status" aria-live="polite" className="type-body text-muted-foreground">{guidanceNotice}</p>
  </div>;
}
