import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { AlertCircle, ArrowLeft, ArrowRight, ArrowUpRight, Check, Copy, Mail, Save } from "lucide-react";
import { contactEmail } from "../lib/gardenia-editorial";
import { dateAfter, useRentals } from "../lib/rental-store";
import { captureLocalInquiry } from "../lib/studio-data";
import { ContactInquiryAside } from "./ContactSections";
import { fieldFeedback, focusPublicField, isContactEmail, isEventDate, isGuestCount, isOptionalPhone, type PublicFieldIssues } from "../lib/public-validation";
import { useUnsavedWork } from "../lib/use-unsaved-work";
import { rentalInquiryReasons } from "../lib/rental-pricing";
import { confirmAction } from "./ConfirmDialog";

type InquiryFields = {
  name: string; email: string; phone: string; service: string;
  occasion: string; guests: string; budget: string; message: string;
};
type SavedInquiry = { fields: InquiryFields; date: string; venue: string; dateUndecided: boolean };
const emptyFields: InquiryFields = { name: "", email: "", phone: "", service: "", occasion: "", guests: "", budget: "", message: "" };
const draftKey = "gardenia-contact-draft-v2";
const stepTitles = ["Your event", "Your details", "Review & send"];
const stepDescriptions = [
  "Choose a service and share the essentials.",
  "A little about you and what you’re imagining.",
  "One last look before sending from your email app.",
];

function readSavedInquiry(): SavedInquiry | null {
  try {
    const saved = JSON.parse(localStorage.getItem(draftKey) || "null");
    if (!saved?.fields || !Object.keys(emptyFields).every(key => typeof saved.fields[key] === "string")) return null;
    if (typeof saved.date !== "string" || typeof saved.venue !== "string" || typeof saved.dateUndecided !== "boolean") return null;
    return saved as SavedInquiry;
  } catch { return null; }
}

function readableDate(value: string) {
  const date = new Date(`${value}T12:00:00`);
  return Number.isNaN(date.getTime()) ? "Still deciding" : new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric", year: "numeric" }).format(date);
}

function InquiryErrors({ issues }: { issues: PublicFieldIssues }) {
  const entries = Object.entries(issues).filter((entry): entry is [string, string] => Boolean(entry[1]));
  if (!entries.length) return null;
  return <div role="alert" className="mb-ds-xl border-l-2 border-destructive bg-destructive/5 p-ds-md">
    <p className="type-label flex items-start gap-ds-sm text-destructive"><AlertCircle size={18} className="shrink-0" aria-hidden="true" /><span>{entries.length === 1 ? "Check this detail to continue." : `Check these ${entries.length} details to continue.`}</span></p>
    <ul className="mt-ds-sm">
      {entries.map(([id, message], index) => <li key={id} id={`${id}-error`} className={`contact-issue-${index}`}>
        <a href={`#${id}`} onClick={event => { event.preventDefault(); focusPublicField(id); }} className="type-body inline-flex min-h-11 max-w-full items-center text-destructive underline underline-offset-4">{message}</a>
      </li>)}
    </ul>
    <p className="type-caption mt-ds-sm text-muted-foreground">Your details have been kept.</p>
  </div>;
}

