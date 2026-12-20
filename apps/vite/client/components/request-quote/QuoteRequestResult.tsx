import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowUpRight, CheckCircle2, Mail } from "lucide-react";
import { contactEmail } from "../../lib/gardenia-editorial";
import { displayDate } from "../../lib/rental-store";
import { QuoteRequestDeliveryTools } from "./QuoteRequestDeliveryTools";
import type { QuoteRequestController } from "./useQuoteRequest";

export function QuoteRequestResult({ controller }: { controller: QuoteRequestController }) {
  const { result, reference, localWarning, draft } = controller;
  const followUpLink = `mailto:${contactEmail}?subject=${encodeURIComponent(`My Gardenia inquiry · ${reference}`)}&body=${encodeURIComponent(`Hello Gardenia,\n\nI’d like to follow up on inquiry ${reference}.\nEvent date: ${draft.flexibleDate ? "Flexible / still deciding" : displayDate(draft.date)}\nReply email: ${draft.email.trim()}\n\nMy question or update:\n\nThank you!`)}`;
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    document.getElementById("quote-request-form")?.scrollIntoView({ block: "start" });
    heading.current?.focus({ preventScroll: true });
  }, []);
  return <section aria-labelledby="request-result-heading" className="space-y-ds-lg p-ds-lg md:p-ds-xl">
    {result === "accepted" ? <CheckCircle2 size={32} strokeWidth={1.2} className="text-success-foreground" aria-hidden="true" /> : <Mail size={32} strokeWidth={1.2} aria-hidden="true" />}
    <div>
      <p className="type-caption mb-ds-sm text-muted-foreground">{result === "accepted" ? "ACCEPTED BY THE FORM SERVICE" : "PREPARED · NOT SENT"}</p>
      <h3 ref={heading} tabIndex={-1} id="request-result-heading" className="type-heading outline-none">{result === "accepted" ? "Your inquiry is on its way." : "One last step: send your email."}</h3>
      <p className="type-body mt-ds-md max-w-prose text-muted-foreground">{result === "accepted" ? "The form service accepted your request for delivery. This isn’t an acknowledgment from Gardenia or a confirmed booking." : "Online sending isn’t connected. Your complete inquiry is ready — open your email app, review it, and press Send there."}</p>
    </div>
    <p className="type-label break-words border-y border-border py-ds-md">{`INQUIRY REFERENCE · ${reference}`}</p>
    {localWarning && <p role="status" className="type-body text-warning-foreground">{localWarning}</p>}
    <QuoteRequestDeliveryTools controller={controller} />
    <div className="border-l-2 border-input pl-ds-md">
      <h4 className="type-label">What happens next</h4>
      <p className="type-body mt-ds-sm text-muted-foreground">Once your inquiry reaches Gardenia, the studio can discuss design direction, availability, and a proposal. Keep your reference when following up.</p>
      <p className="type-body mt-ds-sm text-muted-foreground">{`Reply times vary. Check ${draft.email.trim()} and your spam folder, or call if your date is approaching.`}</p>
      <p className="type-caption mt-ds-sm text-muted-foreground">No payment taken. No date, inventory, or delivery reserved.</p>
      <a href={followUpLink} className="type-label mt-ds-sm inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4">Follow up with your reference<ArrowUpRight size={15} aria-hidden="true" /></a>
    </div>
    {result === "email" ? <button type="button" onClick={() => { controller.setResult(""); controller.navigateStep(3); }} className="type-label inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4"><ArrowLeft size={15} aria-hidden="true" />Back to review</button> : <Link to="/contact" className="type-label inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4">Follow up with Gardenia<ArrowUpRight size={15} aria-hidden="true" /></Link>}
  </section>;
}
