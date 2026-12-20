import { useEffect } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, CircleAlert, FileCheck2, Loader2 } from "lucide-react";
import { QuoteRequestFields } from "./QuoteRequestFields";
import { QuoteRequestProgress } from "./QuoteRequestProgress";
import { QuoteRequestResult } from "./QuoteRequestResult";
import { QuoteRequestSummary } from "./QuoteRequestSummary";
import { QuoteRequestDeliveryTools } from "./QuoteRequestDeliveryTools";
import { QuoteValidationSummary } from "../QuoteValidationSummary";
import { requestSteps, useQuoteRequest } from "./useQuoteRequest";

const introductions = [
  { heading: "Your event", description: "Just the essentials. It’s fine if plans are still taking shape." },
  { heading: "Your vision", description: "Pick what you need help with. Photos and notes are optional." },
  { heading: "Your details", description: "How should Gardenia reach you?" },
  { heading: "Review & send", description: "Check everything, then send." },
];

export function QuoteRequestForm() {
  const controller = useQuoteRequest();
  const { step, navigateStep, saved, error, failureKind, sending, result, formRef, submit, canSend, prepared, reference, localWarning } = controller;
  const fieldIssues = Object.entries(controller.issues).filter(([, message]) => Boolean(message)).map(([key, message]) => ({ fieldId: `rq-${key}`, message }));
  useEffect(() => {
    if (!error || fieldIssues.length) return;
    const panel = document.getElementById("rq-send-error");
    panel?.focus({ preventScroll: true });
    panel?.scrollIntoView({ block: "center" });
  }, [error, failureKind]);

  return <section id="quote-request" aria-labelledby="quote-request-title" className="pb-ds-2xl">
    <div className="editorial-shell">
      <h2 id="quote-request-title" className="sr-only">Your design inquiry</h2>
      <div className="grid items-start gap-ds-xl lg:grid-cols-12 lg:gap-ds-2xl">
        <div id="quote-request-form" className="min-w-0 border border-border bg-background lg:col-span-8">
          <QuoteRequestProgress controller={controller} />
          {result ? <QuoteRequestResult controller={controller} /> : <form ref={formRef} noValidate onSubmit={submit} aria-busy={sending} aria-labelledby="request-step-heading" className="p-ds-lg md:p-ds-xl">
            <div className="mb-ds-md flex flex-wrap items-center justify-between gap-ds-sm">
              <p aria-live="polite" className="type-caption text-muted-foreground">{`Step ${step + 1} of 4 · * required`}</p>
              <p className="type-caption inline-flex items-center gap-ds-sm text-muted-foreground"><FileCheck2 size={14} aria-hidden="true" /><span>{saved ? "Draft saved" : "Keep this page open"}</span></p>
            </div>
            <h3 id="request-step-heading" tabIndex={-1} className="inquiry-step-title type-heading outline-none">{introductions[step].heading}</h3>
            <p className="type-body mb-ds-lg mt-ds-xs max-w-prose text-muted-foreground">{introductions[step].description}</p>
            {(step === 0 || step === 2) && controller.board.photos.length > 0 && <p role="status" className="type-body mb-ds-lg border-l-2 border-input bg-secondary/50 p-ds-md">{`${controller.board.photos.length} inspiration ${controller.board.photos.length === 1 ? "photo is" : "photos are"} waiting in Your vision. Your board stays with you as you complete these steps.`}</p>}
            <QuoteValidationSummary id="rq-validation-summary" issues={fieldIssues} />
            <fieldset disabled={sending || controller.board.busy} className="m-0 min-w-0 border-0 p-0"><legend className="sr-only">{requestSteps[step]}</legend><QuoteRequestFields controller={controller} /></fieldset>
            {sending && <p role="status" className="type-body mt-ds-lg text-muted-foreground">Sending your inquiry… Please keep this page open.</p>}
            {localWarning && <p role="status" className="type-body mt-ds-lg text-warning-foreground">{localWarning}</p>}
            {error && !fieldIssues.length && <div id="rq-send-error" tabIndex={-1} role="alert" className="mt-ds-lg space-y-ds-md border-l-2 border-destructive bg-destructive/5 p-ds-md">
              <h4 className="type-label flex items-center gap-ds-sm text-destructive"><CircleAlert size={18} className="shrink-0" aria-hidden="true" /><span>{failureKind === "delivery" ? "Delivery not confirmed" : "One detail needs attention"}</span></h4>
              <p className="type-body text-destructive">{error}</p>
              {failureKind === "delivery" && <p className="type-body text-muted-foreground">Check with Gardenia before retrying or emailing to avoid a duplicate. Your entered details are still here.</p>}
              {prepared && <><p className="type-caption break-words text-muted-foreground">{`Use reference ${reference} when following up.`}</p><QuoteRequestDeliveryTools controller={controller} /></>}
              <Link to="/contact" className="type-label inline-flex min-h-11 items-center underline underline-offset-4">Contact Gardenia for help</Link>
            </div>}
            <div className="inquiry-actions mt-ds-lg flex flex-col-reverse gap-ds-md border-t border-border pt-ds-lg sm:flex-row sm:items-center sm:justify-between">
              {step > 0 ? <button type="button" disabled={sending} onClick={() => navigateStep(step - 1)} className="type-label inline-flex min-h-12 items-center justify-center gap-ds-sm text-muted-foreground hover:text-foreground disabled:opacity-50"><ArrowLeft size={16} aria-hidden="true" />Back</button> : <p className="type-caption text-center text-muted-foreground">No payment. No commitment.</p>}
              <button type="submit" disabled={sending || controller.board.busy} aria-describedby={error ? fieldIssues.length ? "rq-validation-summary" : "rq-send-error" : step === 3 ? "rq-delivery-help" : undefined} className="ds-button ds-button-primary min-h-12 gap-ds-md whitespace-normal px-ds-lg disabled:cursor-wait disabled:opacity-50"><span>{sending ? "Sending…" : controller.board.busy ? "Preparing photos…" : step === 3 ? failureKind === "delivery" ? "Retry sending inquiry" : canSend ? "Send design inquiry" : "Prepare my email" : step === 0 ? "Continue to design" : step === 1 ? "Continue to contact" : "Review my inquiry"}</span>{sending ? <Loader2 size={17} className="shrink-0 motion-safe:animate-spin" aria-hidden="true" /> : <ArrowRight size={17} className="shrink-0" aria-hidden="true" />}</button>
            </div>
            {step === 3 && <p id="rq-delivery-help" className="type-caption mt-ds-md text-muted-foreground">{canSend ? "Submitted through the configured form service. Not a confirmed booking." : "Online sending is not connected. Next, review and send the prepared inquiry from your own email app."}</p>}
          </form>}
        </div>
        <div className="min-w-0 lg:col-span-4"><QuoteRequestSummary controller={controller} /></div>
      </div>
    </div>
  </section>;
}
