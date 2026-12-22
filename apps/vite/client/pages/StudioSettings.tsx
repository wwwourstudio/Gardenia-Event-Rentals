import { useEffect, useRef, useState, type FormEvent } from "react";
import { useSearchParams } from "react-router-dom";
import { CheckCircle2, CircleAlert, HardDrive, Info, LoaderCircle, RotateCcw, Save } from "lucide-react";
import { PaymentSettings, DeliverySettings, type SettingsUpdate } from "../components/settings/RentalSettings";
import { CheckoutSettings, ActivitySettings, DataSettings } from "../components/settings/SettingsOperations";
import { EmailSettings } from "../components/settings/EmailSettings";
import { SettingsHeader, SettingsNavigation, SettingsReviewDialog, sectionDetails, type SettingChange, type SettingsSection } from "../components/settings/SettingsWorkspace";
import { validateRentalSettings } from "../lib/studio-preferences";
import { validFormEndpoint } from "../lib/notifications";
import { money, useRentals, type Settings } from "../lib/rental-store";
import { PricingSettings } from "../components/settings/PricingSettings";
import { defaultChargePolicy } from "../lib/rental-charge-policy";
import { confirmAction } from "../components/ConfirmDialog";

const copySettings = (settings: Settings): Settings => ({ ...settings, categoryPayments: { ...settings.categoryPayments }, ...(settings.pricing ? { pricing: { ...settings.pricing, weekendDays: [...settings.pricing.weekendDays] } } : {}) });
const paymentLabel = (type: string, value: number) => value > 0 ? type === "percent" ? `${value}% of event total` : `${money(value)} fixed minimum` : "Not configured";