export function ContactInquiry() {
  const { eventDate, setEventDate, address, setAddress, products } = useRentals();
  const [params] = useSearchParams();
  const [fields, setFields] = useState<InquiryFields>(() => ({
    ...emptyFields,
    message: (() => { const product = products.find(item => item.active && item.id === params.get("product")); return product ? [`I’m interested in ${product.name} (${product.id}). Please confirm the rental rate, available quantity, dimensions and inclusions for my event.`, ...rentalInquiryReasons(product), "Requested quantity / finish: please discuss with me.", "Please also confirm delivery, setup and return arrangements. I understand this inquiry does not reserve inventory."].join("\n\n") : ""; })(),
    service: params.get("service") === "floral" ? "Floral design" : params.get("service") === "design" ? "Event design & décor" : params.get("service") === "rentals" ? "Rentals" : "",
    occasion: params.get("occasion") === "wedding" ? "Wedding" : params.get("occasion") === "social" ? "Social celebration" : params.get("occasion") === "corporate" ? "Corporate event" : "",
  }));
  const [step, setStep] = useState(0);
  const [furthestStep, setFurthestStep] = useState(0);
  const [dateUndecided, setDateUndecided] = useState(false);
  const [savedAvailable, setSavedAvailable] = useState(() => Boolean(readSavedInquiry()));
  const [saveMessage, setSaveMessage] = useState("");
  const [error, setError] = useState("");
  const [issues, setIssues] = useState<PublicFieldIssues>({});
  const [copying, setCopying] = useState(false);
  const copyLock = useRef(false);
  const [draft, setDraft] = useState<{ subject: string; body: string } | null>(null);
  const [copyState, setCopyState] = useState<"idle" | "copied" | "error">("idle");
  const [handoff, setHandoff] = useState(false);
  const signature = JSON.stringify({ fields, date: eventDate, venue: address, dateUndecided });
  const initialSignature = useRef(signature);
  const [savedSignature, setSavedSignature] = useState("");
  const unsaved = signature !== initialSignature.current && signature !== savedSignature;
  useUnsavedWork(unsaved && !handoff, "Your contact inquiry has unsaved changes. Choose Cancel to save a device draft or copy the complete request before leaving.");
  const formRef = useRef<HTMLFormElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const initialMount = useRef(true);
  const recordedDraft = useRef("");
  const mailto = draft ? `mailto:${contactEmail}?subject=${encodeURIComponent(draft.subject)}&body=${encodeURIComponent(draft.body)}` : "";
  useEffect(() => {
    // Event logistics are shared with rentals and may change in another tab.
    // Never keep a prepared email that no longer matches the reviewed details.
    setDraft(null); setHandoff(false);
    setStep(previous => previous === 2 ? 0 : previous);
  }, [eventDate, address]);

  useEffect(() => {
    if (initialMount.current) { initialMount.current = false; return; }
    // Validation owns focus when returning to a step with an invalid field.
    if (Object.values(issues).some(Boolean)) return;
    const frame = window.requestAnimationFrame(() => {
      headingRef.current?.focus({ preventScroll: true });
      headingRef.current?.scrollIntoView({ block: "nearest", behavior: "instant" as ScrollBehavior });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [step]);

  function update(key: keyof InquiryFields, value: string) {
    setFields(current => ({ ...current, [key]: value }));
  }

  function goToStep(value: number) {
    setError("");
    setIssues({});
    setStep(value);
  }

  function saveDraft() {
    try {
      localStorage.setItem(draftKey, JSON.stringify({ fields, date: eventDate, venue: address, dateUndecided }));
      setSavedSignature(signature);
      setSavedAvailable(true);
      setSaveMessage("Saved on this device, not sent. Avoid shared devices.");
    } catch { setSaveMessage("Couldn’t save. Your details are here; continue to review or copy."); }
  }

  async function restoreDraft() {
    const saved = readSavedInquiry();
    if (!saved) { setSavedAvailable(false); setSaveMessage("The saved draft is no longer available."); return; }
    if (unsaved && !(await confirmAction("Replace your current unsaved inquiry with the saved device draft?"))) return;
    setFields(saved.fields);
    setEventDate(saved.date);
    setAddress(saved.venue);
    setDateUndecided(saved.dateUndecided);
    setSavedSignature(JSON.stringify({ fields: saved.fields, date: saved.date, venue: saved.venue, dateUndecided: saved.dateUndecided }));
    setDraft(null);
    setFurthestStep(0);
    goToStep(0);
    setSaveMessage("Your draft is restored. Please check the details, including your event date.");
  }

  function deleteSavedDraft() {
    try {
      localStorage.removeItem(draftKey);
      setSavedSignature("");
      setSavedAvailable(false);
      setSaveMessage("Saved draft deleted. The details in your current form have been kept.");
    } catch { setSaveMessage("This browser couldn’t delete the draft. Check your browser’s storage settings."); }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (step === 2) return;
    if (!checkDetails(step === 1)) return;
    if (step === 0) {
      setFurthestStep(current => Math.max(current, 1));
      goToStep(1);
      return;
    }
    if (step !== 1) return;
    const subject = `A Gardenia celebration — ${fields.name.trim()}`;
    const body = [
      "HELLO, GARDENIA", "", "I’d love to talk about a celebration.", "",
      `Name: ${fields.name.trim()}`, `Email: ${fields.email.trim()}`, `Phone: ${fields.phone.trim() || "Not provided"}`,
      `Interested in: ${fields.service}`, `Occasion: ${fields.occasion}`,
      `Event date: ${dateUndecided ? "Still deciding" : eventDate || "Still deciding"}`, `Venue / city: ${address.trim() || "Still deciding"}`,
      `Guest count: ${fields.guests || "Still deciding"}`, `Décor / rental budget: ${fields.budget.trim() || "Not specified"}`,
      "", "MY VISION", fields.message.trim(), "", "This is an inquiry, not a confirmed reservation.",
    ].join("\n");
    setCopyState("idle");
    setHandoff(false);
    setDraft({ subject, body });
    goToStep(2);
  }

  function checkDetails(includeContact: boolean) {
    const found: PublicFieldIssues = {};
    if (!fields.service) found["inquiry-service"] = "Service: choose an option.";
    if (!fields.occasion) found["inquiry-occasion"] = "Occasion: choose an event type.";
    if (fields.guests && !isGuestCount(fields.guests)) found["inquiry-guests"] = "Guests: use 1–100,000, no decimals.";
    if (!dateUndecided && eventDate && !isEventDate(eventDate)) found["inquiry-date"] = "Event date: choose today or later.";
    if (address.length > 250) found["inquiry-venue"] = "Venue or city: use 250 characters max.";
    const eventIssue = Object.keys(found)[0];
    if (includeContact && !eventIssue) {
      if (!fields.name.trim()) found["inquiry-name"] = "Full name: enter your name.";
      else if (fields.name.length > 120) found["inquiry-name"] = "Full name: use 120 characters max.";
      if (!isContactEmail(fields.email)) found["inquiry-email"] = fields.email.trim() ? "Email: use a valid email address." : "Email: enter your email address.";
      if (!isOptionalPhone(fields.phone)) found["inquiry-phone"] = "Phone: use 7–15 digits.";
      if (!fields.message.trim()) found["inquiry-message"] = "Your vision: add a few details.";
      else if (fields.message.length > 3000) found["inquiry-message"] = "Your vision: use 3,000 characters max.";
    }
    setIssues(found); setError("");
    const first = Object.keys(found)[0];
    if (!first) return true;
    setStep(eventIssue ? 0 : 1);
    focusPublicField(first);
    return false;
  }

  function recordEmailHandoff() {
    if (!draft) return;
    setHandoff(true);
    if (recordedDraft.current === draft.body) return;
    try {
      captureLocalInquiry({ name: fields.name.trim(), email: fields.email.trim(), phone: fields.phone, date: dateUndecided ? "" : eventDate, venue: address, subject: draft.subject, body: draft.body });
      recordedDraft.current = draft.body;
    } catch { /* Opening the visitor’s email app must not depend on local storage. */ }
  }

  async function copyInquiry() {
    if (!draft || copyLock.current) return;
    copyLock.current = true; setCopying(true);
    try {
      await navigator.clipboard.writeText(`To: ${contactEmail}\nSubject: ${draft.subject}\n\n${draft.body}`);
      setCopyState("copied");
    } catch { setCopyState("error"); }
    finally { copyLock.current = false; setCopying(false); }
  }

  return (
    <section id="inquiry" aria-labelledby="inquiry-intro-title" className="scroll-mt-ds-3xl bg-secondary/50 py-ds-2xl lg:py-ds-3xl">
      <div className="contact-inquiry-layout editorial-shell grid items-start gap-ds-2xl xl:grid-cols-12">
        <ContactInquiryAside />
        <div className="contact-form-column min-w-0 xl:col-span-7 xl:col-start-6">
          <form ref={formRef} noValidate onSubmit={submit} onChange={event => {
            setDraft(null); setHandoff(false); setError(""); setSaveMessage(""); setCopyState("idle");
            const target = event.target as HTMLInputElement;
            const fieldId = target.name === "service" ? "inquiry-service" : target.id;
            setIssues(current => {
              const remaining = { ...current };
              delete remaining[fieldId];
              if (fieldId === "inquiry-date-undecided") delete remaining["inquiry-date"];
              return remaining;
            });
          }} aria-labelledby="inquiry-title" aria-describedby="inquiry-email-note inquiry-required-note" className="min-w-0 border border-border bg-background p-ds-lg md:p-ds-xl xl:p-ds-2xl">
            <nav aria-label="Inquiry steps" className="mb-ds-xl">
              <ol className="grid grid-cols-3 gap-ds-md">
                <li><button type="button" aria-current={step === 0 ? "step" : undefined} onClick={() => goToStep(0)} className="type-label flex min-h-12 w-full flex-col items-start gap-ds-xs border-t-2 border-border py-ds-md text-left text-muted-foreground enabled:hover:bg-secondary/50 aria-[current=step]:border-primary aria-[current=step]:text-foreground"><span className="type-caption flex w-full items-center justify-between gap-ds-xs">01{step > 0 && <Check size={14} aria-hidden="true" />}</span><span>Event</span></button></li>
                <li><button type="button" disabled={furthestStep < 1} aria-current={step === 1 ? "step" : undefined} onClick={() => { if (step === 0) formRef.current?.requestSubmit(); else goToStep(1); }} className="type-label flex min-h-12 w-full flex-col items-start gap-ds-xs border-t-2 border-border py-ds-md text-left text-muted-foreground enabled:hover:bg-secondary/50 disabled:cursor-not-allowed aria-[current=step]:border-primary aria-[current=step]:text-foreground"><span className="type-caption flex w-full items-center justify-between gap-ds-xs">02{step > 1 && <Check size={14} aria-hidden="true" />}</span><span>Details</span></button></li>
                <li><button type="button" disabled={!draft} aria-current={step === 2 ? "step" : undefined} onClick={() => goToStep(2)} className="type-label flex min-h-12 w-full flex-col items-start gap-ds-xs border-t-2 border-border py-ds-md text-left text-muted-foreground enabled:hover:bg-secondary/50 disabled:cursor-not-allowed aria-[current=step]:border-primary aria-[current=step]:text-foreground"><span className="type-caption">03</span><span>Review</span></button></li>
              </ol>
            </nav>
            <div className="mb-ds-xl">
              <p className="type-caption mb-ds-sm text-muted-foreground">{`STEP ${step + 1} OF 3`}</p>
              <h3 ref={headingRef} tabIndex={-1} id="inquiry-title" className="type-heading outline-offset-4 focus-visible:outline-2 focus-visible:outline-ring">{stepTitles[step]}</h3>
              <p className="type-body mt-ds-sm max-w-xl text-pretty text-muted-foreground">{stepDescriptions[step]}</p>
              <p id="inquiry-email-note" className="type-body mt-ds-lg flex items-start gap-ds-sm bg-secondary/60 p-ds-md text-muted-foreground"><Mail size={18} className="mt-ds-xs shrink-0" aria-hidden="true" /><span>Review here, then send from your email app.</span></p>
              {step < 2 && <p id="inquiry-required-note" className="type-caption mt-ds-md text-muted-foreground">* Required. All other details are optional.</p>}
              {step === 2 && <p id="inquiry-required-note" className="type-caption mt-ds-md text-muted-foreground">Everything is still editable.</p>}
            </div>
            {savedAvailable && step < 2 && <div className="mb-ds-xl flex flex-wrap items-center gap-x-ds-lg gap-y-ds-xs border-y border-border py-ds-sm">
              <p className="type-caption text-muted-foreground">A saved draft is available.</p>
              <button type="button" onClick={restoreDraft} className="type-label min-h-11 underline underline-offset-4">Restore</button>
              <button type="button" onClick={deleteSavedDraft} className="type-caption min-h-11 text-muted-foreground underline underline-offset-4">Delete saved draft</button>
            </div>}

            <InquiryErrors issues={issues} />
            {step === 0 && <div>
              <fieldset className="ds-radio-group" aria-invalid={Boolean(issues["inquiry-service"])} aria-describedby={issues["inquiry-service"] ? "inquiry-service-error" : undefined}>
                <legend className="type-label mb-ds-md">How can we help? *</legend>
                <div className="contact-service-options grid gap-ds-sm sm:grid-cols-2">
                  <label className="ds-radio min-h-16 border border-input bg-background p-ds-md hover:bg-secondary/50 has-[:checked]:border-primary has-[:checked]:bg-accent"><input id="inquiry-service" {...fieldFeedback("inquiry-service", issues)} type="radio" name="service" value="Event design & décor" required checked={fields.service === "Event design & décor"} onChange={event => update("service", event.target.value)} />Event design &amp; décor</label>
                  <label className="ds-radio min-h-16 border border-input bg-background p-ds-md hover:bg-secondary/50 has-[:checked]:border-primary has-[:checked]:bg-accent"><input {...fieldFeedback("inquiry-service", issues)} type="radio" name="service" value="Floral design" required checked={fields.service === "Floral design"} onChange={event => update("service", event.target.value)} />Floral design</label>
                  <label className="ds-radio min-h-16 border border-input bg-background p-ds-md hover:bg-secondary/50 has-[:checked]:border-primary has-[:checked]:bg-accent"><input {...fieldFeedback("inquiry-service", issues)} type="radio" name="service" value="Rentals" required checked={fields.service === "Rentals"} onChange={event => update("service", event.target.value)} />Rentals</label>
                  <label className="ds-radio min-h-16 border border-input bg-background p-ds-md hover:bg-secondary/50 has-[:checked]:border-primary has-[:checked]:bg-accent"><input {...fieldFeedback("inquiry-service", issues)} type="radio" name="service" value="I’d love some guidance" required checked={fields.service === "I’d love some guidance"} onChange={event => update("service", event.target.value)} />I’d love some guidance</label>
                </div>
              </fieldset>
              {fields.service === "Rentals" && <div className="mt-ds-md border-l border-primary pl-ds-md"><p className="type-body text-muted-foreground">For order support, add your order number on the next step.</p><Link to="/rentals" className="type-label inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4">New rental quote? Browse pieces <ArrowUpRight size={16} aria-hidden="true" /></Link></div>}
              <div className="contact-event-fields mt-ds-xl grid gap-ds-lg border-t border-border pt-ds-xl sm:grid-cols-2">
                <div className="ds-field"><label className="ds-field-label" htmlFor="inquiry-occasion">The occasion *</label><select id="inquiry-occasion" {...fieldFeedback("inquiry-occasion", issues)} name="occasion" required value={fields.occasion} onChange={event => update("occasion", event.target.value)} className="ds-input min-h-12 w-full aria-invalid:border-destructive"><option value="" disabled>Select an occasion</option><option>Wedding</option><option>Corporate event</option><option>Social celebration</option><option>Something else wonderful</option></select></div>
                <div className="ds-field"><label className="ds-field-label" htmlFor="inquiry-guests">Estimated guests</label><input id="inquiry-guests" {...fieldFeedback("inquiry-guests", issues)} name="guests" type="number" inputMode="numeric" min="1" max="100000" step="1" value={fields.guests} onChange={event => update("guests", event.target.value)} placeholder="e.g. 150" className="ds-input min-h-12 w-full aria-invalid:border-destructive" /></div>
                <div className="ds-field"><label className="ds-field-label" htmlFor="inquiry-date">Event date</label><input id="inquiry-date" {...fieldFeedback("inquiry-date", issues)} name="date" type="date" min={dateAfter(0)} disabled={dateUndecided} value={dateUndecided ? "" : eventDate} onChange={event => setEventDate(event.target.value)} className="ds-input min-h-12 w-full min-w-0 aria-invalid:border-destructive disabled:opacity-50" /><label htmlFor="inquiry-date-undecided" className="type-caption flex min-h-11 cursor-pointer items-center gap-ds-sm text-muted-foreground"><input id="inquiry-date-undecided" type="checkbox" checked={dateUndecided} onChange={event => setDateUndecided(event.target.checked)} className="size-4 accent-primary" />We’re still choosing a date</label></div>
                <div className="ds-field"><label className="ds-field-label" htmlFor="inquiry-venue">Venue or city</label><input id="inquiry-venue" {...fieldFeedback("inquiry-venue", issues)} name="venue" autoComplete="off" value={address} onChange={event => setAddress(event.target.value)} placeholder="Still deciding is fine" maxLength={250} className="ds-input min-h-12 w-full aria-invalid:border-destructive" /></div>
                <div className="ds-field sm:col-span-2"><label className="ds-field-label" htmlFor="inquiry-budget">Décor / rental budget <span className="type-caption text-muted-foreground">(optional)</span></label><input id="inquiry-budget" name="budget" value={fields.budget} onChange={event => update("budget", event.target.value)} placeholder="An approximate range is welcome" maxLength={100} className="ds-input min-h-12 w-full" /></div>
              </div>
            </div>}

            {step === 1 && <div className="contact-personal-fields grid gap-ds-lg sm:grid-cols-2">
              <div className="ds-field"><label className="ds-field-label" htmlFor="inquiry-name">Full name *</label><input id="inquiry-name" {...fieldFeedback("inquiry-name", issues)} name="name" autoComplete="name" value={fields.name} onChange={event => update("name", event.target.value)} placeholder="First and last name" required maxLength={120} className="ds-input min-h-12 w-full aria-invalid:border-destructive" /></div>
              <div className="ds-field"><label className="ds-field-label" htmlFor="inquiry-email">Email address *</label><input id="inquiry-email" {...fieldFeedback("inquiry-email", issues)} name="email" type="email" autoComplete="email" value={fields.email} onChange={event => update("email", event.target.value)} placeholder="you@example.com" required maxLength={200} className="ds-input min-h-12 w-full aria-invalid:border-destructive" /></div>
              <div className="ds-field sm:col-span-2"><label className="ds-field-label" htmlFor="inquiry-phone">Phone number <span className="type-caption text-muted-foreground">(optional)</span></label><input id="inquiry-phone" {...fieldFeedback("inquiry-phone", issues)} name="phone" type="tel" autoComplete="tel" value={fields.phone} onChange={event => update("phone", event.target.value)} placeholder="The best number to reach you" maxLength={40} className="ds-input min-h-12 w-full aria-invalid:border-destructive" /></div>
              <div className="ds-field mt-ds-sm border-t border-border pt-ds-xl sm:col-span-2">
                <label className="ds-field-label" htmlFor="inquiry-message">Your vision *</label>
                <p id="inquiry-message-hint" className="type-body mb-ds-sm text-pretty text-muted-foreground">{fields.service === "Rentals" ? "Include pieces, delivery needs, or your order number." : "Share the mood, colors, or details you keep coming back to."}</p>
                <textarea id="inquiry-message" {...fieldFeedback("inquiry-message", issues, "inquiry-message-hint")} name="message" rows={5} required maxLength={3000} value={fields.message} onChange={event => update("message", event.target.value)} placeholder="I’m imagining…" className="ds-input min-h-32 w-full resize-y" />
                <p className="type-caption mt-ds-xs text-right text-muted-foreground" aria-label="Message character count">{`${fields.message.length.toLocaleString()} / 3,000`}</p>
              </div>
            </div>}

            {step === 2 && draft && <div>
              <p className="type-caption inline-flex items-center gap-ds-sm bg-accent px-ds-md py-ds-sm text-accent-foreground"><Check size={16} aria-hidden="true" />PREPARED, NOT SENT</p>
              <dl className="contact-review-details mt-ds-xl grid gap-x-ds-lg sm:grid-cols-2">
                <div className="border-t border-border py-ds-lg"><dt className="type-caption text-muted-foreground">YOUR CELEBRATION</dt><dd className="type-body mt-ds-sm">{fields.occasion}</dd><dd className="type-caption mt-ds-xs text-muted-foreground">{fields.service}</dd></div>
                <div className="border-t border-border py-ds-lg"><dt className="type-caption text-muted-foreground">DATE & SETTING</dt><dd className="type-body mt-ds-sm">{dateUndecided ? "Date still undecided" : readableDate(eventDate)}</dd><dd className="type-caption mt-ds-xs break-words text-muted-foreground">{address.trim() || "Venue still undecided"}</dd></div>
                <div className="border-t border-border py-ds-lg"><dt className="type-caption text-muted-foreground">YOUR CONTACT DETAILS</dt><dd className="type-body mt-ds-sm break-words">{fields.name}</dd><dd className="type-body mt-ds-xs break-all text-muted-foreground">{fields.email}</dd>{fields.phone && <dd className="type-body mt-ds-xs text-muted-foreground">{fields.phone}</dd>}</div>
                <div className="border-t border-border py-ds-lg"><dt className="type-caption text-muted-foreground">GUESTS & BUDGET</dt><dd className="type-body mt-ds-sm">{fields.guests ? `${Number(fields.guests).toLocaleString()} guests` : "Guest count undecided"}</dd><dd className="type-body mt-ds-xs break-words text-muted-foreground">{fields.budget || "Budget not specified"}</dd></div>
              </dl>
              <div className="border-t border-border py-ds-lg"><p className="type-caption mb-ds-md text-muted-foreground">YOUR VISION</p><p className="type-body break-words whitespace-pre-wrap">{fields.message}</p></div>
              <div className="mb-ds-lg flex flex-wrap gap-x-ds-xl gap-y-ds-xs">
                <button type="button" onClick={() => goToStep(0)} className="type-label inline-flex min-h-12 items-center gap-ds-sm underline underline-offset-4"><ArrowLeft size={15} aria-hidden="true" />Edit event details</button>
                <button type="button" onClick={() => goToStep(1)} className="type-label inline-flex min-h-12 items-center gap-ds-sm underline underline-offset-4">Edit contact &amp; vision <ArrowLeft size={15} aria-hidden="true" /></button>
              </div>
              <div className="border border-border bg-background p-ds-lg">
                <h4 className="type-label">Ready to say hello?</h4>
                <p className="type-body mt-ds-sm text-pretty text-muted-foreground">Open your email, add any inspiration photos, and press Send. We’d love to hear from you.</p>
                <p className="type-caption mt-ds-md break-all text-muted-foreground">{`TO: ${contactEmail}`}</p>
                <div className="contact-email-actions mt-ds-lg flex flex-wrap gap-ds-md">
                  <a href={mailto} onClick={recordEmailHandoff} className="ds-button ds-button-primary min-h-12 w-full gap-ds-sm whitespace-normal sm:w-auto"><Mail size={17} strokeWidth={1.3} aria-hidden="true" className="shrink-0" />Open email to send <ArrowUpRight size={16} className="shrink-0" aria-hidden="true" /></a>
                  <button type="button" onClick={copyInquiry} disabled={copying} aria-busy={copying} className="ds-button ds-button-secondary min-h-12 w-full gap-ds-sm disabled:cursor-wait disabled:opacity-50 sm:w-auto"><Copy size={16} strokeWidth={1.3} aria-hidden="true" /><span>{copying ? "Copying…" : copyState === "copied" ? "Email copied" : "Copy email"}</span></button>
                </div>
                <p role="status" className="type-body mt-ds-md text-pretty text-muted-foreground">{copyState === "error" ? "Copy isn’t available. Open the full email below and select the text to copy it manually." : copyState === "copied" ? "Copied. Paste into your email service, then send it to Gardenia." : handoff ? "If your email app didn’t open, choose Copy email. This page can’t confirm that your message was sent." : "No email app? Copy your inquiry into webmail instead."}</p>
              </div>
              <details className="mt-ds-lg border-y border-border"><summary className="type-label min-h-12 cursor-pointer py-ds-md">View the full email</summary><p className="type-label mb-ds-md break-words">{draft.subject}</p><p className="type-body break-words whitespace-pre-wrap pb-ds-lg text-muted-foreground">{draft.body}</p></details>
            </div>}

            {error && <p role="alert" className="type-body mt-ds-lg border-l border-destructive pl-ds-md text-destructive">{error}</p>}
            {step < 2 && <div className="mt-ds-xl border-t border-border pt-ds-xl">
              <div className="contact-step-actions flex flex-col-reverse items-stretch gap-ds-sm sm:flex-row sm:items-center sm:justify-between sm:gap-ds-lg">
                {step === 1 && <button type="button" onClick={() => goToStep(0)} className="type-label inline-flex min-h-12 items-center justify-center gap-ds-sm sm:justify-start"><ArrowLeft size={17} strokeWidth={1.3} aria-hidden="true" />Back to event</button>}
                <button type="submit" className="ds-button ds-button-primary luxury-action w-full whitespace-normal sm:ml-auto sm:w-auto"><span>{step === 0 ? "Continue" : "Review inquiry"}</span><ArrowRight size={18} strokeWidth={1.3} className="shrink-0" aria-hidden="true" /></button>
              </div>
            </div>}
            <button type="button" onClick={saveDraft} className="type-caption mt-ds-lg inline-flex min-h-12 items-center gap-ds-sm text-muted-foreground underline underline-offset-4"><Save size={15} strokeWidth={1.3} className="shrink-0" aria-hidden="true" />Save draft on this device</button>
            <p role="status" data-has-message={Boolean(saveMessage)} className="type-caption text-muted-foreground data-[has-message=true]:mt-ds-md">{saveMessage}</p>
            <p className="type-body mt-ds-lg text-pretty text-muted-foreground">Inquiries don’t reserve dates or rental pieces.</p>
          </form>
          <p className="type-caption mt-ds-lg text-muted-foreground">Prefer to keep it simple? <a href={`mailto:${contactEmail}`} className="inline-flex min-h-11 items-center underline underline-offset-4">Email us directly</a> or <a href="tel:+14699955226" className="inline-flex min-h-11 items-center underline underline-offset-4">give us a call.</a></p>
        </div>
      </div>
    </section>
  );
}
