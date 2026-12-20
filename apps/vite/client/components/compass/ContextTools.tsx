import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Copy, Download, X } from "lucide-react";
import { useGardeniaEdit } from "../../lib/gardenia-edit";
import { editMoods } from "../../lib/gardenia-matching";
import { keepsakePath } from "../../lib/celebration-notebook";
import { displayDate, money, useRentals } from "../../lib/rental-store";
import { venueFindings } from "../../lib/venue-lens";
import { useCompass } from "./CompassProvider";
import { useBriefPdf } from "../../lib/use-brief-pdf";

export function useBriefText() {
  const { mood, ideas, venueRules, validDate } = useGardeniaEdit();
  const { eventPlan, eventDate, address, products, cart, subtotal } = useRentals();
  const selected = products.filter(product => cart.some(line => line.productId === product.id));
  return ["GARDENIA / CELEBRATION NOTEBOOK", "", `Direction: ${editMoods[mood].title}`, `Occasion: ${eventPlan.eventType}`, `Date: ${validDate ? displayDate(eventDate) : "To be confirmed"}`, `Guests: ${eventPlan.guests || "To be confirmed"}`, `Setting: ${eventPlan.setting}`, `Venue: ${address.trim() || "To be confirmed"}`, `Preference: ${eventPlan.fulfillment}`, "", "RENTAL SELECTION", ...(cart.length ? cart.map(line => `${products.find(product => product.id === line.productId)?.name || "Unpublished piece — review required"} × ${line.quantity}`) : ["No rental pieces selected"]), `Rental subtotal only: ${money(subtotal)}`, "", "IDEAS, NOT RENTAL COMMITMENTS", ...ideas.map(idea => `${idea.kind}: ${idea.title}`), "", "VENUE NOTES / CUSTOMER-PROVIDED, NOT VERIFIED", `Open flames: ${venueRules.flame}`, `Access: ${venueRules.access}`, `Weather backup: ${venueRules.weather}`, "", "QUESTIONS TO CONFIRM", ...venueFindings(selected, eventPlan.setting, venueRules).map(finding => finding.question), "", "MY NOTES", eventPlan.notes || "None yet", "", "Planning notes only. Not sent, quoted, or reserved. Availability, suitability, delivery eligibility, fees, and payment terms require studio confirmation."].join("\n");
}

export function NotebookSummary() {
  const { ideas, forget, clearNotebook, notebookNotice, mood, validDate } = useGardeniaEdit();
  const { eventDate, cart } = useRentals();
  const { setView } = useCompass();
  const [confirmClear, setConfirmClear] = useState(false);
  const [message, setMessage] = useState("");
  const { exportPdf, exporting } = useBriefPdf();
  const download = async () => {
    setMessage("Preparing your PDF notebook…");
    try {
      if (await exportPdf("gardenia-celebration-notebook.pdf")) setMessage("PDF notebook download started. It has not been sent to Gardenia.");
    } catch { setMessage("We couldn’t prepare the PDF. Your notebook is unchanged. Please try again."); }
  };
  return <aside className="min-w-0 border border-border bg-secondary/50 p-ds-lg lg:p-ds-xl" aria-labelledby="notebook-title">
    <span className="type-caption text-muted-foreground">A THREAD THROUGH GARDENIA</span>
    <h4 id="notebook-title" className="type-heading mt-ds-sm">Your notebook.</h4>
    <p className="type-body mt-ds-md text-muted-foreground">Keep a photograph’s mood, a story’s idea, or a piece to consider. Saved public text helps shape rental suggestions.</p>
    <dl className="mt-ds-lg border-y border-border py-ds-md"><div className="flex flex-wrap justify-between gap-ds-sm"><dt className="type-caption text-muted-foreground">Direction</dt><dd className="type-label">{editMoods[mood].title}</dd></div><div className="mt-ds-sm flex flex-wrap justify-between gap-ds-sm"><dt className="type-caption text-muted-foreground">Event date</dt><dd className="type-label">{validDate ? displayDate(eventDate) : "Choose an event date"}</dd></div><div className="mt-ds-sm flex flex-wrap justify-between gap-ds-sm"><dt className="type-caption text-muted-foreground">Quote selection</dt><dd className="type-label">{`${cart.length} distinct pieces`}</dd></div></dl>
    <ul className="divide-y divide-border">{ideas.map((idea, index) => <li key={`${idea.kind}-${idea.id}`} className="flex items-start justify-between gap-ds-sm py-ds-md"><div className="min-w-0"><span className="type-caption text-muted-foreground">{idea.kind === "product" ? "RENTAL TO CONSIDER" : idea.kind === "gallery" ? "VISUAL INSPIRATION" : "JOURNAL NOTE"}</span><Link to={keepsakePath(idea)} className="type-label mt-ds-xs block min-h-11 content-center break-words underline-offset-4 hover:underline">{idea.title}</Link></div><button type="button" onClick={() => forget(idea.kind, idea.id)} className="flex size-11 shrink-0 items-center justify-center hover:bg-accent" aria-label={`Forget ${idea.title}`}><X size={16} aria-hidden="true" /></button></li>)}</ul>
    {!ideas.length && <p className="type-body py-ds-xl text-muted-foreground">Nothing saved yet. Open a gallery, story, or rental piece and choose “Keep this idea.”</p>}
    <div className="mt-ds-lg flex flex-col gap-ds-sm"><button type="button" onClick={() => setView("discover")} className="ds-button ds-button-primary min-h-12 gap-ds-sm">Connect my ideas<ArrowUpRight size={16} aria-hidden="true" /></button><button type="button" onClick={download} disabled={exporting} aria-busy={exporting} className="ds-button ds-button-secondary min-h-12 gap-ds-sm"><Download size={16} aria-hidden="true" />{exporting ? "Preparing PDF…" : "Download PDF notebook"}</button></div>
    <p className="type-body mt-ds-lg text-muted-foreground">Notebook saved in this tab only. No browsing history, model training, or automatic quote changes.</p>
    {confirmClear ? <div className="mt-ds-md border-t border-border pt-ds-md"><p className="type-body text-muted-foreground">Clear saved ideas and venue preferences? Your rental quote stays untouched.</p><div className="mt-ds-sm flex flex-wrap gap-ds-md"><button type="button" onClick={() => { clearNotebook(); setConfirmClear(false); }} className="type-label min-h-11 text-destructive underline">Clear notebook</button><button type="button" onClick={() => setConfirmClear(false)} className="type-label min-h-11 underline">Keep it</button></div></div> : <button type="button" onClick={() => setConfirmClear(true)} className="type-caption mt-ds-sm min-h-11 text-muted-foreground underline underline-offset-4">Reset notebook & venue notes</button>}
    <p role="status" className="type-body mt-ds-sm text-muted-foreground">{message || notebookNotice}</p>
  </aside>;
}

