import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, BrainCircuit, Check, FileText, LoaderCircle } from "lucide-react";
import { useRentals, money } from "../../lib/rental-store";
import { useStudio } from "../../lib/studio-store";
import { inventoryUsage } from "../../lib/inventory-calendar";
import { defaultEventPlan, rentalRate } from "../../lib/quote";
import { validSceneDate } from "../../lib/gardenia-intelligence";
import { editMoods, matchRentalPieces, moodFromText, type EditMood } from "../../lib/gardenia-matching";
import type { QuoteRequest } from "../../lib/quote-requests";
import { currencyCents } from "../../lib/rental-pricing";
import { confirmAction } from "../ConfirmDialog";

export function RequestIntelligence({ request, onDirty }: { request: QuoteRequest; onDirty: (dirty: boolean) => void }) {
  const { products, orders, blocks, settings } = useRentals();
  const studio = useStudio();
  const [mood, setMood] = useState<EditMood>(() => moodFromText(request.vision || ""));
  const [draft, setDraft] = useState("");
  const [draftVersion, setDraftVersion] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const validDate = validSceneDate(request.date);
  const comparisonOrders = orders.filter(order => !order.sample && order.id !== request.orderId);
  const remaining = (id: string) => {
    const product = products.find(item => item.id === id);
    return product ? inventoryUsage(product, request.date, comparisonOrders, blocks).remaining : 0;
  };
  const quantities = new Map<string, number>();
  request.items.forEach(item => quantities.set(item.productId, (quantities.get(item.productId) || 0) + item.quantity));
  const checks = request.items.map((item, index) => {
    const product = products.find(product => product.id === item.productId);
    const missing = !product || !product.active;
    const needed = quantities.get(item.productId) || 0;
    const invalidQuantity = !Number.isSafeInteger(item.quantity) || item.quantity <= 0;
    const short = !missing && validDate && remaining(item.productId) < needed;
    const currentRate = product ? rentalRate(product, validDate ? request.date : "") : null;
    const invalidRate = item.unitPrice === null || currencyCents(item.unitPrice) === null || currentRate === null || !Number.isFinite(currentRate);
    const changed = currentRate !== null && item.unitPrice !== null && Math.abs(item.unitPrice - currentRate) > 0.005;
    return { id: `${item.productId}-${index}`, name: item.name, issue: missing || short || changed || invalidQuantity || invalidRate, detail: missing ? "Not in the active catalog" : invalidQuantity ? "Requested quantity needs correction" : invalidRate ? "Saved or current rates need studio review; no price match is verified" : short ? `${needed} requested · ${remaining(item.productId)} locally available` : changed ? `Saved rate ${money(item.unitPrice!)} · current ${money(currentRate!)}` : validDate ? `${needed} requested · ${remaining(item.productId)} locally available` : "Select a current or future date to check availability", className: product?.className || "" };
  });
  const candidates = matchRentalPieces({ products, cart: request.items.map(item => ({ productId: item.productId, quantity: item.quantity })), plan: { ...defaultEventPlan, focus: [], eventType: request.occasion || "", guests: request.guests || "", style: editMoods[mood].style }, venue: request.venue || "", mood, sourceText: request.vision || "", sourceLabel: "Shares catalog terms with the saved event vision.", dismissed: [], hasDate: validDate, available: remaining, eventDate: validDate ? request.date : "" }).filter(item => !validDate || (item.remaining ?? 0) > 0).slice(0, 3);
  const questions: string[] = [];
  if (!validDate) questions.push("What current or future event date should we check? If your date is flexible, which dates are you considering?");
  if (!request.venue?.trim()) questions.push("Could you share the venue name and full event location?");
  if (!request.guests) questions.push("How many guests are you planning to welcome?");
  if (!request.items.length) questions.push("Which rental pieces and quantities would you like us to review?");
  if (checks.some(item => item.issue)) questions.push("May we review the requested pieces, quantities, and current rates with you before preparing the proposal?");
  if (!["pickup", "Pickup requested"].includes(request.fulfillment)) questions.push("Does the venue have delivery access, setup windows, anchoring, or candle restrictions we should know about?");
  const version = JSON.stringify([request.updated, checks, mood, candidates.map(item => [item.product.id, item.remaining, item.product.price, item.product.priceRules])]);
  const stale = !!draft && draftVersion !== version;
  const draftId = `gardenia-request-followup-${request.id}`;
  const existing = studio.messages.find(item => item.id === draftId);
  const unsaved = !!draft && !saved && !existing;
  useEffect(() => { onDirty(unsaved); }, [unsaved, onDirty]);
  useEffect(() => () => onDirty(false), [onDirty]);
  const generate = async () => {
    if (draft && !(await confirmAction({ title: "Replace reply draft?", message: "Replace your current reply draft with a fresh version from this request?", confirmLabel: "Replace draft", cancelLabel: "Keep draft", destructive: true }))) return;
    setDraft([`Hello ${request.name.split(" ")[0] || "there"},`, "Thank you for sharing the first details of your celebration with Gardenia. We would love to help you shape a considered rental direction.", candidates.length ? `Pieces we can explore together include ${candidates.map(item => item.product.name).join(", ")}. These are styling suggestions, not reserved items.` : "We will review the collection with your event details before suggesting specific pieces.", questions.length ? `Before we prepare a proposal:\n${questions.map(question => `• ${question}`).join("\n")}` : "We will review the requested quantities, venue suitability, and event details together before finalizing a proposal.", "Availability, delivery eligibility, final charges, and payment terms require studio confirmation. This conversation does not confirm a booking.", "With care,\nGardenia"].join("\n\n"));
    setDraftVersion(version); setError(""); setSaved(false);
  };
  const save = async () => {
    if (busy || stale || !draft.trim() || existing) return;
    setBusy(true); setError("");
    try {
      await studio.saveMessage({ id: draftId, clientId: studio.clients.find(client => client.email.toLowerCase() === request.email.toLowerCase())?.id || "", email: request.email, name: request.name, subject: `Your Gardenia celebration · ${request.id}`, body: draft.trim(), date: new Date().toISOString(), folder: "Drafts", status: "Draft" });
      setSaved(true);
    } catch (failure) { setError((failure as Error).message || "The draft could not be saved. Your text remains here."); }
    finally { setBusy(false); }
  };
  return <details className="border-b border-border bg-secondary/50">
    <summary className="type-label flex min-h-12 cursor-pointer items-center justify-between gap-ds-md p-ds-lg"><span className="flex items-center gap-ds-sm"><BrainCircuit size={17} aria-hidden="true" />Proposal preflight</span><span className="type-caption text-muted-foreground">{checks.some(item => item.issue) ? "Review needed" : "Inspect context + reply"}</span></summary>
    <div className="space-y-ds-lg border-t border-border p-ds-lg">
      <p className="type-body text-muted-foreground">JEPA-inspired local guidance connects this request to the catalog, calendar, and correspondence. No private request details are sent to a model.</p>
      {checks.length > 0 && <section aria-label="Requested item checks"><h3 className="type-label">Check the requested pieces</h3><ul className="mt-ds-md divide-y divide-border">{checks.map((item, index) => <li key={item.id} className={`py-ds-sm ${item.className}`}><h4 className="type-label">{item.name}</h4><p data-issue={item.issue} className="type-body mt-ds-xs text-muted-foreground data-[issue=true]:text-destructive">{item.detail}</p></li>)}</ul></section>}
      <div className="ds-field"><label htmlFor={`request-mood-${request.id}`} className="ds-field-label">Styling direction to explore</label><select id={`request-mood-${request.id}`} value={mood} onChange={event => setMood(event.target.value as EditMood)} className="ds-input w-full"><option value="romantic">Timeless romance</option><option value="garden">Garden poetry</option><option value="sculptural">Sculpted simplicity</option><option value="candlelit">After the last light</option></select><p className="type-caption text-muted-foreground">Text-based starting direction, not an inferred client preference. Adjust before preparing a reply.</p></div>
      <section aria-label="Complementary catalog pieces"><h3 className="type-label">A grounded complementary direction</h3>{candidates.length ? <ul className="mt-ds-md space-y-ds-md">{candidates.map((item, index) => <li key={item.product.id} className={`border-l border-border pl-ds-md ${item.className}`}><h4 className="type-label"><Link to={`/rentals/${encodeURIComponent(item.product.id)}`} className="inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4">{item.product.name}<ArrowUpRight size={14} aria-hidden="true" /></Link></h4><p className="type-body text-muted-foreground">{item.reasons.join(" ")}</p><p className="type-body mt-ds-xs">{`${money(rentalRate(item.product, validDate ? request.date : ""))} / rental unit`}</p></li>)}</ul> : <p className="type-body mt-ds-sm text-muted-foreground">No suitable published complements found. Ask the studio rather than inventing a piece.</p>}</section>
      {!settings.originConfirmed && <p className="type-body text-warning-foreground">Delivery origin is not confirmed. Do not promise 25-mile eligibility from the venue text alone.</p>}
      <p className="type-caption text-muted-foreground">Local stock check only. A linked order’s own allocation is excluded from this request’s capacity check. Nothing is added, reserved, or repriced.</p>
      {existing || saved ? <div role="status" className="border border-border bg-success p-ds-md text-success-foreground"><p className="type-label flex items-center gap-ds-sm"><Check size={16} aria-hidden="true" />A follow-up draft is saved</p><p className="type-body mt-ds-sm">{studio.cloud ? "Saved in configured Firebase correspondence. Nothing was sent." : "Saved in this device’s correspondence. Nothing was sent."}</p><Link to={`/dashboard/email?draft=${encodeURIComponent(draftId)}`} className="type-label mt-ds-sm inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4">Review in correspondence<ArrowUpRight size={14} aria-hidden="true" /></Link></div> : <><button type="button" disabled={busy} onClick={() => { void generate(); }} className="ds-button ds-button-secondary min-h-12 gap-ds-sm"><FileText size={16} aria-hidden="true" /><span>{draft ? "Refresh reply from request" : "Prepare a follow-up draft"}</span></button>{draft && <div className="ds-field"><label htmlFor={`request-reply-${request.id}`} className="ds-field-label">Reply draft · review before saving</label><textarea id={`request-reply-${request.id}`} value={draft} onChange={event => setDraft(event.target.value)} rows={12} className="ds-input w-full" />{stale && <p role="status" className="type-body text-warning-foreground">The request, direction, or catalog checks changed. Refresh the reply before saving.</p>}<button type="button" disabled={busy || stale || !draft.trim()} onClick={() => void save()} className="ds-button ds-button-primary mt-ds-md min-h-12 gap-ds-sm">{busy && <LoaderCircle size={16} className="animate-spin motion-reduce:animate-none" aria-hidden="true" />}<span>{busy ? "Saving draft…" : "Save to correspondence"}</span></button></div>}</>}
      {error && <p role="alert" className="type-body text-destructive">{error}</p>}
    </div>
  </details>;
}
