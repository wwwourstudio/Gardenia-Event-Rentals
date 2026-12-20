import { Link } from "react-router-dom";
import { ArrowUpRight, ChevronDown } from "lucide-react";
import { useCompass } from "./CompassProvider";
import { useGardeniaEdit } from "../../lib/gardenia-edit";
import { usePathway } from "./usePathway";

export function HomeCompass() {
  const { launch } = useCompass();
  const { recommendationPreferences, updateRecommendationPreferences, guidanceNotice } = useGardeniaEdit();
  const { action } = usePathway();
  return <section id="home-compass" data-no-depth aria-labelledby="home-compass-title" className="border-y border-border bg-secondary py-ds-2xl">
    <div className="editorial-shell grid items-start gap-ds-xl lg:grid-cols-12 lg:gap-ds-2xl">
      <div className="min-w-0 lg:col-span-5">
        <p className="type-caption text-muted-foreground">A LITTLE ROOM TO DREAM</p>
        <h2 id="home-compass-title" className="type-heading mt-ds-md">Bring your ideas <em>together.</em></h2>
        <p className="type-body mt-ds-md max-w-lg text-muted-foreground">Save what you love and shape your event brief in ATELIER.</p>
      </div>
      <div className="min-w-0 lg:col-span-6 lg:col-start-7">
        <div className="flex flex-wrap items-center gap-x-ds-xl gap-y-ds-md">
          <Link to="/inspiration" className="ds-button ds-button-secondary">Explore ATELIER <ArrowUpRight size={17} aria-hidden="true" /></Link>
          <button type="button" onClick={() => launch("simulate")} aria-haspopup="dialog" className="type-label inline-flex min-h-12 items-center gap-ds-sm border-b border-foreground">Compare directions <ArrowUpRight size={16} aria-hidden="true" /></button>
          <Link to="/planner" className="type-label inline-flex min-h-12 items-center gap-ds-sm underline underline-offset-4 hover:text-muted-foreground">Open event planner <ArrowUpRight size={16} aria-hidden="true" /></Link>
        </div>
        <details className="group mt-ds-lg border-t border-border">
          <summary className="type-label flex min-h-12 cursor-pointer list-none items-center justify-between gap-ds-md py-ds-sm"><span>Need a starting point?</span><ChevronDown size={16} aria-hidden="true" className="shrink-0 group-open:rotate-180" /></summary>
          <fieldset className="mt-ds-md">
            <legend className="type-label mb-ds-sm">I’m looking for</legend>
            <div className="flex flex-wrap gap-ds-sm">
              <button type="button" aria-pressed={recommendationPreferences.intent === "explore"} onClick={() => updateRecommendationPreferences({ ...recommendationPreferences, intent: "explore" }, "/")} className="ds-button ds-button-secondary aria-pressed:bg-primary aria-pressed:text-primary-foreground">Inspiration</button>
              <button type="button" aria-pressed={recommendationPreferences.intent === "rentals"} onClick={() => updateRecommendationPreferences({ ...recommendationPreferences, intent: "rentals" }, "/")} className="ds-button ds-button-secondary aria-pressed:bg-primary aria-pressed:text-primary-foreground">Rentals</button>
              <button type="button" aria-pressed={recommendationPreferences.intent === "design"} onClick={() => updateRecommendationPreferences({ ...recommendationPreferences, intent: "design" }, "/")} className="ds-button ds-button-secondary aria-pressed:bg-primary aria-pressed:text-primary-foreground">Design help</button>
            </div>
          </fieldset>
          <div className="mt-ds-md flex flex-wrap gap-x-ds-lg gap-y-ds-sm">
            <button type="button" onClick={() => launch("pathway")} aria-haspopup="dialog" className="type-label min-h-12 underline underline-offset-4">Find my starting point</button>
            {action.to ? <Link to={action.to} className="type-label inline-flex min-h-12 items-center underline underline-offset-4">{action.title}</Link> : <button type="button" onClick={() => launch(action.view || "discover")} aria-haspopup="dialog" className="type-label min-h-12 underline underline-offset-4">{action.title}</button>}
            <button type="button" onClick={() => launch("prepare")} aria-haspopup="dialog" className="type-label min-h-12 underline underline-offset-4">Review my brief</button>
          </div>
          {guidanceNotice && <p role="status" className="type-body mt-ds-sm text-muted-foreground">{guidanceNotice}</p>}
        </details>
        <p className="type-caption mt-ds-sm text-muted-foreground">JEPA · Prototype guidance. The studio confirms designs and availability.</p>
      </div>
    </div>
  </section>;
}
