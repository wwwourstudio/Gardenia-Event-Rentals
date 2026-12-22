import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, Check, CheckCheck, Copy, Download, Mail, Paperclip } from "lucide-react";
import { ImageUpload } from "./ImageUpload";
import { SendStudioRequest } from "./SendStudioRequest";
import { dateAfter, displayDate } from "../lib/rental-store";
import { contactEmail } from "../lib/gardenia-editorial";
import { PublicFormErrors } from "./PublicFormErrors";
import { fieldFeedback, focusPublicField, isContactEmail, isEventDate, isGuestCount, isInspirationUrl, isOptionalPhone, type PublicFieldIssues } from "../lib/public-validation";

type Brief = { pieces: string[]; vision: string; palette: string; images: string[]; reference: string; date: string; venue: string; setting: string; budget: string; guests: string; name: string; email: string; phone: string; notes: string };
const empty: Brief = { pieces: ["Custom arches"], vision: "", palette: "", images: [], reference: "", date: "", venue: "", setting: "Indoor", budget: "", guests: "", name: "", email: "", phone: "", notes: "" };

export function CustomPiecesForm() {
  const [brief, setBrief] = useState<Brief>(() => {
    const restored = { ...empty, pieces: [...empty.pieces], images: [] as string[] };
    try {
      const saved = JSON.parse(sessionStorage.getItem("gardenia-custom-brief") || "null");
      if (saved && typeof saved === "object") {
        for (const key of ["vision", "palette", "reference", "date", "venue", "setting", "budget", "guests", "name", "email", "phone", "notes"] as const) if (typeof saved[key] === "string") restored[key] = saved[key];
        if (Array.isArray(saved.pieces)) restored.pieces = saved.pieces.filter((value: unknown): value is string => typeof value === "string" && empty.pieces.concat("Backdrops", "Floral design", "Bespoke installations").includes(value));
        if (Array.isArray(saved.images)) restored.images = saved.images.filter((value: unknown): value is string => typeof value === "string" && value.startsWith("data:image/jpeg;base64,")).slice(0, 4);
      }
    } catch { /* A fresh form is available without storage. */ }
    return restored;
  });
  const [step, setStep] = useState(1);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [consent, setConsent] = useState(false);
  const [issues, setIssues] = useState<PublicFieldIssues>({});
  const [saved, setSaved] = useState(false);
  const [sending, setSending] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [sent, setSent] = useState(false);
  const exportLock = useRef(false);
  const [reference] = useState(() => `CP-${Date.now().toString().slice(-8)}`);
  useEffect(() => { try { sessionStorage.setItem("gardenia-custom-brief", JSON.stringify(brief)); setSaved(true); } catch { setSaved(false); } }, [brief]);
  const patch = (values: Partial<Brief>) => { if (sending || sent) return; setBrief(previous => ({ ...previous, ...values })); setReady(false); setError(""); setIssues({}); setCopied(false); };
  const toggle = (piece: string) => patch({ pieces: brief.pieces.includes(piece) ? brief.pieces.filter(value => value !== piece) : [...brief.pieces, piece] });
  const go = (value: number) => { if (sending || sent) return; setStep(value); setError(""); setIssues({}); focusPublicField("custom-step-status"); };
  const validate = (index: number): PublicFieldIssues => {
    const found: PublicFieldIssues = {};
    if (index === 1) {
      if (!brief.pieces.length) found["custom-pieces"] = "Choose at least one custom piece.";
      if (brief.vision.trim().length < 15 || brief.vision.length > 2500) found["custom-vision"] = "Vision: share 15–2,500 characters about what you’re imagining.";
      if (brief.reference && !isInspirationUrl(brief.reference, true)) found["custom-reference"] = "Inspiration: use a complete public HTTPS link without sign-in credentials, or leave it blank.";
    }
    if (index === 2) {
      if (!isEventDate(brief.date)) found["custom-date"] = "Event date: choose today or a future date.";
      if (brief.guests && !isGuestCount(brief.guests, 10000)) found["custom-guests"] = "Guest count: enter a whole number from 1 to 10,000, or leave it blank.";
      if (brief.venue.trim().length < 3 || brief.venue.length > 250) found["custom-venue"] = "Venue: enter a venue or city using 3–250 characters.";
      if (!brief.budget) found["custom-budget"] = "Choose a budget range, or select ‘I’d appreciate guidance’.";
    }
    if (index === 3) {
      if (!brief.name.trim() || brief.name.length > 100) found["custom-name"] = "Name: enter your name, using 100 characters or fewer.";
      if (!isContactEmail(brief.email) || brief.email.length > 150) found["custom-email"] = "Email: enter a valid address, such as you@example.com, using 150 characters or fewer.";
      if (!isOptionalPhone(brief.phone)) found["custom-phone"] = "Phone: include 7–15 digits and a country code if needed, or leave it blank.";
      if (!consent) found["custom-consent"] = "Give Gardenia permission to reply about this inquiry before preparing your request.";
    }
    return found;
  };
  const submit = (event: FormEvent) => {
    event.preventDefault(); setError("");
    if (ready || sending || sent || uploading) return;
    for (let index = 1; index <= step; index++) {
      const found = validate(index);
      if (Object.keys(found).length) { setStep(index); setIssues(found); focusPublicField(Object.keys(found)[0]); return; }
    }
    if (step < 3) { go(step + 1); return; }
    setIssues({});
    setReady(true);
  };
  const body = [`CUSTOM PIECES REQUEST · GARDENIA`, `Name: ${brief.name}`, `Email: ${brief.email}`, `Phone: ${brief.phone || "Not supplied"}`, "", `Pieces: ${brief.pieces.join(", ")}`, `Vision: ${brief.vision}`, `Palette: ${brief.palette || "Open to ideas"}`, `Inspiration link: ${brief.reference || "None supplied"}`, `Inspiration images: ${brief.images.length} — attached separately`, "", `Event date: ${displayDate(brief.date)}`, `Venue / address: ${brief.venue}`, `Setting: ${brief.setting}`, `Guests: ${brief.guests || "To be confirmed"}`, `Design budget: ${brief.budget}`, `Access / installation notes: ${brief.notes || "To be discussed"}`, "", "Please review feasibility, design, pricing and date availability. I understand this inquiry does not reserve inventory or an event date."].join("\n");
  const download = async () => {
    if (exportLock.current) return;
    exportLock.current = true; setExporting(true); setError("");
    try {
      await new Promise<void>(resolve => window.requestAnimationFrame(() => window.requestAnimationFrame(() => resolve())));
      const { jsPDF } = await import("jspdf");
      const pdf = new jsPDF();
      pdf.setFont("times", "normal"); pdf.setFontSize(30); pdf.text("GARDENIA", 18, 24);
      pdf.setFont("helvetica", "normal"); pdf.setFontSize(10); pdf.text("CUSTOM DESIGN BRIEF / UNCONFIRMED INQUIRY", 18, 35);
      pdf.setLineWidth(0.2); pdf.line(18, 41, 192, 41); pdf.setFontSize(11);
      let y = 51;
      const lines = pdf.splitTextToSize(body.replace("CUSTOM PIECES REQUEST · GARDENIA\n", ""), 172) as string[];
      lines.forEach(line => { if (y > 275) { pdf.addPage(); y = 20; } pdf.text(line, 18, y); y += 6; });
      if (brief.images.length) { pdf.addPage(); pdf.setFont("times", "normal"); pdf.setFontSize(23); pdf.text("The inspiration", 18, 25); pdf.setFont("helvetica", "normal"); pdf.setFontSize(9); pdf.text("Client-supplied references / Not confirmed designs or included inventory", 18, 35); brief.images.forEach((image, index) => { const x = 18 + (index % 2) * 88; const top = 47 + Math.floor(index / 2) * 108; const dimensions = pdf.getImageProperties(image); const scale = Math.min(82 / dimensions.width, 94 / dimensions.height); pdf.addImage(image, "JPEG", x, top, dimensions.width * scale, dimensions.height * scale); pdf.text(`Reference ${index + 1}`, x, top + 101); }); }
      pdf.save("Gardenia-Custom-Design-Brief.pdf");
    } catch { setError("We couldn’t prepare the brief PDF. You can still email the written request and attach your original images."); }
    finally { exportLock.current = false; setExporting(false); }
  };
  return <section id="custom-request" aria-labelledby="custom-request-heading" className="editorial-shell scroll-mt-0 py-ds-2xl lg:py-ds-3xl">
    <div className="grid items-start gap-ds-xl lg:grid-cols-12 lg:gap-ds-2xl">
      <aside className="lg:sticky lg:top-ds-xl lg:col-span-4">
        <p className="type-caption mb-ds-lg text-muted-foreground">YOUR CUSTOM BRIEF</p>
        <h2 id="custom-request-heading" className="type-heading text-balance">Your ideas.<br /><em>Our craft.</em></h2>
        <p className="type-body mt-ds-lg max-w-sm text-pretty text-muted-foreground">Three steps. Review your brief before sending.</p>
        <p role="status" className="type-caption mt-ds-md text-muted-foreground">{saved ? "Draft saved for this browser tab." : "Draft saving is unavailable. Keep this page open and download your brief before leaving."}</p>
        <ol className="mt-ds-xl space-y-ds-md">
          <li className="flex items-center gap-ds-md"><span aria-current={step === 1 ? "step" : undefined} className="type-label flex size-11 items-center justify-center border border-border aria-[current=step]:bg-primary aria-[current=step]:text-primary-foreground">01</span><span className="type-body text-caption sm:text-body">The vision</span></li>
          <li className="flex items-center gap-ds-md"><span aria-current={step === 2 ? "step" : undefined} className="type-label flex size-11 items-center justify-center border border-border aria-[current=step]:bg-primary aria-[current=step]:text-primary-foreground">02</span><span className="type-body text-caption sm:text-body">The occasion</span></li>
          <li className="flex items-center gap-ds-md"><span aria-current={step === 3 ? "step" : undefined} className="type-label flex size-11 items-center justify-center border border-border aria-[current=step]:bg-primary aria-[current=step]:text-primary-foreground">03</span><span className="type-body text-caption sm:text-body">The introduction</span></li>
        </ol>
        <p className="type-caption mt-ds-xl max-w-sm border-t border-border pt-ds-lg text-muted-foreground">Already know what you need? Email the studio directly.</p>
        <a href={`mailto:${contactEmail}`} className="type-caption inline-flex min-h-11 items-center break-all underline">{contactEmail}</a>
      </aside>
      <form noValidate onSubmit={submit} aria-busy={sending} className="min-w-0 border border-border bg-background p-ds-lg md:p-ds-xl lg:col-span-8 lg:p-ds-2xl">
        <p id="custom-step-status" tabIndex={-1} className="type-caption mb-ds-xl text-muted-foreground" aria-live="polite">{`YOUR DESIGN BRIEF / STEP 0${step} OF 03`}</p>
        <PublicFormErrors issues={issues} />
        <fieldset id="custom-pieces" tabIndex={-1} disabled={ready} className="m-0 min-w-0 border-0 p-0">
        <legend className="sr-only">Custom design brief details</legend>
        {step === 1 && <div className="space-y-ds-xl"><fieldset><legend className="type-label mb-ds-lg">What shall we create?</legend><div className="grid gap-ds-md sm:grid-cols-2">
          <button type="button" aria-pressed={brief.pieces.includes("Custom arches")} onClick={() => toggle("Custom arches")} className="border border-border p-ds-lg text-left aria-pressed:border-primary aria-pressed:bg-secondary"><span className="type-label flex items-center justify-between">Custom arches <Check size={16} className={brief.pieces.includes("Custom arches") ? "visible" : "invisible"} /></span><span className="type-caption mt-ds-sm block text-muted-foreground">A frame for your most meaningful moment.</span></button>
          <button type="button" aria-pressed={brief.pieces.includes("Backdrops")} onClick={() => toggle("Backdrops")} className="border border-border p-ds-lg text-left aria-pressed:border-primary aria-pressed:bg-secondary"><span className="type-label flex items-center justify-between">Backdrops <Check size={16} className={brief.pieces.includes("Backdrops") ? "visible" : "invisible"} /></span><span className="type-caption mt-ds-sm block text-muted-foreground">Set the scene. Make a statement.</span></button>
          <button type="button" aria-pressed={brief.pieces.includes("Floral design")} onClick={() => toggle("Floral design")} className="border border-border p-ds-lg text-left aria-pressed:border-primary aria-pressed:bg-secondary"><span className="type-label flex items-center justify-between">Floral design <Check size={16} className={brief.pieces.includes("Floral design") ? "visible" : "invisible"} /></span><span className="type-caption mt-ds-sm block text-muted-foreground">From intimate arrangements to abundant blooms.</span></button>
          <button type="button" aria-pressed={brief.pieces.includes("Bespoke installations")} onClick={() => toggle("Bespoke installations")} className="border border-border p-ds-lg text-left aria-pressed:border-primary aria-pressed:bg-secondary"><span className="type-label flex items-center justify-between">Bespoke installations <Check size={16} className={brief.pieces.includes("Bespoke installations") ? "visible" : "invisible"} /></span><span className="type-caption mt-ds-sm block text-muted-foreground">Something unexpected, designed around you.</span></button>
        </div></fieldset>
          <div className="ds-field">
            <label htmlFor="custom-vision" className="ds-field-label">Tell us what you’re imagining *</label>
            <textarea id="custom-vision" {...fieldFeedback("custom-vision", issues)} required minLength={15} maxLength={2500} rows={5} value={brief.vision} onChange={event => patch({ vision: event.target.value })} className="ds-input aria-invalid:border-destructive" placeholder="The mood, the moment, the piece you can’t stop thinking about…" />
            <p className="type-caption text-muted-foreground">Share 15–2,500 characters. A few thoughts about the mood or piece are enough.</p>
          </div>
          <div className="ds-field"><label htmlFor="custom-palette" className="ds-field-label">Colors, materials & little details</label><input id="custom-palette" value={brief.palette} maxLength={200} onChange={event => patch({ palette: event.target.value })} className="ds-input min-h-12" placeholder="Warm ivory, garden greens, sculptural wood…" /></div>
          <ImageUpload images={brief.images} onBusyChange={setUploading} onChange={images => patch({ images })} id="custom-inspiration" />
          <p className="type-caption text-muted-foreground">References help communicate your vision, not a promise to reproduce another designer’s work. Images stay in your browser until you choose a sending method.</p>
          <div className="ds-field"><label htmlFor="custom-reference" className="ds-field-label">Pinterest board or inspiration link</label><input id="custom-reference" {...fieldFeedback("custom-reference", issues)} type="url" maxLength={2000} value={brief.reference} onChange={event => patch({ reference: event.target.value })} className="ds-input min-h-12 aria-invalid:border-destructive" placeholder="https://…" /></div>
        </div>}
        {step === 2 && <div className="space-y-ds-lg"><h3 className="type-heading">A place. A date.<br /><em>A possibility.</em></h3><div className="grid gap-ds-lg sm:grid-cols-2"><div className="ds-field"><label htmlFor="custom-date" className="ds-field-label">Event date *</label><input id="custom-date" type="date" required min={dateAfter(0)} value={brief.date} onChange={event => patch({ date: event.target.value })} className="ds-input min-h-12 min-w-0" /></div><div className="ds-field"><label htmlFor="custom-guests" className="ds-field-label">Approximate guest count</label><input id="custom-guests" type="number" min="1" max="10000" value={brief.guests} onChange={event => patch({ guests: event.target.value })} className="ds-input min-h-12" placeholder="e.g. 120" /></div></div><div className="ds-field"><label htmlFor="custom-venue" className="ds-field-label">Venue name, city & address *</label><input id="custom-venue" required minLength={3} maxLength={250} value={brief.venue} onChange={event => patch({ venue: event.target.value })} className="ds-input min-h-12" placeholder="Venue details, or city if you’re still deciding" /></div><div className="grid gap-ds-lg sm:grid-cols-2"><div className="ds-field"><label htmlFor="custom-setting" className="ds-field-label">Event setting</label><select id="custom-setting" value={brief.setting} onChange={event => patch({ setting: event.target.value })} className="ds-input min-h-12"><option>Indoor</option><option>Outdoor</option><option>A little of both</option><option>Still deciding</option></select></div><div className="ds-field"><label htmlFor="custom-budget" className="ds-field-label">Custom design budget (USD) *</label><select id="custom-budget" required value={brief.budget} onChange={event => patch({ budget: event.target.value })} className="ds-input min-h-12"><option value="">Choose a comfortable range</option><option>Under $1,000</option><option>$1,000–$2,500</option><option>$2,500–$5,000</option><option>$5,000–$10,000</option><option>$10,000+</option><option>I’d appreciate guidance</option></select></div></div><div className="ds-field"><label htmlFor="custom-notes" className="ds-field-label">Installation, access & timing notes</label><textarea id="custom-notes" rows={4} maxLength={1500} value={brief.notes} onChange={event => patch({ notes: event.target.value })} className="ds-input" placeholder="Setup window, ceiling height, outdoor conditions, stairs, teardown time…" /></div><p className="type-caption border border-border bg-secondary p-ds-md text-muted-foreground">Budget ranges guide the conversation, not published prices or minimums. Feasibility, installation, travel and the final proposal require studio review.</p></div>}
        {step === 3 && <div className="space-y-ds-lg">
          <h3 className="type-heading">Beautiful.<br /><em>Let’s meet.</em></h3>
          <div className="ds-field">
            <label htmlFor="custom-name" className="ds-field-label">Full name *</label>
            <input id="custom-name" {...fieldFeedback("custom-name", issues)} autoComplete="name" required value={brief.name} maxLength={100} onChange={event => patch({ name: event.target.value })} className="ds-input min-h-12 aria-invalid:border-destructive" />
          </div>
          <div className="grid gap-ds-lg sm:grid-cols-2">
            <div className="ds-field">
              <label htmlFor="custom-email" className="ds-field-label">Email address *</label>
              <input id="custom-email" {...fieldFeedback("custom-email", issues)} type="email" required autoComplete="email" maxLength={150} value={brief.email} onChange={event => patch({ email: event.target.value })} className="ds-input min-h-12 aria-invalid:border-destructive" />
            </div>
            <div className="ds-field">
              <label htmlFor="custom-phone" className="ds-field-label">Phone (optional)</label>
              <input id="custom-phone" {...fieldFeedback("custom-phone", issues)} type="tel" autoComplete="tel" value={brief.phone} maxLength={40} onChange={event => patch({ phone: event.target.value })} className="ds-input min-h-12 aria-invalid:border-destructive" />
            </div>
          </div>
          <div className="border-y border-border py-ds-lg">
            <p className="type-label">{brief.pieces.join(" · ")}</p>
            <p className="type-body mt-ds-sm text-muted-foreground">{brief.vision}</p>
            <p className="type-caption mt-ds-md">{`${displayDate(brief.date)} · ${brief.venue}`}</p>
            <p className="type-caption mt-ds-sm">{`Budget: ${brief.budget} · ${brief.images.length} inspiration images`}</p>
          </div>
          <label className="type-caption flex min-h-11 items-start gap-ds-sm">
            <input id="custom-consent" {...fieldFeedback("custom-consent", issues)} type="checkbox" required checked={consent} onChange={event => { setConsent(event.target.checked); setIssues(previous => ({ ...previous, "custom-consent": undefined })); }} className="mt-ds-xs size-4 shrink-0 accent-primary" />
            <span>I’m happy for Gardenia to reply about this inquiry. I understand that dates, designs and pricing are not confirmed by sending a request.</span>
          </label>
        </div>}
        </fieldset>
        {ready && <SendStudioRequest onBusyChange={setSending} onAccepted={() => setSent(true)} payload={{ kind: "Custom design inquiry", reference, email: brief.email.trim(), name: brief.name.trim(), message: body, images: brief.images }} />}
        {error && <p role="alert" className="type-body mt-ds-lg text-destructive">{error}</p>}
        {!ready && <div className="public-form-actions mt-ds-xl flex flex-wrap items-center justify-between gap-ds-md border-t border-border pt-ds-lg"><button type="button" disabled={step === 1 || uploading} onClick={() => go(step - 1)} className="type-label flex min-h-12 items-center gap-ds-sm disabled:invisible"><ArrowLeft size={17} />Back</button><button type="submit" disabled={uploading} className="ds-button ds-button-primary min-h-14 gap-ds-xl disabled:cursor-wait disabled:opacity-50"><span>{uploading ? "Preparing inspiration images…" : step === 3 ? "Prepare my studio request" : "Continue"}</span><ArrowRight size={17} /></button></div>}
        {ready && <div className="mt-ds-xl border border-border bg-secondary p-ds-lg" aria-busy={sending || exporting}>
          <p className="type-label flex items-center gap-ds-sm"><CheckCheck size={20} />Your brief, beautifully prepared.</p>
          <p role="status" className="type-body mt-ds-md text-muted-foreground">{sending ? "Sending your brief. Keep this page open and wait before choosing another sending method." : sent ? "The form service accepted your request. Keep a PDF for your records; please don’t send a second email. This does not confirm your event date." : "Prepared, not sent. Keep a PDF with your inspiration images, then use direct submission above or your email app below. Use one sending method to avoid duplicate inquiries."}</p>
          <button type="button" onClick={download} disabled={exporting || sending} className="ds-button ds-button-secondary mt-ds-lg min-h-12 w-full gap-ds-md disabled:cursor-wait disabled:opacity-50"><Download size={16} /><span>{exporting ? "Preparing brief…" : "Download brief & images (PDF)"}</span></button>
          {!sending && !sent && <>
            <a href={`mailto:${contactEmail}?subject=${encodeURIComponent(`Custom design inquiry · ${brief.name} · ${brief.date}`)}&body=${encodeURIComponent(body)}`} className="ds-button ds-button-primary mt-ds-sm min-h-14 w-full gap-ds-md"><Mail size={17} />Open email to Gardenia</a>
            <p className="type-caption mt-ds-md flex items-start gap-ds-sm text-muted-foreground"><Paperclip size={16} className="shrink-0" /><span>Your email app cannot attach files automatically. Add the downloaded PDF or original images before sending.</span></p>
            <button type="button" onClick={async () => { try { await navigator.clipboard.writeText(body); setCopied(true); } catch { setError(`Copy isn’t available. Expand ‘Read your prepared brief’ below and copy the text manually, then email ${contactEmail}.`); } }} className="type-caption mt-ds-md flex min-h-11 items-center gap-ds-sm underline"><Copy size={15} /><span>{copied ? "Request copied" : "Copy request text instead"}</span></button>
            {copied && <p role="status" className="type-caption text-muted-foreground">Copied. Paste the brief into your email service and send it to Gardenia.</p>}
            <button type="button" disabled={exporting} onClick={() => { setReady(false); setConsent(false); go(1); }} className="type-caption flex min-h-11 items-center underline disabled:opacity-50">Keep refining my brief</button>
          </>}
          <details className="mt-ds-lg border-t border-border pt-ds-md"><summary className="type-label min-h-11 cursor-pointer">Read your prepared brief</summary><p className="type-body mt-ds-md whitespace-pre-wrap break-words">{body}</p></details>
        </div>}
      </form>
    </div>
  </section>;
}
