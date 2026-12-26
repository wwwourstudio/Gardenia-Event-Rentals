import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight, CircleAlert, Download, FileText, Printer } from "lucide-react";
import { QuoteDocument } from "../components/QuoteDocument";
import { QuoteEventDetails } from "../components/QuoteEventDetails";
import { QuoteItems } from "../components/QuoteItems";
import { QuoteSummary } from "../components/QuoteSummary";
import { downloadQuotePdf } from "../lib/export-quote";
import { dateAfter, displayDate, money, useRentals } from "../lib/rental-store";
import { notificationIsEnabled } from "../lib/notifications";
import { isEventDate } from "../lib/public-validation";
import { eventNotes, pricingText } from "../lib/quote";
import { InspirationBrief } from "../components/inspiration/InspirationBrief";
import "../components/rental-premium.css";

export default function RentalQuote() {
  const { cart, total, deposit, eventDate, eventPlan, cartValid, pricing, setNotice, connections, notifyStudio, products, rate, address } = useRentals();
  const [step, setStep] = useState(1);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState("");
  const [exportError, setExportError] = useState("");
  const [notify, setNotify] = useState(false);
  const [notificationStatus, setNotificationStatus] = useState("");
  const notified = useRef("");
  const [reference] = useState(() => `GE-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`);
  const [prepared] = useState(() => new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }));
  const documentRef = useRef<HTMLDivElement>(null);
  const exporting = useRef(false);
  const navigate = useNavigate();
  const location = useLocation();
  const candidate = (location.state as { rentalReturnTo?: unknown } | null)?.rentalReturnTo;
  const returnTo = typeof candidate === "string" && /^\/(?:rentals|inspiration)(?:\?|#|$)/.test(candidate) ? candidate : "/rentals#rental-collection";
  const validDate = isEventDate(eventDate);
  const bookingLabel = !validDate ? "Select event date" : !cartValid ? "Review flagged pieces" : !pricing.ready ? "Review pricing & minimum" : address.trim().length < 3 ? "Add event venue" : "Continue request";
  useEffect(() => { setError(""); }, [eventDate, address, cart, products]);
  const go = (value: number, field?: string) => {
    setStep(value);
    window.setTimeout(() => {
      const target = document.getElementById(field || "quote-builder");
      target?.scrollIntoView({ block: field ? "center" : "start" });
      target?.focus({ preventScroll: true });
    }, 0);
  };
  const editDetails = (field = "quote-event-date") => { setError(""); go(1, field); };
  const reviewItems = () => { setError(""); go(2, "quote-items-heading"); };
  const download = async () => {
    if (!documentRef.current || exporting.current) return;
    exporting.current = true; setDownloading(true); setExportError("");
    try {
      const result = await downloadQuotePdf(documentRef.current, `Gardenia-Estimate-${reference}.pdf`);
      setNotice(result.format === "text" ? "Your Gardenia estimate PDF is ready in a simplified local format." : result.remoteImagesOmitted ? "Your estimate PDF is ready. Remote images were omitted; quote details are unchanged." : "Your Gardenia estimate PDF is ready.");
      const signature = JSON.stringify({ cart, total, deposit, eventDate, eventPlan, address });
      if (notify && notificationIsEnabled(connections, "Quote downloaded") && signature !== notified.current) {
        setNotificationStatus("PDF downloaded. Sending your consented studio notification…");
        try {
          const lines = cart.map((line, index) => { const product = products.find(item => item.id === line.productId); const price = product ? rate(product) : 0; return `${line.quantity} × ${product?.name ?? line.productId} · ${money(price)} each · ${money(price * line.quantity)}`; });
          await notifyStudio({ kind: "Quote downloaded", reference, email: eventPlan.email, name: eventPlan.clientName, message: [`A client downloaded a Gardenia PDF estimate. This is not a booking.`, `Reference: ${reference}`, `Client: ${eventPlan.clientName}`, `Email: ${eventPlan.email}`, `Event: ${eventPlan.eventName || eventPlan.eventType}`, `Date: ${eventDate || "Not selected"}`, `Venue: ${address || "To be confirmed"}`, `Fulfillment: ${eventPlan.fulfillment}`, "", ...lines, "", ...pricingText(pricing), `Notes: ${eventNotes(eventPlan) || "None"}`, "The PDF was downloaded to the client’s device, not attached to this notification. Pricing and inventory require owner confirmation."].join("\n") });
          notified.current = signature;
          setNotificationStatus("PDF downloaded. Form service accepted your studio notification; inbox delivery is not verified.");
        } catch (err) { setNotificationStatus(`Your PDF downloaded successfully. Notification not confirmed: ${err instanceof Error ? err.message : "Use your email app to share the estimate."}`); }
      }
    }
    catch { setExportError("We couldn’t generate the PDF in this browser. Your quote is safe. Use Print / Save as PDF, or try again."); }
    finally { exporting.current = false; setDownloading(false); }
  };
  const continueBooking = () => {
    setError("");
    if (!validDate) { setError("Select a current or future event date before requesting a booking. You can still download an undated estimate."); go(1, "quote-event-date"); return; }
    if (!cartValid) { setError("Adjust quantities or remove unavailable pieces. Your other selections and details are kept."); go(2, "quote-items-heading"); return; }
    if (!pricing.ready) { setError(pricing.pricingIssue || `Add ${money(pricing.minimumShortfall)} in adjusted rentals to meet the ${money(pricing.orderMinimum)} rental minimum, or contact Gardenia for a custom inquiry. Your selections are kept; no surcharge was added.`); go(3); return; }
    if (address.trim().length < 3) { setError("Add your venue or event address for the studio to review your arrangements."); go(1, "quote-address"); return; }
    navigate("/checkout");
  };
  useEffect(() => {
    // Product-page quantity links must reveal the pieces step before scrolling
    // to it; on phones that panel is otherwise hidden behind the occasion step.
    if (location.hash === "#quote-items-heading") go(2, "quote-items-heading");
  }, [location.hash]);
  if (!cart.length) return <main className="min-h-screen bg-background">
    <section className="editorial-shell grid items-start gap-ds-2xl py-ds-2xl lg:grid-cols-[1.5fr_1fr] lg:py-ds-3xl">
      <div>
        <FileText size={38} strokeWidth={0.8} aria-hidden="true" className="mb-ds-xl" />
        <p className="type-caption mb-ds-lg text-muted-foreground">YOUR PERSONAL RENTAL EDIT</p>
        <h1 className="public-hero-title type-display">Your first <em>piece.</em></h1>
        <p className="type-body mt-ds-xl max-w-xl text-pretty text-muted-foreground">Add a rental to start your quote. Your event details are kept as you browse.</p>
        <div className="mt-ds-xl flex flex-wrap gap-ds-md">
          <Link to={returnTo} className="ds-button ds-button-primary min-h-14 gap-ds-lg">Choose rental pieces <ArrowRight size={17} aria-hidden="true" /></Link>
          <Link to="/request-quote?service=rentals&from=rental-search" className="ds-button ds-button-secondary min-h-14">Ask the studio for a quote</Link>
        </div>
      </div>
      <aside aria-label="Your selected event details" className="border border-border bg-secondary p-ds-xl">
        <h2 className="type-heading">Your event <em>so far.</em></h2>
        <dl className="mt-ds-xl space-y-ds-lg">
          <div><dt className="type-caption mb-ds-xs text-muted-foreground">Event date</dt><dd className="type-label">{validDate ? displayDate(eventDate) : eventDate ? "Date needs updating" : "Not selected yet"}</dd></div>
          <div><dt className="type-caption mb-ds-xs text-muted-foreground">Venue or address</dt><dd className="type-body break-words">{address.trim() || "Not added yet"}</dd></div>
          <div><dt className="type-caption mb-ds-xs text-muted-foreground">Your preference</dt><dd className="type-label">{eventPlan.fulfillment === "pickup" ? "Pickup requested" : "Delivery requested"}</dd></div>
        </dl>
        <p className="type-caption mt-ds-xl border-t border-border pt-ds-lg text-muted-foreground">An estimate does not reserve inventory. Availability, arrangements and pricing need studio confirmation.</p>
      </aside>
    </section>
  </main>;
  return <main className="rental-quote-flow min-h-screen bg-background text-foreground">
    <header className="quote-screen-only editorial-shell pb-ds-xl pt-ds-xl"><Link to={returnTo} className="type-caption mb-ds-lg inline-flex min-h-11 items-center gap-ds-sm text-muted-foreground"><ArrowLeft size={15} />Back to your search</Link><div className="grid items-end gap-ds-lg lg:grid-cols-[1.55fr_1fr] lg:gap-ds-2xl"><div className="max-w-5xl"><p className="type-caption mb-ds-md text-muted-foreground">YOUR GARDENIA RENTAL QUOTE</p><h1 className="type-heading text-balance">A celebration, <em>taking shape.</em></h1></div><p className="type-body max-w-md text-pretty text-muted-foreground">Review your pieces, quantities, and event details. This is your estimate; nothing is reserved or charged.</p></div>
      <div className="mt-ds-lg flex flex-wrap items-center justify-between gap-ds-md border-t border-border pt-ds-md"><span className="type-caption text-muted-foreground">{`${cart.length} rental styles · ${validDate ? displayDate(eventDate) : "Select your event date"}`}</span><Link to="/planner" className="type-label inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4 hover:text-muted-foreground">Planning checklist & event brief <ArrowRight size={15} aria-hidden="true" /></Link></div>
    </header>
    <div id="quote-builder" tabIndex={-1} className="quote-screen-only editorial-shell scroll-mt-ds-lg pb-ds-2xl lg:pb-ds-3xl">
      <InspirationBrief disabled={downloading} />
      <nav className="mb-ds-xl lg:hidden" aria-label="Quote building steps"><ol className="grid grid-cols-3 border-y border-border"><li><button type="button" aria-current={step === 1 ? "step" : undefined} onClick={() => go(1)} className="type-caption min-h-14 w-full border-b border-transparent text-muted-foreground aria-[current=step]:border-primary aria-[current=step]:text-foreground">01 / Occasion</button></li><li><button type="button" aria-current={step === 2 ? "step" : undefined} onClick={() => go(2)} className="type-caption min-h-14 w-full border-b border-transparent text-muted-foreground aria-[current=step]:border-primary aria-[current=step]:text-foreground">02 / Pieces</button></li><li><button type="button" aria-current={step === 3 ? "step" : undefined} onClick={() => go(3)} className="type-caption min-h-14 w-full border-b border-transparent text-muted-foreground aria-[current=step]:border-primary aria-[current=step]:text-foreground">03 / Estimate</button></li></ol></nav>
      {error && <div role="alert" className="mb-ds-lg border-l-2 border-destructive bg-destructive/5 p-ds-lg">
        <p className="type-label mb-ds-sm flex items-start gap-ds-sm text-destructive"><CircleAlert size={18} className="mt-ds-xs shrink-0" aria-hidden="true" />A little attention before we continue.</p>
        <p className="type-body text-destructive">{error}</p>
        <div className="mt-ds-sm flex flex-wrap gap-x-ds-lg gap-y-ds-xs">
          <button type="button" onClick={() => !validDate ? editDetails() : !cartValid ? reviewItems() : !pricing.ready ? go(3, "quote-summary-heading") : editDetails("quote-address")} className="type-label min-h-11 underline underline-offset-4">{!validDate ? "Choose event date" : !cartValid ? "Review selected rentals" : !pricing.ready ? "Review pricing & minimum" : "Add venue details"}</button>
          <Link to="/contact" className="type-label inline-flex min-h-11 items-center underline underline-offset-4">Ask Gardenia for help</Link>
        </div>
      </div>}
      <div className="grid items-start gap-ds-2xl lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]"><div className="min-w-0"><div data-active={step === 2} className="data-[active=false]:hidden lg:data-[active=false]:block"><QuoteItems returnTo={returnTo} onEditDate={() => editDetails()} /></div><div data-active={step === 1} className="data-[active=false]:hidden lg:mt-ds-2xl lg:data-[active=false]:block"><QuoteEventDetails /></div></div><div data-active={step === 3} className="min-w-0 self-start data-[active=false]:hidden lg:data-[active=false]:block"><QuoteSummary onDownload={download} downloading={downloading} onContinue={continueBooking} onEditDetails={editDetails} onReviewItems={reviewItems} returnTo={returnTo} notify={notify} onNotifyChange={setNotify} notificationStatus={notificationStatus} downloadError={exportError} /></div></div>
      <div className="public-form-actions mt-ds-xl flex items-center justify-between gap-ds-md lg:hidden"><button type="button" disabled={step === 1} onClick={() => go(step - 1)} className="type-caption flex min-h-12 items-center gap-ds-sm disabled:invisible"><ArrowLeft size={16} />Previous</button><button type="button" onClick={() => step < 3 ? go(step + 1) : continueBooking()} className="ds-button ds-button-primary min-h-14 gap-ds-lg"><span>{step === 1 ? "Review selected pieces" : step === 2 ? "View quote summary" : bookingLabel}</span><ArrowRight size={17} /></button></div>
    </div>
    <section aria-labelledby="estimate-preview-heading" className="quote-print-host border-y border-border bg-secondary"><div className="quote-screen-only editorial-shell py-ds-2xl"><div className="flex flex-wrap items-end justify-between gap-ds-xl"><div><p className="type-caption mb-ds-lg text-muted-foreground">MADE TO KEEP. READY TO SHARE.</p><h2 id="estimate-preview-heading" className="type-heading">A beautiful plan, <em>on paper.</em></h2><p className="type-body mt-ds-lg max-w-xl text-muted-foreground">Item images, quantities, date-aware pricing, event details and the owner-set reservation minimum. All gathered into your personal estimate.</p></div><div className="flex flex-wrap gap-ds-sm"><button type="button" onClick={download} disabled={downloading} className="ds-button ds-button-primary min-h-12 gap-ds-md"><Download size={17} /><span>{downloading ? "Preparing PDF…" : "Download estimate"}</span></button><button type="button" onClick={() => window.print()} className="ds-button ds-button-secondary min-h-12 gap-ds-md"><Printer size={17} />Print / Save as PDF</button></div></div>{exportError && <p role="alert" className="type-body mt-ds-lg text-destructive">{exportError}</p>}<p className="type-caption mt-ds-lg text-muted-foreground">{eventPlan.clientName ? `Prepared for ${eventPlan.clientName} · ${reference}` : `Personalize your details above · ${reference}`}</p><p className="type-caption mt-ds-sm text-muted-foreground md:hidden">Swipe horizontally to explore the full-size estimate.</p></div><div className="quote-preview-scroll px-ds-lg pb-ds-2xl"><QuoteDocument ref={documentRef} reference={reference} prepared={prepared} /></div></section>
    <div className="quote-screen-only editorial-shell flex flex-wrap items-center justify-between gap-ds-lg py-ds-2xl"><p className="type-body text-muted-foreground">Something entirely your own? We’d love to hear it.</p><Link to="/custom-pieces" className="ds-button ds-button-secondary min-h-12 gap-ds-xl">Explore custom pieces <ArrowRight size={17} /></Link></div>
    <div className="quote-mobile-action mobile-booking-bar quote-screen-only fixed inset-x-0 bottom-0 z-40 grid grid-cols-[minmax(0,1fr)_minmax(0,2fr)] items-center gap-x-ds-md gap-y-ds-sm border-t border-border bg-background px-ds-lg py-ds-md lg:hidden"><div className="min-w-0"><p className="type-caption text-muted-foreground">Estimated total</p><p className="type-label tabular-nums" aria-live="polite" aria-atomic="true">{money(total)}</p></div><button type="button" aria-describedby="quote-mobile-guidance" onClick={() => step < 3 ? go(step + 1) : continueBooking()} className="ds-button ds-button-primary min-h-12 gap-ds-md"><span>{step === 1 ? "Review pieces" : step === 2 ? "View estimate" : bookingLabel}</span><ArrowRight size={17} className="shrink-0" /></button><p id="quote-mobile-guidance" className="quote-mobile-guidance type-caption col-span-2 text-muted-foreground">{`Step ${step} of 3 · Nothing reserved or charged`}</p></div>
  </main>;
}
