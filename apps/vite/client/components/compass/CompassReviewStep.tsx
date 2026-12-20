import { useState } from "react";
import { Link } from "react-router-dom";
import { Check, CircleHelp, Copy, Download } from "lucide-react";
import { useRentals, displayDate } from "../../lib/rental-store";
import { useGardeniaEdit } from "../../lib/gardenia-edit";
import { editMoods } from "../../lib/gardenia-matching";
import { useBriefText } from "./ContextTools";
import { usePathway } from "./usePathway";
import { InspirationBrief } from "../inspiration/InspirationBrief";
import { useBriefPdf } from "../../lib/use-brief-pdf";

export function CompassReviewStep({ editStep }: { editStep: (step: number) => void }) {
  const { eventPlan, setEventPlan, eventDate, address, cart } = useRentals();
  const { validDate, mood } = useGardeniaEdit();
  const { state } = usePathway();
  const brief = useBriefText();
  const { exportPdf, exporting } = useBriefPdf();
  const [message, setMessage] = useState("");
  const download = async () => {
    setMessage("Preparing your PDF brief…");
    try {
      if (await exportPdf("gardenia-celebration-brief.pdf")) setMessage("PDF download started. Ready to print or share; nothing has been sent to the studio.");
    } catch { setMessage("We couldn’t prepare the PDF. Your details are unchanged. Try again or copy your brief instead."); }
  };
  return <section aria-labelledby="compass-step-title">
    <span className="type-caption text-muted-foreground">05 / YOUR NEXT CHAPTER</span>
    <h3 id="compass-step-title" tabIndex={-1} className="compass-step-title type-heading mt-ds-sm">Your ideas, all together.</h3>
    <p className="type-body mt-ds-sm max-w-xl text-muted-foreground">A working brief, not a booking. Review your details and take the next step when you’re ready.</p>
    <ul className="mt-ds-lg divide-y divide-border border-y border-border" aria-label="Review your event details">
      <li className="flex items-center justify-between gap-ds-md py-ds-sm"><div className="min-w-0"><span className="type-caption text-muted-foreground">Your occasion</span><p className="type-body break-words">{`${eventPlan.eventType}${eventPlan.guests ? ` · ${eventPlan.guests} guests` : " · guest count still open"}`}</p></div><button type="button" onClick={() => editStep(0)} className="type-caption inline-flex min-h-11 shrink-0 items-center underline underline-offset-4" aria-label="Edit occasion and guests">Edit</button></li>
      <li className="flex items-center justify-between gap-ds-md py-ds-sm"><div className="min-w-0"><span className="type-caption text-muted-foreground">Your direction</span><p className="type-body">{editMoods[mood].title}</p></div><button type="button" onClick={() => editStep(1)} className="type-caption inline-flex min-h-11 shrink-0 items-center underline underline-offset-4" aria-label="Edit your celebration direction">Edit</button></li>
      <li className="flex items-center gap-ds-sm">{validDate ? <Check size={16} className="shrink-0" aria-hidden="true" /> : <CircleHelp size={16} className="shrink-0" aria-hidden="true" />}<span className="type-label min-w-0 flex-1">{validDate ? displayDate(eventDate) : "Event date still open"}</span><button type="button" onClick={() => editStep(0)} className="type-caption min-h-11 underline underline-offset-4">Edit date</button></li>
      <li className="flex items-center gap-ds-sm">{address.trim() ? <Check size={16} className="shrink-0" aria-hidden="true" /> : <CircleHelp size={16} className="shrink-0" aria-hidden="true" />}<span className="type-label min-w-0 flex-1">{address.trim() ? "Venue noted · studio review needed" : "Venue still to be confirmed"}</span><button type="button" onClick={() => editStep(2)} className="type-caption min-h-11 underline underline-offset-4">Edit venue</button></li>
      <li className="flex items-center gap-ds-sm">{state.conflicts ? <CircleHelp size={16} className="shrink-0 text-destructive" aria-hidden="true" /> : cart.length ? <Check size={16} className="shrink-0" aria-hidden="true" /> : <CircleHelp size={16} className="shrink-0" aria-hidden="true" />}<span className="type-label min-w-0 flex-1" role={state.conflicts ? "status" : undefined}>{state.conflicts ? `${state.conflicts} rental selection(s) need review` : cart.length ? `${cart.length} rental design(s) selected · not reserved` : "No rentals selected · inspiration only"}</span>{state.conflicts ? <Link to="/quote" className="type-caption inline-flex min-h-11 items-center underline underline-offset-4">Review</Link> : <button type="button" onClick={() => editStep(3)} className="type-caption min-h-11 underline underline-offset-4">View pieces</button>}</li>
    </ul>
    <InspirationBrief />
    <div className="ds-field mt-ds-lg"><label htmlFor="compass-notes" className="ds-field-label">Anything else you’d like us to know? <span className="type-caption text-muted-foreground">· optional</span></label><textarea id="compass-notes" rows={3} maxLength={6000} value={eventPlan.notes} placeholder="A detail, a question, a must-have…" onChange={event => setEventPlan(previous => ({ ...previous, notes: event.target.value }))} className="ds-input w-full resize-y" /></div>
    <div className="mt-ds-lg border-l border-border pl-ds-md"><h4 className="type-label">What happens next</h4><p className="type-body mt-ds-xs max-w-xl text-muted-foreground">{cart.length ? "Review quantities, estimated charges, and terms in your quote. Your selected pieces are not reserved; the studio still needs to confirm your request." : "Continue to an inquiry to add your contact details and review your request. You don’t need to select rentals to start a conversation."}</p></div>
    <div className="mt-ds-md flex flex-wrap gap-ds-md"><button type="button" onClick={download} disabled={exporting} aria-busy={exporting} className="type-label inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4 disabled:cursor-wait disabled:opacity-50"><Download size={15} aria-hidden="true" />{exporting ? "Preparing PDF…" : "Download PDF brief"}</button><button type="button" onClick={async () => { try { await navigator.clipboard.writeText(brief); setMessage("Brief copied. Nothing has been sent to the studio."); } catch { setMessage("Copy is unavailable in this browser. Download your brief instead."); } }} className="type-label inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4"><Copy size={15} aria-hidden="true" />Copy brief</button></div>
    <p role="status" className="type-body mt-ds-sm text-muted-foreground">{message || "Prefer to pause? Download or copy your brief. Nothing has been sent to the studio."}</p>
  </section>;
}
