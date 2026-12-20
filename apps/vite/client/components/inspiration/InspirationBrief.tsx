import { useId, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { X } from "lucide-react";
import { useRentals } from "../../lib/rental-store";
import { keepsakePath } from "../../lib/celebration-notebook";

export function InspirationBrief({ disabled = false }: { disabled?: boolean }) {
  const { eventPlan, setEventPlan } = useRentals();
  const id = useId();
  const summary = useRef<HTMLElement>(null);
  const [notice, setNotice] = useState("");
  const ideas = eventPlan.inspiration || [];
  if (!ideas.length) return notice ? <p tabIndex={-1} id={`${id}-empty`} role="status" className="type-caption my-ds-md text-muted-foreground">{notice}</p> : null;
  return <details className="my-ds-md border-y border-border bg-secondary/40 px-ds-md">
    <summary ref={summary} className="type-label min-h-12 cursor-pointer content-center">{`${ideas.length} inspiration ${ideas.length === 1 ? "idea" : "ideas"} included in your brief`}</summary>
    <p className="type-body mb-ds-sm text-muted-foreground">Your selected references travel with this event. These are ideas, not rental quantities or confirmed availability.</p>
    <ul aria-label="Inspiration in your event brief" className="divide-y divide-border">{ideas.map((idea, index) => <li key={`${idea.kind}-${idea.id}`} className="flex min-w-0 items-center justify-between gap-ds-sm py-ds-xs">
      <Link to={keepsakePath(idea)} className="type-label inline-flex min-h-11 min-w-0 items-center break-words underline underline-offset-4">{idea.title}</Link>
      <button id={`${id}-remove-${index}`} type="button" disabled={disabled} aria-label={`Remove ${idea.title} from event brief`} onClick={() => {
        setEventPlan(previous => ({ ...previous, inspiration: previous.inspiration?.filter(item => item.kind !== idea.kind || item.id !== idea.id) }));
        setNotice(`${idea.title} removed from your brief. It remains in saved ideas.`);
        requestAnimationFrame(() => {
          const target = document.getElementById(`${id}-remove-${Math.min(index, ideas.length - 2)}`) || summary.current || document.getElementById(`${id}-empty`);
          target?.focus({ preventScroll: true });
        });
      }} className="inline-flex size-11 shrink-0 items-center justify-center hover:bg-accent"><X size={16} aria-hidden="true" /></button>
    </li>)}</ul>
    <Link to="/inspiration#saved-inspiration" className="type-label my-ds-sm inline-flex min-h-11 items-center underline underline-offset-4">Review or add saved ideas</Link>
    <p role="status" className="type-caption text-muted-foreground">{notice}</p>
  </details>;
}
