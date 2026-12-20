import { useEffect, useRef, useState, type FormEvent } from "react";
import { lockPageScroll } from "../../lib/page-scroll-lock";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight, Check, CheckCircle2, LockKeyhole, PlugZap, X } from "lucide-react";
import { useAdminWorkspace } from "../../lib/admin-workspace";
import { AdminGoogleConnection } from "./AdminGoogleConnection";

export function AdminOnboarding() {
  const { preferences, save, onboardingOpen: open, setOnboardingOpen } = useAdminWorkspace();
  const navigate = useNavigate();
  const dialog = useRef<HTMLDialogElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState(preferences);
  const [error, setError] = useState("");
  const [dismissNotice, setDismissNotice] = useState("");
  const [launchNext, setLaunchNext] = useState(false);
  useEffect(() => {
    if (!open || !dialog.current) return;
    const previous = document.activeElement as HTMLElement | null;
    setStep(0); setDraft(preferences); setError(""); dialog.current.showModal(); title.current?.focus({ preventScroll: true }); const releaseScroll = lockPageScroll();
    return () => { dialog.current?.close(); releaseScroll(); if (previous?.isConnected) previous.focus({ preventScroll: true }); };
  }, [open]);
  useEffect(() => { title.current?.focus({ preventScroll: true }); content.current?.scrollTo(0, 0); }, [step]);
  const dismiss = () => {
    try { save({ ...draft, dismissed: true }); setDismissNotice(""); }
    catch { setDismissNotice("Setup closed without saving because browser storage is unavailable. You can keep using Studio and reopen the setup guide later."); }
    // Closing optional onboarding must never depend on storage permission.
    setOnboardingOpen(false);
  };
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setError("");
    if (step === 0 && !draft.name.trim()) { setError("Enter your first name, or choose Set up later."); document.getElementById("admin-preferred-name")?.focus(); return; }
    if (step < 3) { setStep(step + 1); return; }
    try { save({ ...draft, name: draft.name.trim(), dismissed: true, onboarded: true }); setOnboardingOpen(false); if (launchNext) navigate("/dashboard/connections"); } catch (failure) { setError((failure as Error).message); }
  };
  const heading = ["Make yourself at home.", "A workspace around your day.", "Three providers. One place.", "Your studio, your direction."][step];
  return <>{dismissNotice && <aside role="status" className="fixed bottom-ds-3xl right-ds-md z-50 max-w-sm border border-border bg-background p-ds-lg text-foreground"><p className="type-body">{dismissNotice}</p><button type="button" onClick={() => setDismissNotice("")} className="ds-button ds-button-secondary mt-ds-md">Dismiss notice</button></aside>}<dialog ref={dialog} onCancel={event => { event.preventDefault(); dismiss(); }} aria-labelledby="admin-onboarding-title" aria-describedby="admin-onboarding-description" className="workspace-dialog m-auto w-full max-w-5xl border border-border bg-background p-0 text-foreground">
    <div className="grid md:grid-cols-[0.7fr_1.3fr]">
      <aside className="flex flex-col bg-primary p-ds-xl text-primary-foreground md:p-ds-2xl" aria-label="Onboarding progress">
        <span className="type-label">GARDENIA / STUDIO</span>
        <p className="type-body mt-ds-lg text-primary-foreground/75">A little setup.<br />A more considered workflow.</p>
        <ol className="mt-ds-xl grid gap-ds-md md:mt-ds-2xl">
          <li aria-current={step === 0 ? "step" : undefined} className="type-label flex items-center gap-ds-md text-primary-foreground/60 aria-[current=step]:text-primary-foreground"><span className="flex size-8 items-center justify-center rounded-full border border-primary-foreground/40">{step > 0 ? <Check size={14} /> : "1"}</span>Welcome</li>
          <li aria-current={step === 1 ? "step" : undefined} className="type-label flex items-center gap-ds-md text-primary-foreground/60 aria-[current=step]:text-primary-foreground"><span className="flex size-8 items-center justify-center rounded-full border border-primary-foreground/40">{step > 1 ? <Check size={14} /> : "2"}</span>Your workflow</li>
          <li aria-current={step === 2 ? "step" : undefined} className="type-label flex items-center gap-ds-md text-primary-foreground/60 aria-[current=step]:text-primary-foreground"><span className="flex size-8 items-center justify-center rounded-full border border-primary-foreground/40">{step > 2 ? <Check size={14} /> : "3"}</span>Connections</li>
          <li aria-current={step === 3 ? "step" : undefined} className="type-label flex items-center gap-ds-md text-primary-foreground/60 aria-[current=step]:text-primary-foreground"><span className="flex size-8 items-center justify-center rounded-full border border-primary-foreground/40">4</span>Review & begin</li>
        </ol>
        <div className="mt-auto hidden border-t border-primary-foreground/20 pt-ds-xl md:block"><LockKeyhole size={20} aria-hidden="true" /><p className="type-body mt-ds-md text-primary-foreground/75">You stay in control. Guidance never changes prices, confirms bookings, or sends a message for you.</p></div>
      </aside>
      <form onSubmit={submit} className="flex min-w-0 flex-col">
        <header className="flex items-center justify-between border-b border-border px-ds-xl py-ds-md"><span className="type-caption text-muted-foreground">{`ADMIN WELCOME / 0${step + 1}`}</span><button type="button" onClick={dismiss} className="flex size-11 items-center justify-center hover:bg-muted" aria-label="Save onboarding for later"><X size={18} /></button></header>
        <div ref={content} className="min-h-80 overflow-y-auto p-ds-xl md:p-ds-2xl">
          <h2 ref={title} tabIndex={-1} id="admin-onboarding-title" className="owner-page-title focus:outline-none">{heading}</h2>
          <p id="admin-onboarding-description" className="type-body mt-ds-md text-muted-foreground">{["Let’s organize the studio around you. You can revisit this guide at any time.", "Choose what you reach for first. We’ll place that work at the top of your overview.", "A single connection desk for Google, GitHub, and GoDaddy—with honest status at every step.", "Your preferences are ready. This finishes the welcome guide, not website deployment."][step]}</p>
          {step === 0 && <div className="mt-ds-xl space-y-ds-lg"><div className="ds-field"><label htmlFor="admin-preferred-name" className="ds-field-label">What should we call you?</label><input autoComplete="given-name" id="admin-preferred-name" maxLength={60} required value={draft.name} onChange={event => setDraft({ ...draft, name: event.target.value })} placeholder="Your first name" className="ds-input" /></div><p className="type-body border-l-2 border-border pl-ds-md text-muted-foreground">These are browser-local preferences, not a new admin account or a change to permissions. Firebase access remains controlled by your owner-only rules.</p></div>}
          {step === 1 && <div className="mt-ds-xl space-y-ds-xl"><fieldset className="ds-radio-group gap-ds-md"><legend className="type-label mb-ds-md">Where does your day usually begin?</legend><label className="ds-radio border border-border p-ds-md"><input type="radio" name="admin-focus" checked={draft.focus === "requests"} onChange={() => setDraft({ ...draft, focus: "requests" })} />Requests & event operations</label><label className="ds-radio border border-border p-ds-md"><input type="radio" name="admin-focus" checked={draft.focus === "collection"} onChange={() => setDraft({ ...draft, focus: "collection" })} />Collection & inventory</label><label className="ds-radio border border-border p-ds-md"><input type="radio" name="admin-focus" checked={draft.focus === "editorial"} onChange={() => setDraft({ ...draft, focus: "editorial" })} />Galleries & journal</label></fieldset><label className="type-body flex items-start gap-ds-md"><input type="checkbox" className="mt-ds-xs size-5 shrink-0 accent-primary" checked={draft.guidance} onChange={event => setDraft({ ...draft, guidance: event.target.checked })} />Show contextual Compass guidance by default</label><p className="type-body text-muted-foreground">JEPA-inspired, explainable local checks—not a trained model. No private data is used for training.</p></div>}
          {step === 2 && <div className="mt-ds-xl space-y-ds-lg"><AdminGoogleConnection compact onNavigate={dismiss} /><div className="divide-y divide-border border-y border-border"><div className="flex flex-wrap items-center justify-between gap-ds-md py-ds-md"><span className="type-label">GitHub / code & deployment</span><span className="type-caption text-muted-foreground">Integration required</span></div><div className="flex flex-wrap items-center justify-between gap-ds-md py-ds-md"><span className="type-label">GoDaddy / custom domain</span><span className="type-caption text-muted-foreground">Integration required</span></div></div><p className="type-body text-muted-foreground">Google sign-in does not authorize Analytics reporting or publish the site. Secure reporting authorization, hosting, DNS, TLS, and a shared rental backend still need provisioning. No passwords or secret keys belong here.</p><p className="type-body flex items-start gap-ds-md border border-border bg-secondary p-ds-md"><PlugZap size={20} className="mt-ds-xs shrink-0" aria-hidden="true" />Use Analytics now to import aggregate GA4 property reports. Keep owner-only access rules enabled for client records.</p></div>}
          {step === 3 && <div className="mt-ds-xl space-y-ds-lg"><CheckCircle2 size={28} strokeWidth={1.4} className="text-accent-foreground" aria-hidden="true" /><dl className="grid grid-cols-2 gap-ds-md border-y border-border py-ds-lg"><dt className="type-label">Your name</dt><dd className="type-body">{draft.name}</dd><dt className="type-label">Start with</dt><dd className="type-body">{draft.focus === "requests" ? "Requests & events" : draft.focus === "collection" ? "Collection & inventory" : "Galleries & journal"}</dd><dt className="type-label">Compass</dt><dd className="type-body">{draft.guidance ? "Visible by default" : "Available when needed"}</dd></dl><label className="type-body flex items-start gap-ds-md"><input type="checkbox" className="mt-ds-xs size-5 shrink-0 accent-primary" checked={launchNext} onChange={event => setLaunchNext(event.target.checked)} />Take me to Connections & launch next</label></div>}
          {error && <p role="alert" className="type-body mt-ds-lg text-destructive">{error}</p>}
        </div>
        <footer className="mt-auto flex flex-wrap items-center justify-between gap-ds-md border-t border-border p-ds-xl"><button type="button" onClick={step ? () => { setError(""); setStep(step - 1); } : dismiss} className="type-label flex min-h-12 items-center gap-ds-sm text-muted-foreground">{step > 0 && <ArrowLeft size={16} />}{step ? "Back" : "Set up later"}</button><button type="submit" className="ds-button ds-button-primary min-h-12 gap-ds-md">{step === 3 ? "Open my workspace" : "Continue"}<ArrowRight size={16} aria-hidden="true" /></button></footer>
      </form>
    </div>
  </dialog></>;
}
