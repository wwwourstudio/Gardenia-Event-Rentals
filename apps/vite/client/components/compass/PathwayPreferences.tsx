import { useEffect, useState, type FormEvent } from "react";
import { SlidersHorizontal } from "lucide-react";
import { useGardeniaEdit } from "../../lib/gardenia-edit";
import { useRentals } from "../../lib/rental-store";
import { emptyRecommendationPreferences, validRecommendationPreferences } from "../../lib/recommendation-policy";
import { useCompassSourcePath } from "./useCompassSourcePath";

export function PathwayPreferences() {
  const pathname = useCompassSourcePath();
  const { categories } = useRentals();
  const { recommendationPreferences, updateRecommendationPreferences, validDate } = useGardeniaEdit();
  const [draft, setDraft] = useState(recommendationPreferences);
  const [error, setError] = useState("");
  useEffect(() => { setDraft(recommendationPreferences); }, [recommendationPreferences]);
  const categoryOptions = [...new Set([...categories, ...draft.preferredCategories, ...draft.excludedCategories])];
  const save = (event: FormEvent) => {
    event.preventDefault();
    if (!validRecommendationPreferences(draft)) { setError("Enter a price from 0 to 1,000,000, with no more than two decimal places, or leave it blank."); return; }
    updateRecommendationPreferences(draft, pathname); setError("");
  };
  return <section className="border border-border bg-secondary/40 p-ds-lg lg:p-ds-xl" aria-labelledby="pathway-preferences-title">
    <span className="type-caption flex items-center gap-ds-sm text-muted-foreground"><SlidersHorizontal size={16} aria-hidden="true" />YOU SET THE DIRECTION</span>
    <h3 id="pathway-preferences-title" className="type-heading mt-ds-md">A more personal edit.</h3>
    <p className="type-body mt-ds-md text-muted-foreground">Tell us what matters. These choices shape suggestions—not your quote or the full catalog.</p>
    <form onSubmit={save} className="mt-ds-xl space-y-ds-lg">
      <fieldset className="ds-radio-group space-y-ds-sm">
        <legend className="type-label mb-ds-sm">What brings you to Gardenia?</legend>
        <label className="ds-radio flex min-h-11 items-center gap-ds-md"><input type="radio" name="pathway-intent" checked={draft.intent === "explore"} onChange={() => setDraft({ ...draft, intent: "explore" })} /><span className="type-body">Gathering inspiration</span></label>
        <label className="ds-radio flex min-h-11 items-center gap-ds-md"><input type="radio" name="pathway-intent" checked={draft.intent === "rentals"} onChange={() => setDraft({ ...draft, intent: "rentals" })} /><span className="type-body">Finding rental pieces</span></label>
        <label className="ds-radio flex min-h-11 items-center gap-ds-md"><input type="radio" name="pathway-intent" checked={draft.intent === "design"} onChange={() => setDraft({ ...draft, intent: "design" })} /><span className="type-body">Exploring design support</span></label>
      </fieldset>
      <div className="ds-field">
        <label htmlFor="pathway-price" className="ds-field-label">Maximum rental rate per piece · USD</label>
        <input id="pathway-price" type="number" min="0" max="1000000" step="0.01" inputMode="decimal" value={draft.maximumUnitPrice} onChange={event => { setDraft({ ...draft, maximumUnitPrice: event.target.value }); setError(""); }} placeholder="No preference" className="ds-input min-h-12 w-full" aria-describedby="pathway-price-note pathway-price-error" aria-invalid={!!error} />
        <p id="pathway-price-note" className="type-body mt-ds-sm text-muted-foreground">Not a total event budget. Excludes quantities, taxes, and delivery; uses your date’s rate when selected.</p>
        {error && <p id="pathway-price-error" role="alert" className="type-body mt-ds-sm text-destructive">{error}</p>}
      </div>
      <label className="flex min-h-11 cursor-pointer items-start gap-ds-md"><input type="checkbox" className="mt-ds-xs size-5 shrink-0 accent-primary" checked={draft.availableOnly} onChange={event => setDraft({ ...draft, availableOnly: event.target.checked })} /><span className="type-body">Suggest only pieces with local stock for my date</span></label>
      {draft.availableOnly && !validDate && <p className="type-body text-muted-foreground">This stock filter takes effect after you choose a valid event date. Availability is unknown until then.</p>}
      <details className="border-y border-border py-ds-md">
        <summary className="type-label min-h-11 cursor-pointer py-ds-sm">Fine-tune categories</summary>
        <div className="mt-ds-md space-y-ds-md">
          {categoryOptions.map((category, index) => <div key={category} className="ds-field grid gap-ds-sm" data-category={category}>
            <label htmlFor={`pathway-category-${index}`} className="ds-field-label">{category}</label>
            <select id={`pathway-category-${index}`} className="ds-input min-h-12 w-full bg-background" value={draft.excludedCategories.includes(category) ? "hide" : draft.preferredCategories.includes(category) ? "prefer" : "neutral"} onChange={event => setDraft({ ...draft, preferredCategories: [...draft.preferredCategories.filter(item => item !== category), ...(event.target.value === "prefer" ? [category] : [])], excludedCategories: [...draft.excludedCategories.filter(item => item !== category), ...(event.target.value === "hide" ? [category] : [])] })}>
              <option value="neutral">Keep in the mix</option><option value="prefer">Show me more</option><option value="hide">Leave out of suggestions</option>
            </select>
          </div>)}
          {categoryOptions.length === 0 && <p className="type-body text-muted-foreground">Category preferences appear when the studio publishes its collection.</p>}
        </div>
      </details>
      {draft.hiddenProducts.length > 0 && <div className="flex flex-wrap items-center justify-between gap-ds-sm"><span className="type-caption text-muted-foreground">{`${draft.hiddenProducts.length} pieces hidden from suggestions`}</span><button type="button" className="type-label min-h-11 underline underline-offset-4" onClick={() => setDraft({ ...draft, hiddenProducts: [] })}>Restore pieces</button></div>}
      <div className="flex flex-wrap gap-ds-sm"><button type="submit" className="ds-button ds-button-primary min-h-12">Apply my preferences</button><button type="button" className="ds-button ds-button-secondary min-h-12" onClick={() => { const next = emptyRecommendationPreferences(); setDraft(next); updateRecommendationPreferences(next, pathname); setError(""); }}>Reset preferences</button></div>
      <p className="type-caption text-muted-foreground">Saved in this browser tab only. No names, contact details, venue addresses, or inspiration uploads enter the feedback history.</p>
    </form>
  </section>;
}
