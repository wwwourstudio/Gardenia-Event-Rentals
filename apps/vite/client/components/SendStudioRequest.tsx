import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Check, CircleAlert, LoaderCircle, Send } from "lucide-react";
import { useRentals } from "../lib/rental-store";
import { notificationIsEnabled, UnconfirmedSubmissionError, type NotificationPayload } from "../lib/notifications";
import { contactEmail } from "../lib/gardenia-editorial";
import { useQuoteRequests } from "../lib/quote-requests";

export function SendStudioRequest({ payload, onBusyChange, onAccepted }: { payload: NotificationPayload; onBusyChange?: (busy: boolean) => void; onAccepted?: () => void }) {
  const { connections, notifyStudio, notifications } = useRentals();
  const requests = useQuoteRequests();
  const [busy, setBusy] = useState(false);
  const [sentReference, setSentReference] = useState("");
  const [unconfirmedReference, setUnconfirmedReference] = useState("");
  const sent = sentReference === payload.reference || requests.some(request => request.id === payload.reference && request.delivery === "Accepted by form service") || notifications.some(entry => entry.reference === payload.reference && entry.kind === payload.kind && entry.state === "accepted");
  const unconfirmed = !sent && !busy && (unconfirmedReference === payload.reference || requests.some(request => request.id === payload.reference && request.delivery === "Delivery unconfirmed") || notifications.some(entry => entry.reference === payload.reference && entry.kind === payload.kind && ["unknown", "sending"].includes(entry.state)));
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState("");
  const [copyFeedback, setCopyFeedback] = useState("");
  const lock = useRef(false);
  const errorRef = useRef<HTMLDivElement>(null);
  const successRef = useRef<HTMLParagraphElement>(null);
  useEffect(() => { setConsent(false); setError(""); setCopyFeedback(""); }, [payload.reference]);
  useEffect(() => {
    if (!sent || navigator.userActivation?.hasBeenActive === false) return;
    successRef.current?.focus({ preventScroll: true });
    successRef.current?.scrollIntoView({ block: "center" });
  }, [sent]);
  const requestText = `To: ${contactEmail}\nSubject: Gardenia request · ${payload.reference}\n\n${payload.message}`;
  const emailLink = `mailto:${contactEmail}?subject=${encodeURIComponent(`Gardenia request · ${payload.reference}`)}&body=${encodeURIComponent(payload.message)}`;
  useEffect(() => {
    if (!error) return;
    errorRef.current?.focus({ preventScroll: true });
    errorRef.current?.scrollIntoView({ block: "center" });
  }, [error]);
  const copy = async () => {
    try { await navigator.clipboard.writeText(requestText); setCopyFeedback("Request copied. Paste it into your own email when you’re ready."); }
    catch { setCopyFeedback("Copying isn’t available in this browser. Open the request text below, then select and copy it manually."); }
  };
  const send = async () => {
    if (!consent || lock.current || sent || unconfirmed) return;
    lock.current = true; setBusy(true); onBusyChange?.(true); setError(""); setCopyFeedback("");
    try { await notifyStudio(payload); setSentReference(payload.reference); onAccepted?.(); }
    catch (err) { if (err instanceof UnconfirmedSubmissionError) setUnconfirmedReference(payload.reference); setError(err instanceof Error ? err.message : "We couldn’t send. Your request is safe; use your email app instead."); }
    finally { lock.current = false; setBusy(false); onBusyChange?.(false); }
  };
  if (unconfirmed) return <section aria-label="Unconfirmed submission" className="my-ds-lg border border-warning-foreground bg-warning p-ds-lg text-warning-foreground">
    <h3 className="type-label">Check your reference before sending again</h3>
    <p role="status" className="type-body mt-ds-sm">A submission started, but its final outcome is unconfirmed. It may already have arrived. Direct resend is paused on this device to help avoid duplicate inquiries; nothing has been booked or charged.</p>
    <p className="type-label mt-ds-md break-words">{`Reference: ${payload.reference}`}</p>
    <p className="type-body mt-ds-sm">Ask Gardenia whether this reference was received before preparing another submission. Your details are kept below.</p>
    <Link to="/contact" className="ds-button ds-button-secondary mt-ds-lg">Contact Gardenia to check</Link>
    <details className="mt-ds-lg border-t border-warning-foreground/30 pt-ds-md"><summary className="type-label min-h-11 cursor-pointer content-center">View retained request</summary><label htmlFor={`unconfirmed-text-${payload.reference}`} className="ds-field-label mt-ds-md block">Your complete request</label><textarea id={`unconfirmed-text-${payload.reference}`} readOnly rows={8} value={requestText} className="ds-input type-body mt-ds-sm w-full resize-y" /></details>
  </section>;
  if (!notificationIsEnabled(connections, payload.kind) && !sent) return <div className="my-ds-lg border border-border bg-secondary p-ds-lg">
    <p className="type-label">Send by email</p>
    <p className="type-body mt-ds-sm text-pretty text-muted-foreground">Direct sending isn’t connected. Open your email app to send this request.</p>
    <div className="mt-ds-lg flex flex-wrap items-center gap-ds-lg">
      <a href={emailLink} className="ds-button ds-button-secondary min-h-12">Open prepared email</a>
      <button type="button" onClick={() => void copy()} className="type-label min-h-11 underline underline-offset-4">Copy complete request</button>
    </div>
    <p className="type-caption mt-ds-sm text-muted-foreground">Review the email and press Send there. Opening it does not send anything automatically.</p>
    {copyFeedback && <p role="status" className="type-caption mt-ds-md text-muted-foreground">{copyFeedback}</p>}
    <details className="mt-ds-md border-t border-border pt-ds-sm">
      <summary className="type-label min-h-11 cursor-pointer content-center">View and manually copy your request</summary>
      <label htmlFor={`offline-text-${payload.reference}`} className="ds-field-label mt-ds-md block">Your complete request</label>
      <textarea id={`offline-text-${payload.reference}`} readOnly rows={10} value={requestText} onFocus={event => event.currentTarget.select()} className="ds-input type-body mt-ds-sm min-h-48 w-full resize-y" />
    </details>
  </div>;
  return <section className="studio-request-feedback my-ds-lg border border-border bg-background p-ds-lg" aria-label="Send to the studio">
    <h3 className="type-label">Send directly to the studio</h3>
    <p className="type-caption mt-ds-sm text-pretty text-muted-foreground">Sends your details through Formspree. Your date isn’t booked.</p>
    {!!payload.images?.length && <p className="type-caption mt-ds-sm text-muted-foreground">{connections.attachments ? "Your inspiration images will be included." : "Images are not attached to direct submissions. Email the downloaded brief PDF separately."}</p>}
    <label className="type-caption mt-ds-md flex min-h-11 items-start gap-ds-sm"><input type="checkbox" checked={consent} disabled={sent || busy} onChange={event => setConsent(event.target.checked)} className="mt-ds-xs size-4 shrink-0 accent-primary" /><span>I agree to share these details with the studio and its form service for this inquiry, not marketing.</span></label>
    <button type="button" disabled={!consent || busy || sent} onClick={() => void send()} aria-describedby={error ? `send-error-${payload.reference}` : undefined} className="ds-button ds-button-primary mt-ds-md min-h-12 w-full gap-ds-sm">{busy ? <LoaderCircle size={17} className="animate-spin" /> : sent ? <Check size={17} /> : <Send size={17} />}<span>{busy ? "Sending request…" : sent ? "Accepted by email service" : error ? "Try sending again" : "Send my request"}</span></button>
    {busy && <p role="status" className="type-caption mt-ds-sm text-muted-foreground">Sending your plans. Please keep this page open; no payment is being taken.</p>}
    {!consent && !sent && <p className="type-caption mt-ds-sm text-muted-foreground">Give permission above to enable sending, or use your own email app.</p>}
    {sent && <p ref={successRef} tabIndex={-1} className="type-body mt-ds-md border-l-2 border-success-foreground bg-success p-ds-md text-pretty text-success-foreground focus-visible:outline-2 focus-visible:outline-ring">{`Accepted for delivery: ${payload.reference}. Inbox arrival and studio review aren’t confirmed.`}</p>}
    {error && <div ref={errorRef} id={`send-error-${payload.reference}`} tabIndex={-1} role="alert" className="mt-ds-lg border-l-2 border-destructive bg-destructive/5 p-ds-lg">
      <p className="type-label flex items-start gap-ds-sm text-destructive"><CircleAlert size={18} className="mt-ds-xs shrink-0" aria-hidden="true" />We couldn’t confirm your send.</p>
      <p className="type-body mt-ds-sm text-destructive">{error}</p>
      <p className="type-body mt-ds-md text-pretty text-muted-foreground">Details are kept. Check with Gardenia before retrying an uncertain delivery.</p>
      <p className="type-caption mt-ds-md break-words text-muted-foreground">{`Your follow-up reference: ${payload.reference}`}</p>
      <div className="mt-ds-md flex flex-wrap gap-x-ds-lg gap-y-ds-sm">
        <a href={emailLink} className="ds-button ds-button-secondary min-h-12">Open email request</a>
        <button type="button" onClick={() => void copy()} className="type-label min-h-11 underline underline-offset-4">Copy complete request</button>
        <Link to="/contact" className="type-label inline-flex min-h-11 items-center underline underline-offset-4">Contact Gardenia</Link>
      </div>
      {copyFeedback && <p role="status" className="type-caption mt-ds-md text-muted-foreground">{copyFeedback}</p>}
      <details className="mt-ds-md border-t border-border pt-ds-sm">
        <summary className="type-label min-h-11 cursor-pointer content-center">View and manually copy your request</summary>
        <label htmlFor={`send-text-${payload.reference}`} className="ds-field-label mt-ds-md block">Your complete request</label>
        <textarea id={`send-text-${payload.reference}`} readOnly rows={10} value={requestText} onFocus={event => event.currentTarget.select()} className="ds-input type-body mt-ds-sm min-h-48 w-full resize-y" />
      </details>
    </div>}
  </section>;
}
