import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, ArrowUpRight, ChevronDown, Info, X } from "lucide-react";
import { useRentals } from "../../lib/rental-store";
import { isEventDate, isGuestCount } from "../../lib/public-validation";
import { useCompass } from "./CompassProvider";
import { OccasionStep, DirectionStep, VenueStep } from "./CompassFormSteps";
import { CompassPiecesStep } from "./CompassPiecesStep";
import { CompassReviewStep } from "./CompassReviewStep";
import { CompassPlanSummary } from "./CompassPlanSummary";
import { CompassScenarioStep } from "./CompassScenarioStep";
import { useCompassSourcePath } from "./useCompassSourcePath";

const stepNames = ["Your occasion", "Your direction", "Your setting", "Your collection", "Your brief"];
const nextNames = ["Find my direction", "Set the scene", "Explore my pieces", "Review my brief"];

export function CompassWizard() {
  const { view, setView, step, setStep, close } = useCompass();
  const { eventDate, eventPlan, cart } = useRentals();
  const sourcePath = useCompassSourcePath();
  const planningTools = `/compass-tools?tool=pathway&from=${encodeURIComponent(sourcePath)}`;
  const [about, setAbout] = useState(false);
  const [attempted, setAttempted] = useState(false);
  const body = useRef<HTMLDivElement>(null);
  const compare = view === "simulate";
  const dateError = !!eventDate && !isEventDate(eventDate);
  const guestError = !!eventPlan.guests && !isGuestCount(eventPlan.guests, 10000);

  useEffect(() => {
    if (!body.current) return;
    body.current.scrollTop = 0;
    body.current.querySelector<HTMLElement>("#compass-step-title")?.focus({ preventScroll: true });
  }, [step, about, compare]);

  const focusField = (id: string) => requestAnimationFrame(() => {
    const field = body.current?.querySelector<HTMLElement>(`#${id}`);
    field?.focus({ preventScroll: true });
    field?.scrollIntoView({ block: "nearest" });
  });
  const checkOccasion = () => {
    if (!dateError && !guestError) return true;
    setAttempted(true);
    setAbout(false);
    if (compare) setView("pathway");
    setStep(0);
    focusField(dateError ? "compass-plan-date" : "compass-guests");
    return false;
  };
  const go = (next: number, validate = true) => {
    if (validate && next > step && !checkOccasion()) return;
    if (compare) setView("pathway");
    setAbout(false);
    setStep(next);
    if (next === step && !about && !compare) requestAnimationFrame(() => {
      if (!body.current) return;
      body.current.scrollTop = 0;
      body.current.querySelector<HTMLElement>("#compass-step-title")?.focus({ preventScroll: true });
    });
  };
  const openComparison = () => { setAbout(false); setView("simulate"); };
  const returnToPlan = () => { setAbout(false); if (compare) go(step, false); };

  return <>
    <div className="compass-wizard-layout grid min-h-0 flex-1">
      <nav className="compass-step-nav flex min-w-0 flex-col border-r border-border bg-background p-ds-md" aria-label="Celebration planning steps">
        <p className="compass-nav-caption type-caption mb-ds-md text-muted-foreground">YOUR PLAN, STEP BY STEP</p>
        <ol className="compass-step-list flex min-w-0 flex-col gap-ds-xs">
          <li><button type="button" aria-current={!about && !compare && step === 0 ? "step" : undefined} onClick={() => go(0, false)} className="compass-step-link type-label flex min-h-12 w-full items-center gap-ds-sm border border-transparent bg-background px-ds-md py-ds-sm text-left text-muted-foreground hover:bg-secondary aria-[current=step]:border-primary aria-[current=step]:bg-primary aria-[current=step]:text-primary-foreground"><span className="type-caption flex size-6 shrink-0 items-center justify-center" aria-hidden="true">01</span><span className="compass-step-name min-w-0 whitespace-nowrap">Your occasion</span></button></li>
          <li><button type="button" aria-current={!about && !compare && step === 1 ? "step" : undefined} onClick={() => go(1)} className="compass-step-link type-label flex min-h-12 w-full items-center gap-ds-sm border border-transparent bg-background px-ds-md py-ds-sm text-left text-muted-foreground hover:bg-secondary aria-[current=step]:border-primary aria-[current=step]:bg-primary aria-[current=step]:text-primary-foreground"><span className="type-caption flex size-6 shrink-0 items-center justify-center" aria-hidden="true">02</span><span className="compass-step-name min-w-0 whitespace-nowrap">Your direction</span></button></li>
          <li><button type="button" aria-current={!about && !compare && step === 2 ? "step" : undefined} onClick={() => go(2)} className="compass-step-link type-label flex min-h-12 w-full items-center gap-ds-sm border border-transparent bg-background px-ds-md py-ds-sm text-left text-muted-foreground hover:bg-secondary aria-[current=step]:border-primary aria-[current=step]:bg-primary aria-[current=step]:text-primary-foreground"><span className="type-caption flex size-6 shrink-0 items-center justify-center" aria-hidden="true">03</span><span className="compass-step-name min-w-0 whitespace-nowrap">Your setting</span></button></li>
          <li><button type="button" aria-current={!about && !compare && step === 3 ? "step" : undefined} onClick={() => go(3)} className="compass-step-link type-label flex min-h-12 w-full items-center gap-ds-sm border border-transparent bg-background px-ds-md py-ds-sm text-left text-muted-foreground hover:bg-secondary aria-[current=step]:border-primary aria-[current=step]:bg-primary aria-[current=step]:text-primary-foreground"><span className="type-caption flex size-6 shrink-0 items-center justify-center" aria-hidden="true">04</span><span className="compass-step-name min-w-0 whitespace-nowrap">Your collection</span></button></li>
          <li><button type="button" aria-current={!about && !compare && step === 4 ? "step" : undefined} onClick={() => go(4)} className="compass-step-link type-label flex min-h-12 w-full items-center gap-ds-sm border border-transparent bg-background px-ds-md py-ds-sm text-left text-muted-foreground hover:bg-secondary aria-[current=step]:border-primary aria-[current=step]:bg-primary aria-[current=step]:text-primary-foreground"><span className="type-caption flex size-6 shrink-0 items-center justify-center" aria-hidden="true">05</span><span className="compass-step-name min-w-0 whitespace-nowrap">Your brief</span></button></li>
        </ol>
        <details className="compass-nav-extras group mt-ds-md shrink-0 border-t border-border pt-ds-sm">
          <summary className="type-label flex min-h-11 cursor-pointer items-center justify-between gap-ds-sm text-muted-foreground"><span>Planning options</span><ChevronDown size={14} aria-hidden="true" className="shrink-0 group-open:rotate-180" /></summary>
          <div className="flex flex-col gap-ds-xs">
            <button type="button" onClick={openComparison} className="type-caption flex min-h-11 items-center gap-ds-sm text-left underline underline-offset-4">Compare a what-if<ArrowUpRight size={14} aria-hidden="true" /></button>
            <Link to={planningTools} className="type-caption flex min-h-11 items-center gap-ds-sm text-muted-foreground underline underline-offset-4">All planning tools<ArrowUpRight size={14} aria-hidden="true" /></Link>
            <button type="button" onClick={() => setAbout(previous => !previous)} aria-expanded={about} className="type-caption flex min-h-11 items-center gap-ds-sm text-left text-muted-foreground underline underline-offset-4"><Info size={14} aria-hidden="true" />{about ? "Return to my plan" : "How Compass works"}</button>
          </div>
        </details>
      </nav>

      <div ref={body} className="compass-step-body min-h-0 min-w-0 overscroll-contain p-ds-2xl">
        <form id="compass-step-form" className="mx-auto w-full max-w-3xl" noValidate onSubmit={event => { event.preventDefault(); if (step < 4 && !about && !compare) go(step + 1); }}>
          {!about && !compare && step === 0 && attempted && (dateError || guestError) && <p role="alert" className="type-body mb-ds-lg border-l-2 border-destructive bg-secondary p-ds-md text-destructive">A small detail needs attention. Correct the highlighted field, or leave it blank to keep exploring.</p>}
          {about ? <section aria-labelledby="compass-step-title">
            <span className="type-caption text-muted-foreground">A NOTE ON YOUR GUIDE</span>
            <h3 id="compass-step-title" tabIndex={-1} className="compass-step-title type-heading mt-ds-sm">Thoughtful, not all-knowing.</h3>
            <p className="type-body mt-ds-lg max-w-xl text-muted-foreground">Compass brings your occasion, inspiration, venue notes, and rental choices into one editable brief. You can move between steps and leave optional details open.</p>
            <p className="type-body mt-ds-lg max-w-xl text-muted-foreground">JEPA prototype guidance uses local rules, your choices, catalog and gallery descriptions, and sampled image colors. Compass is not a trained model or a live inference service.</p>
            <p className="type-body mt-ds-lg max-w-xl text-muted-foreground">Event details use this browser’s storage when available; notebook ideas and scenarios use this tab. Private briefs and uploaded images are not used for training. Closing Compass keeps your place while you browse.</p>
            <p className="type-body mt-ds-lg max-w-xl text-muted-foreground">Nothing is sent or reserved here. The studio still needs to confirm stock, venue suitability, delivery, fees, and payment terms.</p>
            <Link to="/contact" className="type-label mt-ds-lg inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4">Prefer a conversation? Contact the studio<ArrowUpRight size={15} aria-hidden="true" /></Link>
          </section> : compare ? <CompassScenarioStep /> : <>
            {step === 0 && <OccasionStep />}
            {step === 1 && <DirectionStep />}
            {step === 2 && <VenueStep />}
            {step === 3 && <CompassPiecesStep chooseDate={() => { go(0, false); focusField("compass-plan-date"); }} />}
            {step === 4 && <CompassReviewStep editStep={next => go(next, false)} />}
          </>}
        </form>
        <details className="compass-compact-tools mx-auto mt-ds-xl hidden max-w-3xl border-t border-border pt-ds-sm">
          <summary className="type-label flex min-h-11 cursor-pointer items-center justify-between gap-ds-sm">More planning options<ChevronDown size={16} aria-hidden="true" /></summary>
          <div className="flex flex-wrap gap-x-ds-lg gap-y-ds-xs">
            <button type="button" onClick={openComparison} className="type-caption inline-flex min-h-11 items-center gap-ds-xs underline underline-offset-4">Compare a what-if<ArrowUpRight size={14} aria-hidden="true" /></button>
            <button type="button" onClick={() => setAbout(previous => !previous)} className="type-caption inline-flex min-h-11 items-center gap-ds-xs underline underline-offset-4"><Info size={14} aria-hidden="true" />{about ? "Return to my plan" : "How Compass works"}</button>
            <Link to={planningTools} className="type-caption inline-flex min-h-11 items-center gap-ds-xs underline underline-offset-4">All planning tools<ArrowUpRight size={14} aria-hidden="true" /></Link>
          </div>
        </details>
      </div>
      <CompassPlanSummary editStep={next => go(next, false)} />
    </div>

    <footer className="compass-wizard-footer shrink-0 border-t border-border bg-background px-ds-xl py-ds-lg">
      <div className="flex items-center justify-between gap-ds-lg">
        <div className="compass-footer-progress min-w-0">
          <p className="type-label" role="status" aria-live="polite">{about ? "About your guide" : compare ? "What-if · your plan stays unchanged until you apply" : `Step ${step + 1} of 5 · ${stepNames[step]}`}</p>
          <span className="compass-footer-note type-caption mt-ds-xs block text-muted-foreground">Nothing sent. Nothing reserved. You’re still exploring.</span>
        </div>
        <div className="compass-footer-actions flex shrink-0 items-center gap-ds-sm">
          <button type="button" onClick={() => { if (!about && !compare && step > 0) go(step - 1, false); else close(); }} className="ds-button ds-button-secondary min-h-12 gap-ds-sm">{!about && !compare && step > 0 ? <ArrowLeft size={16} aria-hidden="true" /> : <X size={16} aria-hidden="true" />}{!about && !compare && step > 0 ? "Back" : "Close"}</button>
          {about || compare ? <button type="button" onClick={returnToPlan} className="ds-button ds-button-primary min-h-12 gap-ds-sm">Return to my plan<ArrowRight size={16} aria-hidden="true" /></button> : step < 4 ? <button type="submit" form="compass-step-form" className="ds-button ds-button-primary min-h-12 gap-ds-md">{nextNames[step]}<ArrowRight size={16} aria-hidden="true" /></button> : <Link to={cart.length ? "/quote" : "/request-quote?from=compass"} onClick={event => { if (!checkOccasion()) event.preventDefault(); }} className="ds-button ds-button-primary min-h-12 gap-ds-md">{cart.length ? "Review my quote" : "Continue to inquiry"}<ArrowRight size={16} aria-hidden="true" /></Link>}
        </div>
      </div>
    </footer>
  </>;
}
