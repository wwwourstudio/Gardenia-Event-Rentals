import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight, Bookmark, Check, ChevronDown, Download, X } from "lucide-react";
import { useGardeniaEdit } from "../../lib/gardenia-edit";
import { useRentals, displayDate, money } from "../../lib/rental-store";
import { editMoods } from "../../lib/gardenia-matching";
import type { Keepsake } from "../../lib/celebration-notebook";
import { isEventDate, isGuestCount } from "../../lib/public-validation";
import { useBriefPdf } from "../../lib/use-brief-pdf";
import { planningQuestions } from "../../lib/compass";
import { useCompass } from "../compass/CompassProvider";

export function AtelierPlan({ onReviewSaved }: { onReviewSaved: () => void }) {
  const { ideas, mood, connectIdeas, forget, keep, notebookNotice, image, atelierDraftError } = useGardeniaEdit();
  const { eventPlan, setEventPlan, eventDate, address, cart, products, subtotal, cartValid } = useRentals();
  const { launch } = useCompass();
  const { exportPdf, exporting } = useBriefPdf();
  const [removed, setRemoved] = useState<{ idea: Keepsake; included: boolean } | null>(null);
  const [feedback, setFeedback] = useState("");
  const [preview, setPreview] = useState(false);
  const title = useRef<HTMLHeadingElement>(null);
  const validate = () => {
    setFeedback("");
    if (atelierDraftError) { const error = document.getElementById("atelier-draft-error"); error?.scrollIntoView({ block: "center" }); error?.focus({ preventScroll: true }); setFeedback("Your newest event details are still unsaved. Retry them above before continuing."); return false; }
    const field = eventDate && !isEventDate(eventDate) ? "edit-event-date" : eventPlan.guests && !isGuestCount(eventPlan.guests, 10000) ? "atelier-guests" : "";
    if (field) {
      setFeedback("Review the highlighted event detail, or leave it blank before continuing. Your edit is kept.");
      const input = document.getElementById(field);
      input?.scrollIntoView({ block: "center" }); input?.focus({ preventScroll: true });
      return false;
    }
    return true;
  };
  const download = async () => {
    if (exporting || !validate()) return;
    try { if (await exportPdf("Gardenia-Atelier-Event-Brief.pdf")) setFeedback("Your draft PDF was downloaded. It has not been sent to Gardenia and reserves nothing."); }
    catch { setFeedback("The PDF couldn’t be created. Your edit is kept; try again or continue to the design inquiry."); }
  };
  const selected = cart.map(line => products.find(product => product.id === line.productId)).filter(Boolean);
  const questions = planningQuestions(eventPlan, selected.map(product => `${product!.name} ${product!.category}`).join(" "));
  return <aside id="saved-inspiration" aria-labelledby="saved-inspiration-title" className="atelier-plan min-w-0 border border-border bg-secondary">
    <div className="bg-primary p-ds-lg text-primary-foreground lg:p-ds-xl">
      <p className="type-label text-primary-foreground">03 / YOUR TAKEAWAY</p>
      <h2 id="saved-inspiration-title" ref={title} tabIndex={-1} className="type-heading atelier-panel-heading mt-ds-sm text-primary-foreground">Your event brief.</h2>
      <p className="type-body mt-ds-md text-primary-foreground">A direction, a shortlist, and a next step.</p>
    </div>
    <div className="p-ds-lg lg:p-ds-xl">
      <div className="flex items-start justify-between gap-ds-md">
        <div><p className="type-caption text-muted-foreground">YOUR DIRECTION</p><h3 className="type-heading atelier-card-heading mt-ds-xs">{editMoods[mood].title}</h3></div>
        <a href="#edit-mood-heading" className="type-label inline-flex min-h-11 shrink-0 items-center underline underline-offset-4">Edit</a>
      </div>
      <dl className="mt-ds-lg grid gap-ds-md border-y border-border py-ds-lg sm:grid-cols-2 xl:grid-cols-1">
        <div><dt className="type-caption text-muted-foreground">Occasion</dt><dd className="type-body">{eventPlan.eventType}</dd></div>
        <div><dt className="type-caption text-muted-foreground">Event date</dt><dd className="type-body">{isEventDate(eventDate) ? displayDate(eventDate) : eventDate ? "Date needs review" : "To be decided"}</dd></div>
        <div><dt className="type-caption text-muted-foreground">Guests / setting</dt><dd className="type-body">{`${isGuestCount(eventPlan.guests, 10000) ? eventPlan.guests : "Guest count undecided"} · ${eventPlan.setting}`}</dd></div>
        {address && <div><dt className="type-caption text-muted-foreground">Venue / location</dt><dd className="type-body break-words">{address}</dd></div>}
      </dl>
      <a href="#atelier-event-heading" className="type-label mt-ds-sm inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4">Edit event details<ArrowUpRight size={14} aria-hidden="true" /></a>
      <div className="mt-ds-lg flex items-center justify-between gap-ds-md"><h3 className="type-heading atelier-card-heading">{`Saved ideas (${ideas.length})`}</h3>{ideas.length > 0 && <button type="button" onClick={onReviewSaved} className="type-label min-h-11 shrink-0 underline underline-offset-4">Review all</button>}</div>
      <p className="type-caption mt-ds-sm text-muted-foreground">Up to 12 references, including 3 rental ideas. Saving an idea never adds a rental quantity.</p>
      {ideas.length ? <ul className="mt-ds-md divide-y divide-border">
        {ideas.slice(0, 3).map((idea, index) => <li key={`${idea.kind}-${idea.id}`} data-idea-kind={idea.kind} className="flex items-start gap-ds-sm py-ds-md"><Check size={16} aria-hidden="true" className="mt-ds-xs shrink-0 text-accent-foreground" /><div className="min-w-0 flex-1"><p className="type-caption text-muted-foreground">{idea.kind === "product" ? "Rental reference" : idea.kind === "gallery" ? "Celebration inspiration" : "Journal note"}</p><button type="button" onClick={onReviewSaved} className="type-label min-h-11 break-words text-left underline-offset-4 hover:underline">{idea.title}</button></div><button type="button" aria-label={`Remove ${idea.title} from saved ideas`} onClick={() => { setRemoved({ idea, included: !!eventPlan.inspiration?.some(item => item.kind === idea.kind && item.id === idea.id) }); forget(idea.kind, idea.id); title.current?.focus({ preventScroll: true }); }} className="flex size-11 shrink-0 items-center justify-center"><X size={15} aria-hidden="true" /></button></li>)}
      </ul> : <div className="mt-ds-md border border-dashed border-input bg-background p-ds-lg"><Bookmark size={22} strokeWidth={1} aria-hidden="true" /><p className="type-body mt-ds-sm">Your shortlist is waiting.</p><p className="type-caption mt-ds-sm text-muted-foreground">Use a bookmark on any idea, or save the first three rental matches together.</p><a href="#edit-results-heading" className="type-label mt-ds-sm inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4">Explore ideas<ArrowRight size={15} aria-hidden="true" /></a></div>}
      {ideas.length > 3 && <button type="button" onClick={onReviewSaved} className="type-label mt-ds-sm min-h-11 underline underline-offset-4">{`Review all ${ideas.length} ideas`}</button>}
      {removed && <div role="status" className="mt-ds-sm flex flex-wrap items-center justify-between gap-ds-sm border-t border-border pt-ds-sm"><p className="type-caption">Idea removed.</p><button type="button" onClick={() => { if (keep(removed.idea)) { if (removed.included) setEventPlan(previous => ({ ...previous, inspiration: [...(previous.inspiration || []), removed.idea] })); setRemoved(null); } }} className="type-label min-h-11 underline underline-offset-4">Undo</button></div>}
      {notebookNotice && <p role="status" className="type-caption mt-ds-sm text-muted-foreground">{notebookNotice}</p>}
      <details open={preview} onToggle={event => setPreview(event.currentTarget.open)} className="mt-ds-xl border-y border-border">
        <summary className="type-label flex min-h-12 cursor-pointer list-none items-center justify-between gap-ds-md py-ds-sm"><span>Preview your event brief</span><ChevronDown size={16} aria-hidden="true" /></summary>
        <div className="space-y-ds-lg pb-ds-lg">
          <div><h4 className="type-heading atelier-card-heading">The direction</h4><p className="type-body mt-ds-sm text-muted-foreground">{editMoods[mood].story}</p>{eventPlan.focus.length > 0 && <p className="type-body mt-ds-sm">{`Focus: ${eventPlan.focus.join(", ")}.`}</p>}</div>
          <div><h4 className="type-heading atelier-card-heading">Your notes</h4><p className="type-body mt-ds-sm whitespace-pre-wrap text-muted-foreground">{eventPlan.notes || "No notes yet. Add colours, details or questions in your event description."}</p></div>
          {ideas.length > 0 && <div><h4 className="type-heading atelier-card-heading">The references</h4><ul className="mt-ds-sm list-inside list-disc space-y-ds-sm">{ideas.map((idea, index) => <li key={`${idea.kind}-${idea.id}`} className="type-body">{idea.title}</li>)}</ul></div>}
          <div><h4 className="type-heading atelier-card-heading">Confirm with the studio</h4><ul className="mt-ds-sm list-inside list-disc space-y-ds-sm">{questions.map((question, index) => <li key={question} className="type-body text-muted-foreground">{question}</li>)}</ul></div>
          <p className="type-caption text-muted-foreground">A planning draft. Images and saved references do not confirm inventory, pricing, delivery or venue approval.</p>
        </div>
      </details>
      <div className="mt-ds-lg space-y-ds-sm">
        <Link to="/request-quote?service=design&from=atelier#quote-request" onClick={event => { if (!validate()) { event.preventDefault(); return; } try { connectIdeas(); } catch { event.preventDefault(); setFeedback("Your references couldn’t be connected because browser storage is unavailable. Your edit is kept here; restore storage and try again."); } }} className="ds-button ds-button-primary min-h-12 w-full gap-ds-sm whitespace-normal">Continue to design inquiry<ArrowRight size={16} aria-hidden="true" /></Link>
        <button type="button" onClick={() => { void download(); }} disabled={exporting} aria-busy={exporting} className="ds-button ds-button-secondary min-h-12 w-full gap-ds-sm whitespace-normal"><Download size={16} aria-hidden="true" /><span>{exporting ? "Preparing your PDF…" : "Download PDF brief"}</span></button>
      </div>
      <p className="type-caption mt-ds-md text-muted-foreground">Nothing is sent until you submit the inquiry. References stay in this tab when storage is available; download a copy before leaving.</p>
      {image && <p className="type-caption mt-ds-sm text-muted-foreground">Your sampled photo isn’t included in this text brief. Use “Use this photo in a design inquiry” above to carry it into your private board.</p>}
      {feedback && <p role="status" className="type-body mt-ds-md">{feedback}</p>}
    </div>
    {cart.length > 0 && <div className="border-t border-border bg-background p-ds-lg lg:p-ds-xl">
      <h3 className="type-heading atelier-card-heading">Rental quote</h3>
      <p className="type-body mt-ds-sm">{`${cart.reduce((sum, line) => sum + line.quantity, 0)} units · ${money(subtotal)} rental subtotal`}</p>
      <p className="type-caption mt-ds-sm text-muted-foreground">Before additional configured charges. Review the quote for itemized math and totals; nothing is reserved.</p>
      {(!cartValid || !isEventDate(eventDate)) && <p role="status" className="type-body mt-ds-sm text-destructive">Review dates and quantities before continuing.</p>}
      <Link to="/quote" state={{ rentalReturnTo: "/inspiration?view=rentals#edit-results-heading" }} onClick={() => { try { connectIdeas(); } catch { /* Quote recovery remains reachable even if optional references cannot be persisted. */ } }} className="ds-button ds-button-secondary mt-ds-md w-full gap-ds-sm">Review rental quote<ArrowUpRight size={15} aria-hidden="true" /></Link>
    </div>}
    <div className="border-t border-border p-ds-lg lg:px-ds-xl"><button type="button" onClick={() => { if (validate()) launch("simulate"); }} className="type-label inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4">Compare another direction<ArrowUpRight size={15} aria-hidden="true" /></button><Link to="/contact" className="type-label flex min-h-11 items-center gap-ds-sm underline underline-offset-4">Ask the studio<ArrowUpRight size={15} aria-hidden="true" /></Link></div>
  </aside>;
}
