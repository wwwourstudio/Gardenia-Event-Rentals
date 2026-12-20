import { useState } from "react";
import { CircleAlert, ClipboardCheck, Plus } from "lucide-react";
import { useGardeniaEdit } from "../../lib/gardenia-edit";
import { useRentals } from "../../lib/rental-store";
import { venueFindings } from "../../lib/venue-lens";
import type { VenueRules } from "../../lib/celebration-notebook";

export function VenueLens() {
  const { venueRules, setVenueRules, ideas } = useGardeniaEdit();
  const { products, cart, eventPlan, setEventPlan } = useRentals();
  const [message, setMessage] = useState("");
  const chosen = products.filter(product => product.active && (cart.some(line => line.productId === product.id) || ideas.some(idea => idea.kind === "product" && idea.id === product.id)));
  const findings = venueFindings(chosen, eventPlan.setting, venueRules);
  const addQuestions = () => {
    setEventPlan(previous => {
      const additions = findings.map(finding => finding.question).filter(question => !previous.notes.includes(question));
      return additions.length ? { ...previous, notes: [previous.notes.trim(), ...additions].filter(Boolean).join("\n") } : previous;
    });
    setMessage("Questions are in your event notes for review. Nothing has been sent to the studio.");
  };
  return <section aria-labelledby="venue-lens-title" className="border border-border bg-background p-ds-lg lg:p-ds-xl">
    <span className="type-caption flex items-center gap-ds-sm text-muted-foreground"><ClipboardCheck size={16} aria-hidden="true" />THE VENUE LENS</span>
    <h4 id="venue-lens-title" className="type-heading mt-ds-sm text-balance">Beautiful here. Practical there.</h4>
    <p className="type-body mt-ds-md text-muted-foreground">A practical review of your quoted and saved pieces. Tell us what you know; leave the rest open.</p>
    <div className="mt-ds-lg grid gap-ds-md sm:grid-cols-3">
      <div className="ds-field"><label htmlFor="lens-flame" className="ds-field-label">Open flames</label><select id="lens-flame" value={venueRules.flame} onChange={event => setVenueRules({ ...venueRules, flame: event.target.value as VenueRules["flame"] })} className="ds-input min-h-12 w-full"><option value="unknown">Not yet known</option><option value="permitted">Venue permits</option><option value="restricted">Restricted</option></select></div>
      <div className="ds-field"><label htmlFor="lens-access" className="ds-field-label">Venue access</label><select id="lens-access" value={venueRules.access} onChange={event => setVenueRules({ ...venueRules, access: event.target.value as VenueRules["access"] })} className="ds-input min-h-12 w-full"><option value="unknown">Not yet known</option><option value="level">Level access</option><option value="restricted">Steps / narrow</option></select></div>
      <div className="ds-field"><label htmlFor="lens-weather" className="ds-field-label">Weather backup</label><select id="lens-weather" value={venueRules.weather} onChange={event => setVenueRules({ ...venueRules, weather: event.target.value as VenueRules["weather"] })} className="ds-input min-h-12 w-full"><option value="unknown">Not yet known</option><option value="covered">Covered backup</option><option value="exposed">No cover</option></select></div>
    </div>
    <ul className="mt-ds-xl divide-y divide-border">
      {findings.map((finding, index) => <li key={finding.id} className={`flex items-start gap-ds-md py-ds-lg ${finding.className}`}><CircleAlert size={18} className="mt-ds-xs shrink-0 text-muted-foreground" aria-hidden="true" /><div><h5 className="type-label" data-caution={finding.caution}>{finding.title}</h5><p className="type-body mt-ds-sm text-pretty text-muted-foreground">{finding.detail}</p></div></li>)}
    </ul>
    <button type="button" onClick={addQuestions} className="ds-button ds-button-secondary min-h-12 gap-ds-sm"><Plus size={16} aria-hidden="true" />Add questions to my brief</button>
    {message && <p role="status" className="type-body mt-ds-md text-muted-foreground">{message}</p>}
  </section>;
}
