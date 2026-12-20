import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, ChevronDown, Compass } from "lucide-react";
import { displayDate, money, useRentals } from "../../lib/rental-store";
import { useGardeniaEdit } from "../../lib/gardenia-edit";
import { editMoods } from "../../lib/gardenia-matching";

export function CompassPlanSummary({ editStep }: { editStep: (step: number) => void }) {
  const { eventPlan, eventDate, address, cart, subtotal } = useRentals();
  const { mood, validDate, ideas, explored } = useGardeniaEdit();
  const [expanded, setExpanded] = useState(false);
  const edit = (step: number) => { setExpanded(false); editStep(step); };
  const occasionDetails = [validDate ? displayDate(eventDate) : "Date open", eventPlan.guests ? `${eventPlan.guests} guests` : ""].filter(Boolean).join(" · ");
  const collectionDetails = ideas.length ? `${ideas.length} saved idea${ideas.length === 1 ? "" : "s"}` : "Inspiration-only is welcome";

  return <aside className="compass-plan-summary min-h-0 min-w-0 flex-col border-l border-border bg-secondary/40" aria-labelledby="compass-summary-heading">
    <button type="button" onClick={() => setExpanded(previous => !previous)} aria-expanded={expanded} aria-controls="compass-summary-content" className="compass-summary-toggle hidden min-h-12 w-full items-center justify-between gap-ds-md px-ds-lg py-ds-sm text-left">
      <span className="type-label inline-flex items-center gap-ds-sm"><Compass size={16} strokeWidth={1.3} aria-hidden="true" />Your plan so far</span>
      <ChevronDown size={16} aria-hidden="true" data-expanded={expanded} className="shrink-0 transition-transform data-[expanded=true]:rotate-180" />
    </button>
    <div id="compass-summary-content" data-expanded={expanded} className="compass-summary-content min-h-0 flex-1 flex-col p-ds-md">
      <header className="compass-summary-intro shrink-0">
        <p className="compass-summary-eyebrow type-caption flex items-center gap-ds-sm text-muted-foreground"><Compass size={15} strokeWidth={1.3} aria-hidden="true" />TAKING SHAPE</p>
        <h3 id="compass-summary-heading" className="compass-summary-heading type-heading mt-ds-xs">Your plan so far.</h3>
      </header>
      <dl className="mt-ds-sm shrink-0 divide-y divide-border">
        <div className="compass-summary-row relative grid min-h-12 grid-cols-[auto_minmax(0,1fr)] items-center gap-x-ds-sm gap-y-ds-xs py-ds-sm pr-ds-2xl">
          <dt className="type-caption text-muted-foreground">Occasion<button type="button" onClick={() => edit(0)} aria-label="Edit occasion, date, and guests" className="type-caption absolute right-0 top-0 inline-flex min-h-11 min-w-11 items-center justify-end underline underline-offset-4 hover:text-foreground">Edit</button></dt>
          <dd className="type-label min-w-0 break-words text-right">{eventPlan.eventType}</dd>
          <dd className="type-caption col-span-2 text-muted-foreground">{occasionDetails}</dd>
        </div>
        <div className="compass-summary-row relative grid min-h-12 grid-cols-[auto_minmax(0,1fr)] items-center gap-x-ds-sm gap-y-ds-xs py-ds-sm pr-ds-2xl">
          <dt className="type-caption text-muted-foreground">Direction<button type="button" onClick={() => edit(1)} aria-label="Edit your direction" className="type-caption absolute right-0 top-0 inline-flex min-h-11 min-w-11 items-center justify-end underline underline-offset-4 hover:text-foreground">Edit</button></dt>
          <dd className="type-label min-w-0 break-words text-right">{editMoods[mood].title}</dd>
          {!explored && <dd className="type-caption col-span-2 text-muted-foreground">A suggestion, yours to change</dd>}
        </div>
        <div className="compass-summary-row relative grid min-h-12 grid-cols-[auto_minmax(0,1fr)] items-center gap-x-ds-sm gap-y-ds-xs py-ds-sm pr-ds-2xl">
          <dt className="type-caption text-muted-foreground">Setting<button type="button" onClick={() => edit(2)} aria-label="Edit your setting and venue" className="type-caption absolute right-0 top-0 inline-flex min-h-11 min-w-11 items-center justify-end underline underline-offset-4 hover:text-foreground">Edit</button></dt>
          <dd className="type-label min-w-0 break-words text-right">{eventPlan.setting}</dd>
          <dd className="type-caption col-span-2 break-words text-muted-foreground">{address.trim() || "Venue open"}</dd>
          <dd className="type-caption col-span-2 text-muted-foreground">{eventPlan.fulfillment === "pickup" ? "Studio pickup preferred" : "Delivery preferred · unconfirmed"}</dd>
        </div>
        <div className="compass-summary-row relative grid min-h-12 grid-cols-[auto_minmax(0,1fr)] items-center gap-x-ds-sm gap-y-ds-xs py-ds-sm pr-ds-2xl">
          <dt className="type-caption text-muted-foreground">Collection<button type="button" onClick={() => edit(3)} aria-label="Edit your rental collection" className="type-caption absolute right-0 top-0 inline-flex min-h-11 min-w-11 items-center justify-end underline underline-offset-4 hover:text-foreground">Edit</button></dt>
          <dd className="type-label min-w-0 text-right">{cart.length ? `${cart.length} design${cart.length === 1 ? "" : "s"}` : "No rentals yet"}</dd>
          <dd className="type-caption col-span-2 text-muted-foreground">{collectionDetails}</dd>
          {cart.length > 0 && <dd className="col-span-2"><Link to="/quote" aria-label={`${money(subtotal)} rental subtotal. View quote details`} className="type-body inline-flex min-h-11 items-center gap-ds-xs underline underline-offset-4"><span>{`${money(subtotal)} subtotal`}</span><ArrowUpRight size={15} className="shrink-0" aria-hidden="true" /></Link></dd>}
        </div>
      </dl>
      <footer className="mt-ds-sm shrink-0 border-t border-border pt-ds-sm">
        <p className="type-caption text-muted-foreground">Not a booking. The studio confirms availability, delivery & terms.</p>
        <p className="type-caption mt-ds-xs text-muted-foreground">JEPA prototype · local rules, not live AI.</p>
      </footer>
    </div>
  </aside>;
}
