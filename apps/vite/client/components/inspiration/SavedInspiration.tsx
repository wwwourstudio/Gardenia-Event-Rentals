import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowDown, ArrowRight, Bookmark, X } from "lucide-react";
import { useGardeniaEdit } from "../../lib/gardenia-edit";
import { keepsakePath, type Keepsake } from "../../lib/celebration-notebook";
import { useRentals } from "../../lib/rental-store";
import { useCompass } from "../compass/CompassProvider";

export function SavedInspiration() {
  const { ideas, keep, forget, connectIdeas, notebookNotice } = useGardeniaEdit();
  const { eventPlan, setEventPlan } = useRentals();
  const { launch } = useCompass();
  const [removed, setRemoved] = useState<{ idea: Keepsake; included: boolean } | null>(null);
  const [expanded, setExpanded] = useState(false);
  const region = useRef<HTMLElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const shown = expanded ? ideas : ideas.slice(0, 4);
  const remove = (idea: Keepsake, index: number) => {
    setRemoved({ idea, included: !!eventPlan.inspiration?.some(item => item.kind === idea.kind && item.id === idea.id) });
    forget(idea.kind, idea.id);
    requestAnimationFrame(() => {
      const buttons = region.current?.querySelectorAll<HTMLButtonElement>("[data-remove-idea]");
      const target = buttons?.[Math.min(index, buttons.length - 1)];
      if (target) target.focus({ preventScroll: true }); else heading.current?.focus({ preventScroll: true });
    });
  };
  return <section ref={region} id="saved-inspiration" aria-labelledby="saved-inspiration-title" className="editorial-shell scroll-mt-ds-3xl pb-ds-2xl">
    <div className="border-y border-border py-ds-lg">
      <div className="flex flex-wrap items-center justify-between gap-ds-lg">
        <div><p className="type-caption flex items-center gap-ds-sm text-muted-foreground"><Bookmark size={15} aria-hidden="true" />YOUR SHORTLIST</p><h2 ref={heading} tabIndex={-1} id="saved-inspiration-title" className="type-heading mt-ds-sm">{ideas.length ? `Saved ideas (${ideas.length})` : "Keep what feels like you."}</h2><p className="type-body mt-ds-sm max-w-2xl text-muted-foreground">{ideas.length ? "Review your favourites, then carry them into your event brief in one step." : "Save a recommended piece or gallery below. Review them here whenever you’re ready."}</p></div>
        {ideas.length > 0 && <button type="button" onClick={() => { connectIdeas(); launch("brief"); }} className="ds-button ds-button-primary w-full gap-ds-md sm:w-auto">Use saved ideas in Compass<ArrowRight size={16} aria-hidden="true" /></button>}
      </div>
      {ideas.length > 0 && <ul className="mt-ds-lg grid gap-x-ds-xl sm:grid-cols-2">
        {shown.map((idea, index) => <li key={`${idea.kind}-${idea.id}`} data-idea-kind={idea.kind} className="flex min-w-0 items-start justify-between gap-ds-md border-t border-border py-ds-md">
          <div className="min-w-0"><p className="type-caption text-muted-foreground">{idea.kind === "product" ? "RENTAL REFERENCE · NO QUANTITY" : idea.kind === "gallery" ? "GALLERY INSPIRATION" : "JOURNAL IDEA"}</p><Link to={keepsakePath(idea)} className="type-label mt-ds-xs flex min-h-11 items-center break-words underline underline-offset-4">{idea.title}</Link><p className="type-caption text-muted-foreground">{eventPlan.inspiration?.some(item => item.kind === idea.kind && item.id === idea.id) ? "Included in your event brief" : "Saved for consideration"}</p></div>
          <button type="button" data-remove-idea aria-label={`Remove saved idea: ${idea.title}`} onClick={() => remove(idea, index)} className="type-label inline-flex min-h-11 shrink-0 items-center gap-ds-xs px-ds-sm hover:bg-secondary"><X size={15} aria-hidden="true" />Remove</button>
        </li>)}
      </ul>}
      <div className="mt-ds-md flex flex-wrap items-center gap-x-ds-lg gap-y-ds-sm">
        {ideas.length > 4 && <button type="button" aria-expanded={expanded} onClick={() => setExpanded(value => !value)} className="type-label min-h-11 underline underline-offset-4">{expanded ? "Show fewer saved ideas" : `Review all ${ideas.length} saved ideas`}</button>}
        <a href="#edit-mood-heading" className="type-label inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4">Keep refining<ArrowDown size={15} aria-hidden="true" /></a>
        {removed && <button type="button" onClick={() => {
          if (!keep(removed.idea)) return;
          if (removed.included) setEventPlan(previous => ({ ...previous, inspiration: [...(previous.inspiration || []).filter(idea => idea.kind !== removed.idea.kind || idea.id !== removed.idea.id), removed.idea] }));
          setRemoved(null);
        }} className="type-label min-h-11 underline underline-offset-4">Undo last removal</button>}
      </div>
      <p role="status" aria-live="polite" className="type-caption mt-ds-sm text-muted-foreground">{notebookNotice || "Saved ideas stay in this tab. Compass keeps your entered event details; no rentals are added or reserved."}</p>
    </div>
  </section>;
}