export function InquiryComposer() {
  const brief = useBriefText();
  const [draft, setDraft] = useState("");
  const [message, setMessage] = useState("");
  const field = useRef<HTMLTextAreaElement>(null);
  const copy = async () => {
    try { await navigator.clipboard.writeText(draft); setMessage("Copied. Paste it into your inquiry or email; nothing was sent automatically."); }
    catch { field.current?.focus(); field.current?.select(); setMessage("Select and copy the draft below. Clipboard access is unavailable."); }
  };
  return <section className="border border-border p-ds-lg lg:p-ds-xl" aria-labelledby="composer-title"><span className="type-caption text-muted-foreground">THE STUDIO HANDOFF</span><h4 id="composer-title" className="type-heading mt-ds-sm">Gather it beautifully.</h4><p className="type-body mt-ds-md text-muted-foreground">Turn your current plan, saved ideas, and venue questions into one editable note. Review before sharing.</p><button type="button" onClick={() => { setDraft(brief); setMessage("Draft built from your current plan. Review it below; nothing has been sent."); }} className="ds-button ds-button-secondary mt-ds-lg min-h-12">{draft ? "Refresh from my plan" : "Compose my studio note"}</button>{draft && <div className="ds-field mt-ds-lg"><label htmlFor="studio-note-draft" className="ds-field-label">Your editable studio note</label><textarea id="studio-note-draft" ref={field} rows={10} value={draft} onChange={event => setDraft(event.target.value)} className="ds-input type-body min-h-48 w-full" /><div className="mt-ds-md flex flex-wrap gap-ds-md"><button type="button" onClick={() => void copy()} className="ds-button ds-button-primary min-h-12 gap-ds-sm"><Copy size={16} aria-hidden="true" />Copy studio note</button><Link to="/request-quote" className="ds-button ds-button-secondary min-h-12">Open inquiry form</Link></div></div>}<p role="status" className="type-body mt-ds-md text-muted-foreground">{message}</p></section>;
}

export function SupportFinder() {
  const [support, setSupport] = useState<"rentals" | "design" | "both">("rentals");
  return <section aria-labelledby="support-finder-title" className="border border-border p-ds-lg lg:p-ds-xl"><span className="type-caption text-muted-foreground">A MORE PERSONAL STARTING POINT</span><h4 id="support-finder-title" className="type-heading mt-ds-sm">Where shall we begin?</h4><p className="type-body mt-ds-md text-muted-foreground">Whether you have the whole room in mind or just one beautiful detail, choose the conversation you need.</p><fieldset className="mt-ds-lg"><legend className="type-label mb-ds-sm">I’m looking for</legend><div className="ds-radio-group grid gap-ds-sm sm:grid-cols-3"><label className="ds-radio min-h-12 border border-border p-ds-md"><input type="radio" name="support-direction" checked={support === "rentals"} onChange={() => setSupport("rentals")} /><span className="type-label">Rental pieces</span></label><label className="ds-radio min-h-12 border border-border p-ds-md"><input type="radio" name="support-direction" checked={support === "design"} onChange={() => setSupport("design")} /><span className="type-label">Design guidance</span></label><label className="ds-radio min-h-12 border border-border p-ds-md"><input type="radio" name="support-direction" checked={support === "both"} onChange={() => setSupport("both")} /><span className="type-label">A little of both</span></label></div></fieldset><p className="type-body mt-ds-lg text-muted-foreground">{support === "rentals" ? "Start with published pieces, compare the details, and gather a rental quote at your own pace." : support === "design" ? "Bring your mood, venue, and questions to the studio. Custom design, scope, and pricing are confirmed in conversation." : "Keep your favorite pieces in a notebook, then discuss the wider design with the studio. Gallery styling is inspiration, not included inventory."}</p><Link to={support === "rentals" ? "/rentals" : "/request-quote"} className="ds-button ds-button-primary mt-ds-lg min-h-12 gap-ds-sm">{support === "rentals" ? "Explore rental pieces" : "Begin a studio conversation"}<ArrowUpRight size={16} aria-hidden="true" /></Link></section>;
}