export default function StudioSettings() {
  const { settings, setSettings, connections } = useRentals();
  const [searchParams, setSearchParams] = useSearchParams();
  const requested = searchParams.get("section") ?? "payments";
  const active: SettingsSection = Object.prototype.hasOwnProperty.call(sectionDetails, requested) ? requested as SettingsSection : "payments";
  const [draft, setDraft] = useState<Settings>(() => copySettings(settings));
  const [base, setBase] = useState<Settings>(() => copySettings(settings));
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const [invalidCategory, setInvalidCategory] = useState("");
  const [emailDirty, setEmailDirty] = useState(false);
  const [emailBusy, setEmailBusy] = useState(false);
  const [emailReset, setEmailReset] = useState(0);
  const [search, setSearch] = useState("");
  const [dialog, setDialog] = useState<"review" | "discard" | null>(null);
  const errorRef = useRef<HTMLParagraphElement>(null);
  const dirty = JSON.stringify(copySettings(draft)) !== JSON.stringify(base);
  const conflict = JSON.stringify(copySettings(settings)) !== JSON.stringify(base);
  const activeRental = active === "pricing" || active === "payments" || active === "delivery" || active === "checkout";
  const activeDirty = active === "email" ? emailDirty : activeRental && dirty;
  const editable = activeRental || active === "email";
  const formId = active === "email" ? "studio-email-form" : "studio-rental-form";
  const changes: SettingChange[] = [];
  const beforePricing = settings.pricing ?? defaultChargePolicy();
  const afterPricing = draft.pricing ?? defaultChargePolicy();
  if (beforePricing.minimumDelivery !== afterPricing.minimumDelivery) changes.push({ label: "Delivery rental minimum", before: money(beforePricing.minimumDelivery), after: money(afterPricing.minimumDelivery) });
  if (beforePricing.minimumPickup !== afterPricing.minimumPickup) changes.push({ label: "Pickup rental minimum", before: money(beforePricing.minimumPickup), after: money(afterPricing.minimumPickup) });
  const weekendLabel = (p: typeof beforePricing) => `×${p.weekendMultiplier} · days ${p.weekendDays.map(day => ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][day]).join(", ") || "none"}`;
  if (weekendLabel(beforePricing) !== weekendLabel(afterPricing)) changes.push({ label: "Weekend pricing", before: weekendLabel(beforePricing), after: weekendLabel(afterPricing) });
  const waiverLabel = (p: typeof beforePricing) => `${p.waiverMode} · ${p.waiverType === "percent" ? `${p.waiverValue}%` : money(p.waiverValue)}`;
  if (waiverLabel(beforePricing) !== waiverLabel(afterPricing)) changes.push({ label: "Damage waiver", before: waiverLabel(beforePricing), after: waiverLabel(afterPricing) });
  if (beforePricing.waiverTerms !== afterPricing.waiverTerms) changes.push({ label: "Waiver terms", before: beforePricing.waiverTerms || "None", after: afterPricing.waiverTerms || "None" });
  if (beforePricing.laborFee !== afterPricing.laborFee || beforePricing.laborScope !== afterPricing.laborScope) changes.push({ label: "Event labor fee", before: `${money(beforePricing.laborFee)} · ${beforePricing.laborScope}`, after: `${money(afterPricing.laborFee)} · ${afterPricing.laborScope}` });
  const taxableLabel = (p: typeof beforePricing) => ["Rentals", ...(p.taxDelivery ? ["delivery"] : []), ...(p.taxLabor ? ["labor"] : []), ...(p.taxWaiver ? ["waiver"] : [])].join(" + ");
  if (taxableLabel(beforePricing) !== taxableLabel(afterPricing)) changes.push({ label: "Taxable charges", before: taxableLabel(beforePricing), after: taxableLabel(afterPricing) });
  if (draft.depositType !== settings.depositType || draft.depositValue !== settings.depositValue) changes.push({ label: "Reservation minimum", before: paymentLabel(settings.depositType, settings.depositValue), after: paymentLabel(draft.depositType, draft.depositValue) });
  if (draft.deliveryFee !== settings.deliveryFee) changes.push({ label: "Delivery estimate", before: money(settings.deliveryFee), after: money(draft.deliveryFee) });
  if (draft.taxRate !== settings.taxRate) changes.push({ label: "Estimated sales tax", before: `${settings.taxRate}%`, after: `${draft.taxRate}%` });
  if ((draft.deliveryOrigin ?? "") !== (settings.deliveryOrigin ?? "")) changes.push({ label: "Dispatch origin", before: settings.deliveryOrigin || "Not set", after: draft.deliveryOrigin || "Not set" });
  if (!!draft.originConfirmed !== !!settings.originConfirmed) changes.push({ label: "Origin confirmation", before: settings.originConfirmed ? "Confirmed by owner" : "Not confirmed", after: draft.originConfirmed ? "Confirmed by owner" : "Not confirmed" });
  if (draft.checkoutUrl !== settings.checkoutUrl) changes.push({ label: "Reference checkout link", before: settings.checkoutUrl || "No reference link", after: draft.checkoutUrl || "No reference link" });
  const categoryNames = new Set([...Object.keys(settings.categoryPayments ?? {}), ...Object.keys(draft.categoryPayments ?? {})]);
  categoryNames.forEach(name => {
    const before = settings.categoryPayments?.[name]; const after = draft.categoryPayments?.[name];
    if (JSON.stringify(before) !== JSON.stringify(after)) changes.push({ label: `${name} payment rule`, before: before ? paymentLabel(before.type, before.value) : "Use studio default", after: after ? paymentLabel(after.type, after.value) : "Use studio default" });
  });

  const navigate = (section: SettingsSection) => {
    setSearch("");
    setSearchParams(previous => { const next = new URLSearchParams(previous); next.set("section", section); return next; }, { replace: true, preventScrollReset: true });
    if (window.matchMedia("(max-width: 1279px)").matches) requestAnimationFrame(() => {
      const title = document.getElementById("active-settings-title");
      title?.scrollIntoView({ block: "start" });
      title?.focus({ preventScroll: true });
    });
  };
  const update: SettingsUpdate = (key, value) => { setDraft(previous => ({ ...previous, [key]: value })); setSaved(false); setError(""); setInvalidCategory(""); };
  useEffect(() => {
    if (!dirty && conflict) { const next = copySettings(settings); setDraft(next); setBase(next); setSaved(false); }
  }, [settings, dirty, conflict]);
  useEffect(() => {
    if (!dirty && !emailDirty && !emailBusy) return;
    let bypassed = false;
    const protectDraft = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ""; };
    const protectNavigation = (event: MouseEvent) => {
      if (bypassed || event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
      const anchor = event.target instanceof Element ? event.target.closest("a[href]") as HTMLAnchorElement | null : null;
      if (!anchor || anchor.target === "_blank" || anchor.hasAttribute("download")) return;
      const destination = new URL(anchor.href, window.location.href);
      if (destination.pathname === window.location.pathname && destination.origin === window.location.origin) return;
      event.preventDefault(); event.stopPropagation();
      const message = emailBusy ? "A connection test is still running. Leave Studio Settings?" : "You have unsaved settings. Leave this page and discard your drafts?";
      void confirmAction({ title: "Leave Studio Settings?", message, confirmLabel: "Leave page", cancelLabel: "Stay here", destructive: true }).then((ok) => {
        if (!ok) return;
        bypassed = true;
        if (destination.origin === window.location.origin) {
          window.history.pushState({}, "", `${destination.pathname}${destination.search}${destination.hash}`);
          window.dispatchEvent(new PopStateEvent("popstate"));
        } else {
          window.location.assign(destination.href);
        }
        window.setTimeout(() => { bypassed = false; }, 0);
      });
    };
    window.addEventListener("beforeunload", protectDraft);
    document.addEventListener("click", protectNavigation, true);
    return () => { window.removeEventListener("beforeunload", protectDraft); document.removeEventListener("click", protectNavigation, true); };
  }, [dirty, emailDirty, emailBusy]);
  useEffect(() => { if (error) errorRef.current?.focus(); }, [error]);
  const discard = () => {
    if (active === "email") setEmailReset(value => value + 1);
    else { const next = copySettings(settings); setDraft(next); setBase(next); setSaved(false); setError(""); setInvalidCategory(""); }
    setDialog(null);
  };
  const fail = (message: string, section: SettingsSection, field?: string) => {
    setDialog(null); setError(message); navigate(section);
    if (field) window.setTimeout(() => document.getElementById(field)?.focus(), 80);
  };
  const save = (event: FormEvent) => {
    event.preventDefault(); setError(""); setInvalidCategory("");
    if (conflict) { setDialog(null); setError("Rental preferences changed in another tab. Copy any changes you want to keep, then discard this draft to load the latest saved preferences."); return; }
    const invalid = validateRentalSettings(draft);
    if (invalid) { if (invalid.category) setInvalidCategory(invalid.category); fail(invalid.message, invalid.section, invalid.field); return; }
    const next = { ...draft, checkoutUrl: draft.checkoutUrl.trim(), deliveryOrigin: draft.deliveryOrigin?.trim() };
    try { setSettings(latest => {
      if (JSON.stringify(copySettings(latest)) !== JSON.stringify(base)) throw new Error("Rental preferences changed in another tab. Your draft is retained; copy your changes, then discard the draft to load the latest settings.");
      return next;
    }); }
    catch (failure) { setDialog(null); setError(failure instanceof Error ? failure.message : "Settings could not be saved. Enable browser storage or free some space, then try again."); return; }
    setDraft(copySettings(next)); setBase(copySettings(next)); setSaved(true); setDialog(null);
  };

  return <main className="owner-settings-page min-h-screen bg-background font-body text-foreground">
    <SettingsHeader settings={settings} emailConfigured={!!connections.formEndpoint && validFormEndpoint(connections.formEndpoint)} onSelect={navigate} />
    <div className="owner-settings-workspace bg-muted/35 px-ds-lg py-ds-xl lg:px-ds-2xl lg:py-ds-2xl">
      <div className="owner-settings-layout grid items-start gap-ds-xl xl:grid-cols-[232px_minmax(0,1fr)] 2xl:gap-ds-2xl">
        <SettingsNavigation active={active} emailDirty={emailDirty} rentalDirty={dirty} onSelect={navigate} search={search} onSearch={setSearch} />
        <div className="owner-settings-content min-w-0">
          <div className="mb-ds-lg flex flex-wrap items-start justify-between gap-ds-md">
            <div><h2 id="active-settings-title" tabIndex={-1} className="type-label text-xl text-foreground focus-visible:outline-2 focus-visible:outline-ring">{sectionDetails[active].title}</h2><p className="type-body mt-ds-xs max-w-2xl text-muted-foreground">{sectionDetails[active].description}</p></div>
            {editable && <div className="flex flex-wrap items-center gap-ds-md"><span data-dirty={activeDirty} className="type-caption inline-flex items-center gap-ds-sm border border-border bg-background px-ds-sm py-ds-xs text-muted-foreground data-[dirty=true]:bg-warning data-[dirty=true]:text-warning-foreground">{activeDirty ? <CircleAlert size={14} aria-hidden="true" /> : <CheckCircle2 size={14} aria-hidden="true" />}<span>{activeDirty ? "Unsaved draft" : "Saved preferences"}</span></span><button type="submit" form={formId} disabled={!activeDirty || emailBusy} className="ds-button ds-button-primary min-h-11 gap-ds-sm"><Save size={15} aria-hidden="true" />Save changes</button></div>}
          </div>
          {error && <p ref={errorRef} tabIndex={-1} role="alert" className="type-body mb-ds-lg flex items-start gap-ds-sm border border-destructive bg-background p-ds-lg text-destructive"><CircleAlert size={19} className="mt-ds-xs shrink-0" aria-hidden="true" /><span>{error}</span></p>}
          {conflict && dirty && <section aria-label="Settings draft conflict" className="mb-ds-lg border border-border bg-warning p-ds-lg"><p role="alert" className="type-body text-warning-foreground">Rental preferences changed in another tab. Your draft is retained. Copy any values you need, then discard this rental draft to load the latest saved settings.</p><button type="button" onClick={() => { navigate("payments"); setDialog("discard"); }} className="ds-button ds-button-secondary mt-ds-md">Review discard options</button></section>}
          <form id="studio-rental-form" noValidate onSubmit={save}>
            <section hidden={active !== "pricing"} aria-label="Rental pricing"><PricingSettings draft={draft} update={update} /></section>
            <section hidden={active !== "payments"} aria-label="Payments and deposits"><PaymentSettings draft={draft} update={update} invalidCategory={invalidCategory} /></section>
            <section hidden={active !== "delivery"} aria-label="Delivery and tax"><DeliverySettings draft={draft} update={update} /></section>
            <section hidden={active !== "checkout"} aria-label="Payment connections"><CheckoutSettings draft={draft} update={update} /></section>
          </form>
          <section hidden={active !== "email"} aria-label="Email and templates"><EmailSettings resetToken={emailReset} onDirtyChange={setEmailDirty} onBusyChange={setEmailBusy} /></section>
          <section hidden={active !== "activity"} aria-label="Submission activity"><ActivitySettings busy={emailBusy} /></section>
          <section hidden={active !== "data"} aria-label="Data and security"><DataSettings hasDrafts={dirty || emailDirty} busy={emailBusy} onRestored={next => { setDraft(copySettings(next)); setBase(copySettings(next)); setEmailReset(value => value + 1); setSaved(false); setError(""); setInvalidCategory(""); }} /></section>
          {editable && <div data-dirty={activeDirty} className="mobile-settings-save sticky bottom-0 z-20 mt-ds-lg flex flex-wrap items-center justify-between gap-ds-md border border-border bg-background p-ds-md lg:px-ds-lg">
            <div className="flex items-start gap-ds-sm">{activeDirty ? <CircleAlert size={19} className="mt-ds-xs shrink-0 text-warning-foreground" aria-hidden="true" /> : <CheckCircle2 size={19} className="mt-ds-xs shrink-0 text-success-foreground" aria-hidden="true" />}<div><p role="status" className="type-label">{emailBusy ? "Sending connection test…" : activeDirty ? activeRental ? `${changes.length} unsaved ${changes.length === 1 ? "change" : "changes"}` : "Unsaved email preferences" : saved && activeRental ? "Preferences saved on this device" : "All changes saved"}</p><p className="type-caption mt-ds-xs text-muted-foreground">{activeDirty ? "Switch sections freely. Save when you’re ready." : "These settings are not synced across devices."}</p></div></div>
            <div className="flex flex-wrap items-center gap-ds-sm">
              <button type="button" disabled={!activeDirty || emailBusy} onClick={() => setDialog("discard")} className="ds-button ds-button-secondary min-h-11 gap-ds-sm"><RotateCcw size={14} aria-hidden="true" />Discard</button>
              {activeRental && <button type="button" disabled={!dirty} onClick={() => setDialog("review")} className="ds-button ds-button-secondary min-h-11">Review changes</button>}
              <button type="submit" form={formId} disabled={!activeDirty || emailBusy} className="ds-button ds-button-primary min-h-11 gap-ds-sm">{emailBusy ? <LoaderCircle size={15} className="animate-spin motion-reduce:animate-none" aria-hidden="true" /> : <Save size={15} aria-hidden="true" />}Save changes</button>
            </div>
          </div>}
          {!activeRental && dirty && <p className="type-caption mt-ds-lg flex flex-wrap items-center gap-ds-sm border border-border bg-warning p-ds-md text-warning-foreground"><Info size={16} aria-hidden="true" /><span>Rental preferences also have unsaved changes.</span><button type="button" onClick={() => navigate("payments")} className="type-label min-h-11 underline underline-offset-4">Review rental settings</button></p>}
          {active !== "email" && emailDirty && <p className="type-caption mt-ds-lg flex flex-wrap items-center gap-ds-sm border border-border bg-warning p-ds-md text-warning-foreground"><Info size={16} aria-hidden="true" /><span>Your email preferences have unsaved changes.</span><button type="button" onClick={() => navigate("email")} className="type-label min-h-11 underline underline-offset-4">Review email settings</button></p>}
          <p className="type-caption mt-ds-lg flex items-center gap-ds-sm text-muted-foreground"><HardDrive size={14} className="shrink-0" aria-hidden="true" />Saved preferences apply to new estimates in this browser, not existing reservations.</p>
        </div>
      </div>
    </div>
    <SettingsReviewDialog mode={dialog} changes={changes} onClose={() => setDialog(null)} onDiscard={discard} formId={formId} />
  </main>;
}
