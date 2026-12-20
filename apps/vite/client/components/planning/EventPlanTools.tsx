import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Calculator, Download, Copy } from "lucide-react";
import { displayDate, useRentals } from "../../lib/rental-store";
import { isEventDate, isGuestCount } from "../../lib/public-validation";
import { useBriefPdf } from "../../lib/use-brief-pdf";

const checklistKey = "gardenia-planning-checklist-v1";

export function EventPlanTools() {
  const { cart, products, eventPlan, setEventPlan, eventDate, address } = useRentals();
  const { exportPdf, exporting } = useBriefPdf();
  const [seats, setSeats] = useState("8");
  const [message, setMessage] = useState("");
  const [tableNotice, setTableNotice] = useState("");
  const [storageError, setStorageError] = useState(false);
  const [checked, setChecked] = useState<string[]>(() => {
    try { const saved: unknown = JSON.parse(localStorage.getItem(checklistKey) || "[]"); return Array.isArray(saved) ? saved.filter((value): value is string => typeof value === "string") : []; }
    catch { return []; }
  });
  useEffect(() => {
    try { localStorage.setItem(checklistKey, JSON.stringify(checked)); setStorageError(false); }
    catch { setStorageError(true); }
  }, [checked]);
  const toggle = (id: string) => setChecked(previous => previous.includes(id) ? previous.filter(value => value !== id) : [...previous, id]);
  const validGuests = isGuestCount(eventPlan.guests, 10000);
  const validSeats = isGuestCount(seats, 100);
  const tables = validGuests && validSeats ? Math.ceil(Number(eventPlan.guests) / Number(seats)) : null;
  const completed = ["venue", "measurements", "logistics", "review"].filter(id => checked.includes(id)).length;
  const brief = () => [
    "GARDENIA / MY EVENT BRIEF", "Planning draft — not a reservation or a submitted request.", "",
    `Occasion: ${eventPlan.eventName || eventPlan.eventType}`,
    `Date: ${isEventDate(eventDate) ? displayDate(eventDate) : "To be confirmed"}`,
    `Venue: ${address || "To be confirmed"}`,
    `Guests: ${validGuests ? eventPlan.guests : "To be confirmed"}`,
    `Planned tables: ${eventPlan.tables || "To be confirmed"}`,
    `Setting: ${eventPlan.setting}`, `Preference: ${eventPlan.fulfillment}`, `Style: ${eventPlan.style}`,
    "", "RENTAL SELECTIONS",
    ...(cart.length ? cart.map(line => `${line.quantity} × ${products.find(product => product.id === line.productId)?.name || line.productId}`) : ["No rental pieces selected yet."]),
    "", "NOTES", eventPlan.notes || "No notes yet.", "", "VENUE CHECKLIST",
    `${checked.includes("venue") ? "[x]" : "[ ]"} Check venue rules for flames and installations`,
    `${checked.includes("measurements") ? "[x]" : "[ ]"} Confirm layout and measurements`,
    `${checked.includes("logistics") ? "[x]" : "[ ]"} Confirm access and setup windows`,
    `${checked.includes("review") ? "[x]" : "[ ]"} Review selections with Gardenia`,
    "", "Rental stock, pricing, delivery eligibility and suitability require studio confirmation.",
    "Gardenia Event Decor / gardeniaeventdecor@gmail.com / (469) 995-5226",
  ].join("\n");
  const download = async () => {
    setMessage("Preparing your beautifully formatted PDF…");
    try {
      if (await exportPdf("gardenia-event-brief.pdf", checked)) setMessage("Your PDF download has started. Print it or share it with your planner; nothing has been sent to the studio.");
    } catch { setMessage("We couldn’t prepare the PDF. Your plan is unchanged. Try again or copy your brief instead."); }
  };
  const copy = async () => {
    try { await navigator.clipboard.writeText(brief()); setMessage("Brief copied. Paste it into a message for your planner or the studio."); }
    catch { setMessage("Clipboard access is unavailable. Download your brief instead."); }
  };
  return <div className="min-w-0 space-y-ds-xl">
    <section aria-labelledby="table-tool-title" className="border border-border bg-secondary p-ds-lg sm:p-ds-xl">
      <span className="type-caption inline-flex items-center gap-ds-sm text-muted-foreground"><Calculator size={16} aria-hidden="true" />02 / TABLE PLANNER</span>
      <h2 id="table-tool-title" className="type-heading mt-ds-sm">Room for everyone.</h2>
      <p className="type-body mt-ds-md text-muted-foreground">Estimate dining tables from your guest count. Your venue can confirm the right layout.</p>
      <div className="mt-ds-lg grid grid-cols-2 items-end gap-ds-lg">
        <div className="ds-field"><label htmlFor="planner-seats" className="ds-field-label">Guests per table</label><input id="planner-seats" type="number" min="1" max="100" step="1" inputMode="numeric" value={seats} onChange={event => { setSeats(event.target.value); setTableNotice(""); }} className="ds-input planning-input" aria-invalid={!!seats && !validSeats} aria-describedby={!validSeats ? "planner-seats-help" : undefined} /></div>
        <div><output className="type-heading block tabular-nums" aria-live="polite" aria-label="Estimated dining tables">{tables ?? "—"}</output><span className="type-caption text-muted-foreground">dining tables</span></div>
      </div>
      {!validSeats && <p id="planner-seats-help" className="type-caption mt-ds-sm text-destructive">Enter 1–100 guests per table.</p>}
      <p className="type-caption mt-ds-md text-muted-foreground">{tables ? `${eventPlan.guests} guests ÷ ${seats} per table, rounded up. Excludes service and display tables.` : "Add your guest count and seats per table to calculate."}</p>
      <button type="button" disabled={!tables} onClick={() => { if (tables) { setEventPlan(previous => ({ ...previous, tables: String(tables) })); setTableNotice(`${tables} dining tables added to your event brief. Rental selections are unchanged.`); } }} className="ds-button ds-button-secondary mt-ds-lg min-h-12 whitespace-normal">Use this table count</button>
      <p className="type-caption mt-ds-sm text-muted-foreground" role="status">{tableNotice || (eventPlan.tables ? `Current brief: ${eventPlan.tables} tables. This tool does not add rental pieces.` : "A planning estimate, not a capacity or inventory check.")}</p>
    </section>
    <section aria-labelledby="planner-checklist-title" className="border border-border p-ds-lg sm:p-ds-xl">
      <div className="flex items-center justify-between gap-ds-md"><span className="type-caption text-muted-foreground">03 / BEFORE YOU BOOK</span><output className="type-caption text-muted-foreground" aria-live="polite">{`${completed} of 4 checked`}</output></div>
      <h2 id="planner-checklist-title" className="type-heading mt-ds-sm">The practical details.</h2>
      <div className="mt-ds-lg divide-y divide-border">
        <label className="type-label flex min-h-14 cursor-pointer items-center gap-ds-md py-ds-md"><input type="checkbox" className="size-4 shrink-0 accent-primary" checked={checked.includes("venue")} onChange={() => toggle("venue")} />Check flame & installation rules</label>
        <label className="type-label flex min-h-14 cursor-pointer items-center gap-ds-md py-ds-md"><input type="checkbox" className="size-4 shrink-0 accent-primary" checked={checked.includes("measurements")} onChange={() => toggle("measurements")} />Confirm layout & measurements</label>
        <label className="type-label flex min-h-14 cursor-pointer items-center gap-ds-md py-ds-md"><input type="checkbox" className="size-4 shrink-0 accent-primary" checked={checked.includes("logistics")} onChange={() => toggle("logistics")} />Confirm access & setup windows</label>
        <label className="type-label flex min-h-14 cursor-pointer items-center gap-ds-md py-ds-md"><input type="checkbox" className="size-4 shrink-0 accent-primary" checked={checked.includes("review")} onChange={() => toggle("review")} />Review selections with Gardenia</label>
      </div>
      {storageError && <p role="alert" className="type-caption mt-ds-md text-destructive">Your browser can’t save this checklist. Download your brief before leaving.</p>}
    </section>
    <section aria-labelledby="planner-export-title" className="border border-border p-ds-lg sm:p-ds-xl">
      <h2 id="planner-export-title" className="type-heading">Keep it together.</h2>
      <p className="type-body mt-ds-md text-muted-foreground">A thoughtfully designed PDF with your event details, rental selections, notes, and checklist. Ready to print or share.</p>
      <div className="mt-ds-lg flex flex-wrap gap-ds-md"><button type="button" onClick={download} disabled={exporting} aria-busy={exporting} className="ds-button ds-button-primary min-h-12 gap-ds-sm"><Download size={16} aria-hidden="true" />{exporting ? "Preparing PDF…" : "Download PDF brief"}</button><button type="button" onClick={copy} className="ds-button ds-button-secondary min-h-12 gap-ds-sm"><Copy size={16} aria-hidden="true" />Copy brief</button></div>
      <p className="type-caption mt-ds-md text-muted-foreground" role="status">{message || "Nothing is sent automatically. Share your brief when you’re ready."}</p>
      <Link to={cart.length ? "/quote" : "/rentals#rental-collection"} className="type-label mt-ds-md inline-flex min-h-11 items-center gap-ds-md border-b border-border hover:border-foreground"><span>{cart.length ? "Review selected rentals" : "Find pieces for your plan"}</span><ArrowUpRight size={16} aria-hidden="true" /></Link>
    </section>
  </div>;
}
