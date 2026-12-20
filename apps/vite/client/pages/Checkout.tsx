import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, CircleAlert, FileText, LockKeyhole, Mail } from "lucide-react";
import { CheckoutSummary } from "../components/CheckoutSummary";
import { RentalRequestPreview } from "../components/RentalRequestPreview";
import { CheckoutIntro, CheckoutEmptyState, CheckoutHelp } from "../components/checkout/CheckoutEditorial";
import { CheckoutEventStep, CheckoutDetailsStep } from "../components/checkout/CheckoutFormSteps";
import { CheckoutReviewStep } from "../components/checkout/CheckoutReviewStep";
import { useCheckoutFlow } from "../components/checkout/useCheckoutFlow";
import { money } from "../lib/rental-store";
import { QuoteSelectionGuidance } from "../components/QuoteSelectionGuidance";
import { QuoteValidationSummary } from "../components/QuoteValidationSummary";

export default function Checkout() {
  const flow = useCheckoutFlow();
  const { parameters, currentRequest, rentals, step, furthestStep, go, errors, checking, preparingRequest, submit, accepted } = flow;
  const { cart, total } = rentals;
  const fieldIssues = [
    { fieldId: "checkout-date", message: errors.date },
    { fieldId: "checkout-address", message: errors.address },
    { fieldId: "customer-name", message: errors.name },
    { fieldId: "customer-email", message: errors.email },
    { fieldId: "customer-phone", message: errors.phone },
    { fieldId: "checkout-terms", message: errors.terms },
  ];
  const title = step === 1 ? "Your event" : step === 2 ? "Your details" : "Review your quote";
  const description = step === 1 ? "Add your date, venue, and delivery or pickup preference." : step === 2 ? "Tell us who’s celebrating and how to reach you." : "A final look at the pieces and plans for your celebration. Edit anything below.";
  const actionLabel = step === 1 ? "Your details" : step === 2 ? "Review quote" : !accepted ? "Confirm details" : flow.saveFailed ? "Try preparing again" : "Prepare quote request";
  const focusConfirmation = () => {
    const confirmation = document.getElementById("checkout-terms");
    confirmation?.focus({ preventScroll: true });
    confirmation?.scrollIntoView({ block: "center", behavior: "auto" });
  };

  if (parameters.has("request")) {
    if (currentRequest) return <RentalRequestPreview order={currentRequest} />;
    return <main className="min-h-screen bg-background text-foreground">
      <div className="editorial-shell py-ds-3xl">
        <FileText size={34} strokeWidth={1} className="mb-ds-xl text-muted-foreground" aria-hidden="true" />
        <p className="type-caption mb-ds-md text-muted-foreground">YOUR GARDENIA REQUEST</p>
        <h1 className="type-heading">Let’s find your plans.</h1>
        <p className="type-body mt-ds-lg max-w-xl text-pretty text-muted-foreground">No saved request on this device. Contact Gardenia with your reference for booking details.</p>
        <div className="mt-ds-xl flex flex-wrap gap-ds-md"><Link to="/contact" className="ds-button ds-button-primary min-h-14 gap-ds-lg">Contact the studio <ArrowUpRight size={17} aria-hidden="true" /></Link><Link to="/quote" className="ds-button ds-button-secondary min-h-14">Back to my collection</Link></div>
      </div>
    </main>;
  }

  return <main className="rental-checkout-flow min-h-screen bg-background text-foreground">
    <div className="editorial-shell pb-ds-2xl pt-ds-lg md:pt-ds-xl">
      <CheckoutIntro />
      {!cart.length ? <CheckoutEmptyState /> : <>
        <div className="flex items-center justify-between gap-ds-md border-b border-border py-ds-md lg:hidden">
          <p className="type-caption text-muted-foreground">{`${cart.length} ${cart.length === 1 ? "selection" : "selections"} in your collection`}</p>
          <a href={step === 3 ? "#checkout-review-costs" : "#checkout-summary"} className="type-label inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4">View estimate <ArrowRight size={14} aria-hidden="true" /></a>
        </div>
        <div className="checkout-workspace grid items-start gap-ds-2xl pt-ds-xl lg:grid-cols-[7fr_5fr] lg:pt-ds-2xl lg:gap-x-[5%]">
          <div className="min-w-0">
            <nav aria-label="Checkout progress" className="mb-ds-2xl">
              <ol className="mobile-checkout-steps grid grid-cols-3 gap-ds-sm border-b border-border">
                <li><button type="button" aria-current={step === 1 ? "step" : undefined} onClick={() => go(1)} className="type-label flex min-h-16 w-full items-center gap-ds-sm border-b-2 border-transparent pb-ds-md text-left text-muted-foreground aria-[current=step]:border-primary aria-[current=step]:text-foreground sm:gap-ds-md">
                  <span data-active={step === 1} className="type-caption flex size-8 shrink-0 items-center justify-center rounded-full bg-secondary text-muted-foreground data-[active=true]:bg-primary data-[active=true]:text-primary-foreground">{step > 1 ? <Check size={14} aria-label="Complete" /> : "01"}</span><span>Your event</span>
                </button></li>
                <li><button type="button" disabled={furthestStep < 2} aria-current={step === 2 ? "step" : undefined} onClick={() => go(2)} className="type-label flex min-h-16 w-full items-center gap-ds-sm border-b-2 border-transparent pb-ds-md text-left text-muted-foreground aria-[current=step]:border-primary aria-[current=step]:text-foreground disabled:cursor-not-allowed disabled:opacity-50 sm:gap-ds-md">
                  <span data-active={step === 2} className="type-caption flex size-8 shrink-0 items-center justify-center rounded-full bg-secondary text-muted-foreground data-[active=true]:bg-primary data-[active=true]:text-primary-foreground">{step > 2 ? <Check size={14} aria-label="Complete" /> : "02"}</span><span>Your details</span>
                </button></li>
                <li><button type="button" disabled={furthestStep < 3} aria-current={step === 3 ? "step" : undefined} onClick={() => go(3)} className="type-label flex min-h-16 w-full items-center gap-ds-sm border-b-2 border-transparent pb-ds-md text-left text-muted-foreground aria-[current=step]:border-primary aria-[current=step]:text-foreground disabled:cursor-not-allowed disabled:opacity-50 sm:gap-ds-md">
                  <span data-active={step === 3} className="type-caption flex size-8 shrink-0 items-center justify-center rounded-full bg-secondary text-muted-foreground data-[active=true]:bg-primary data-[active=true]:text-primary-foreground">03</span><span>Review</span>
                </button></li>
              </ol>
            </nav>
            <form id="checkout-form" noValidate onSubmit={submit} aria-labelledby="checkout-step-heading" aria-busy={checking || preparingRequest} className="scroll-mt-ds-xl">
              <div className="mb-ds-xl">
                <div className="mb-ds-md flex flex-wrap items-center justify-between gap-ds-sm"><p className="type-caption text-muted-foreground">{`STEP 0${step} OF 03`}</p><p className="type-caption text-muted-foreground">* Required fields</p></div>
                <h2 id="checkout-step-heading" tabIndex={-1} className="type-heading outline-none">{title}</h2>
                <p className="type-body mt-ds-md max-w-lg text-muted-foreground">{description}</p>
              </div>
              {step < 3 && <QuoteSelectionGuidance date={rentals.eventDate} onEditDate={() => { go(1); window.setTimeout(() => document.getElementById("checkout-date")?.focus(), 0); }} />}
              <QuoteValidationSummary id="checkout-validation-summary" issues={fieldIssues} />
              <fieldset disabled={checking || preparingRequest} className="m-0 min-w-0 border-0 p-0">
              <legend className="sr-only">Rental request details</legend>
              {step === 1 && <CheckoutEventStep flow={flow} />}
              {step === 2 && <CheckoutDetailsStep flow={flow} />}
              {step === 3 && <CheckoutReviewStep flow={flow} />}
              </fieldset>
              {(checking || preparingRequest) && <p role="status" className="type-caption mt-ds-lg text-muted-foreground">{checking ? "Checking the delivery area. Please keep this page open." : "Preparing your request on this device. Nothing is being emailed or charged."}</p>}
              {errors.general && <div id="checkout-form-error" tabIndex={-1} role="alert" className="mt-ds-xl border-l-2 border-destructive bg-destructive/5 p-ds-lg">
                <p className="type-label mb-ds-sm flex items-start gap-ds-sm text-destructive"><CircleAlert size={18} className="mt-ds-xs shrink-0" aria-hidden="true" />{!rentals.cartValid ? "Let’s revisit a few pieces." : flow.saveFailed ? "Your plans are still here." : "Your estimate needs a closer look."}</p>
                <p className="type-body text-destructive">{errors.general}</p>
                <div className="mt-ds-md flex flex-col items-start gap-ds-sm sm:flex-row sm:flex-wrap sm:items-center sm:gap-ds-lg">
                  <Link to={rentals.cartValid ? "/quote#estimate-preview-heading" : "/quote#quote-items-heading"} className="ds-button ds-button-secondary min-h-12">{rentals.cartValid ? "View & download estimate" : "Review selected rentals"}</Link>
                  <Link to="/contact" className="type-label inline-flex min-h-11 items-center underline underline-offset-4">Ask Gardenia for help</Link>
                </div>
                {flow.saveFailed && <p className="type-caption mt-ds-md text-muted-foreground">You can retry below without re-entering your details. Preparing a request does not send it to the studio.</p>}
              </div>}
              <div className="public-form-actions mt-ds-xl flex flex-wrap items-center justify-between gap-ds-md border-t border-border pt-ds-xl">
                {step === 1 ? <Link to="/quote" className="type-caption inline-flex min-h-12 items-center gap-ds-sm text-muted-foreground hover:text-foreground"><ArrowLeft size={15} aria-hidden="true" />Back to collection</Link> : <button type="button" disabled={checking || preparingRequest} onClick={() => go(step - 1)} className="type-caption inline-flex min-h-12 items-center gap-ds-sm text-muted-foreground hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"><ArrowLeft size={15} aria-hidden="true" />Previous step</button>}
                <button type={step === 3 && !accepted ? "button" : "submit"} onClick={step === 3 && !accepted ? focusConfirmation : undefined} aria-describedby={step === 3 ? "checkout-confirmation-help" : undefined} disabled={checking || preparingRequest} className="mobile-inline-submit ds-button ds-button-primary min-h-14 gap-ds-lg disabled:cursor-wait disabled:opacity-50"><span>{preparingRequest ? "Preparing request…" : checking ? "Checking address…" : actionLabel}</span><ArrowRight size={17} aria-hidden="true" /></button>
              </div>
              <p className="type-caption mt-ds-lg flex items-center gap-ds-sm text-muted-foreground"><LockKeyhole size={14} strokeWidth={1.2} className="shrink-0" aria-hidden="true" />Your card details are never collected on this form.</p>
            </form>
            <aside className="mt-ds-2xl flex items-start gap-ds-md border-t border-border pt-ds-xl" aria-label="Studio assistance">
              <Mail size={20} strokeWidth={1.1} className="mt-ds-xs shrink-0 text-muted-foreground" aria-hidden="true" /><div><h3 className="type-label">A real person, behind every detail.</h3><p className="type-body mt-ds-sm text-muted-foreground">Not quite sure about something? <Link to="/contact" className="text-foreground underline underline-offset-4">Ask the studio</Link> before you continue.</p></div>
            </aside>
          </div>
          <div data-review={step === 3} className="checkout-summary-column min-w-0 lg:sticky lg:top-ds-xl"><CheckoutSummary compact={step === 3} /></div>
        </div>
        <div className="quote-mobile-action mobile-booking-bar fixed inset-x-0 bottom-0 z-40 grid grid-cols-[minmax(0,1fr)_minmax(0,2fr)] items-center gap-x-ds-md gap-y-ds-sm border-t border-border bg-background px-ds-lg py-ds-md lg:hidden">
          <a href={step === 3 ? "#checkout-review-costs" : "#checkout-summary"} aria-label={`View estimated total, ${money(total)}`} className="flex min-h-12 min-w-0 flex-col justify-center"><span className="type-caption text-muted-foreground">Estimated total</span><span className="type-label tabular-nums">{money(total)}</span></a>
          <button type={step === 3 && !accepted ? "button" : "submit"} form="checkout-form" onClick={step === 3 && !accepted ? focusConfirmation : undefined} aria-describedby="checkout-mobile-guidance" disabled={checking || preparingRequest} className="ds-button ds-button-primary min-h-12 gap-ds-md disabled:cursor-wait disabled:opacity-50"><span>{preparingRequest ? "Preparing…" : checking ? "Checking…" : step === 3 ? accepted ? "Prepare request" : "Confirm details" : step === 2 ? "Review quote" : "Continue"}</span><ArrowRight size={16} aria-hidden="true" /></button>
          <p id="checkout-mobile-guidance" aria-live="polite" className="quote-mobile-guidance type-caption col-span-2 text-muted-foreground">{step === 3 ? accepted ? "Next: choose how to send · No payment now" : "Confirm your reviewed details · No payment now" : `Step ${step} of 3 · Review before sending · No payment now`}</p>
        </div>
      </>}
      <CheckoutHelp />
    </div>
  </main>;
}
