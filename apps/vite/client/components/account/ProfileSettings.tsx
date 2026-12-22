import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { CalendarDays, Check, LoaderCircle } from "lucide-react";
import { accountError, useCustomerAuth } from "../../lib/customer-auth";
import { AccountFeedback, type AccountNotice } from "./AccountFeedback";
import { AccountSecurity } from "./AccountSecurity";
import { confirmAction } from "../ConfirmDialog";

export type ProfileSection = "details" | "preferences" | "event" | "security";
type Details = { contactEmail: string; phone: string; contactBy: string; style: string; occasion: string; eventDate: string; venue: string; guests: string };
type Draft = Details & { name: string };
const emptyDetails: Details = { contactEmail: "", phone: "", contactBy: "Email", style: "Not decided", occasion: "", eventDate: "", venue: "", guests: "" };
const storageKey = (uid: string) => `gardenia-customer-details-v1:${uid}`;
function loadDetails(uid: string): { details: Details; error: string } {
  try {
    const raw = localStorage.getItem(storageKey(uid));
    if (!raw) return { details: { ...emptyDetails }, error: "" };
    const value = JSON.parse(raw);
    if (!value || typeof value !== "object" || Array.isArray(value) || Object.keys(emptyDetails).some(key => typeof value[key] !== "string")) throw new Error("Invalid saved details");
    const details = Object.fromEntries(Object.keys(emptyDetails).map(key => [key, value[key]])) as Details;
    return { details, error: "" };
  } catch { return { details: { ...emptyDetails }, error: "Saved details couldn’t be read from this browser. Retry before saving so existing information is not replaced." }; }
}

export function ProfileSettings({ section, onSectionChange, onDirtyChange, onBusyChange, disabled }: {
  section: ProfileSection; onSectionChange: (section: ProfileSection) => void; onDirtyChange: (dirty: boolean) => void; onBusyChange: (busy: boolean) => void; disabled: boolean;
}) {
  const auth = useCustomerAuth();
  const account = auth.account!;
  const [initial] = useState(() => loadDetails(account.uid));
  const [saved, setSaved] = useState<Draft>({ ...initial.details, name: account.name });
  const [draft, setDraft] = useState<Draft>(saved);
  const [loadError, setLoadError] = useState(initial.error);
  const [errors, setErrors] = useState<Partial<Record<keyof Draft, string>>>({});
  const [notice, setNotice] = useState<AccountNotice | null>(null);
  const [saving, setSaving] = useState(false);
  const lock = useRef(false);
  const mounted = useRef(true);
  const dirty = JSON.stringify(draft) !== JSON.stringify(saved);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  useEffect(() => { onDirtyChange(dirty); }, [dirty, onDirtyChange]);
  useEffect(() => {
    setDraft(current => current.name === saved.name ? { ...current, name: account.name } : current);
    setSaved(current => ({ ...current, name: account.name }));
  }, [account.name]);
  function change(field: keyof Draft, value: string) {
    setDraft(current => ({ ...current, [field]: value }));
    setErrors(current => ({ ...current, [field]: undefined })); setNotice(null);
  }
  function reset() { setDraft(saved); setErrors({}); setNotice(null); }
  function keys(event: KeyboardEvent<HTMLDivElement>) {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key) || disabled) return;
    const tabs = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]'));
    const index = tabs.indexOf(event.target as HTMLButtonElement);
    if (index < 0) return;
    const next = event.key === "Home" ? 0 : event.key === "End" ? 3 : (index + (event.key === "ArrowRight" ? 1 : -1) + 4) % 4;
    event.preventDefault(); tabs[next]?.click(); tabs[next]?.focus();
  }
  function field(id: keyof Draft, help?: string) {
    return { "aria-invalid": !!errors[id], "aria-describedby": [help, errors[id] ? `profile-${id}-error` : ""].filter(Boolean).join(" ") || undefined };
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (lock.current || disabled || !dirty) return;
    if (loadError) { setNotice({ tone: "error", title: "Load saved details first", detail: "Use Retry reading saved details before saving. Your current edits have been kept open." }); return; }
    const next: Draft = { ...draft, name: draft.name.trim(), contactEmail: draft.contactEmail.trim(), phone: draft.phone.trim(), occasion: draft.occasion.trim(), venue: draft.venue.trim(), guests: draft.guests.trim() };
    const invalid: Partial<Record<keyof Draft, string>> = {};
    if (!next.name || next.name.length > 100) invalid.name = "Enter a name between 1 and 100 characters.";
    if (next.contactEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(next.contactEmail)) invalid.contactEmail = "Enter a valid contact email, or leave it blank to use your sign-in email.";
    if (next.phone && (!/^[+\d\s().-]+$/.test(next.phone) || next.phone.replace(/\D/g, "").length < 7 || next.phone.replace(/\D/g, "").length > 15)) invalid.phone = "Enter a phone number with 7–15 digits, including the country code if needed.";
    if (next.contactBy === "Phone" && !next.phone) invalid.phone = "Add a phone number for your phone preference, or choose Email.";
    if (next.guests && (!/^\d+$/.test(next.guests) || +next.guests < 1 || +next.guests > 100000)) invalid.guests = "Enter a whole-number guest estimate from 1 to 100,000, or leave it blank.";
    if (next.eventDate && (!/^\d{4}-\d{2}-\d{2}$/.test(next.eventDate) || !Number.isFinite(Date.parse(`${next.eventDate}T12:00:00Z`)) || new Date(`${next.eventDate}T12:00:00Z`).toISOString().slice(0, 10) !== next.eventDate)) invalid.eventDate = "Choose a valid date, or leave it undecided.";
    if (Object.keys(invalid).length) {
      setErrors(invalid);
      const first = Object.keys(invalid)[0] as keyof Draft;
      onSectionChange(["guests", "eventDate"].includes(first) ? "event" : "details");
      setNotice({ tone: "error", title: "Check your details", detail: "Your changes have not been saved. Review the highlighted fields, then save again." });
      requestAnimationFrame(() => document.getElementById(`profile-${first}`)?.focus());
      return;
    }
    lock.current = true; setSaving(true); onBusyChange(true); setNotice(null);
    let nameUpdated = false;
    try {
      if (next.name !== account.name) { await auth.saveName(next.name); nameUpdated = true; }
      const { name: _name, ...details } = next;
      if (JSON.stringify(details) !== JSON.stringify(Object.fromEntries(Object.entries(saved).filter(([key]) => key !== "name")))) {
        try { localStorage.setItem(storageKey(account.uid), JSON.stringify(details)); }
        catch { throw new Error(nameUpdated ? "Your account name was updated, but the other details weren’t saved. Browser storage is unavailable or full. Keep this form open, enable storage or free space, then save again." : "Your details weren’t saved. Browser storage is unavailable or full. Keep this form open, enable storage or free space, then save again."); }
      }
      if (mounted.current) {
        setSaved(next); setDraft(next); onDirtyChange(false);
        setNotice({ tone: "success", title: "Profile changes saved", detail: "Your name is saved to your account. Contact details, preferences and event information are saved only in this browser. No quote was changed or event booked." });
      }
    } catch (failure) {
      const code = typeof failure === "object" && failure !== null && "code" in failure;
      if (mounted.current) setNotice({ tone: "error", title: "Some changes still need saving", detail: code ? accountError(failure) : failure instanceof Error ? failure.message : "Your details couldn’t be saved. Keep this form open and try again." });
    } finally { lock.current = false; if (mounted.current) { setSaving(false); onBusyChange(false); } }
  }
  return <div>
    <div role="tablist" aria-label="Profile settings" onKeyDown={keys} className="ds-tab-list mb-ds-md flex overflow-x-auto">
      <button type="button" role="tab" id="profile-details-tab" aria-selected={section === "details"} aria-controls="profile-settings-panel" tabIndex={section === "details" ? 0 : -1} disabled={disabled} onClick={() => onSectionChange("details")} className="ds-tab min-h-11 shrink-0">Profile</button>
      <button type="button" role="tab" id="profile-preferences-tab" aria-selected={section === "preferences"} aria-controls="profile-settings-panel" tabIndex={section === "preferences" ? 0 : -1} disabled={disabled} onClick={() => onSectionChange("preferences")} className="ds-tab min-h-11 shrink-0">Preferences</button>
      <button type="button" role="tab" id="profile-event-tab" aria-selected={section === "event"} aria-controls="profile-settings-panel" tabIndex={section === "event" ? 0 : -1} disabled={disabled} onClick={() => onSectionChange("event")} className="ds-tab min-h-11 shrink-0">Saved event</button>
      <button type="button" role="tab" id="profile-security-tab" aria-selected={section === "security"} aria-controls="profile-settings-panel" tabIndex={section === "security" ? 0 : -1} disabled={disabled} onClick={() => onSectionChange("security")} className="ds-tab min-h-11 shrink-0">Security</button>
    </div>
    <div className="mb-ds-md flex flex-wrap items-center justify-between gap-ds-sm border-b border-border pb-ds-sm">
      <p role="status" className="type-caption flex items-center gap-ds-sm text-muted-foreground">{saving ? <LoaderCircle size={15} className="animate-spin motion-reduce:animate-none" aria-hidden="true" /> : !dirty ? <Check size={15} aria-hidden="true" /> : null}<span>{saving ? "Saving your changes…" : dirty ? "Unsaved changes · Save applies to all three profile sections" : "No unsaved changes"}</span></p>
      {dirty && <button type="button" disabled={disabled} onClick={() => { void confirmAction({ title: "Discard profile changes?", message: "Discard your unsaved profile changes?", confirmLabel: "Discard changes", cancelLabel: "Keep editing", destructive: true }).then((ok) => { if (ok) reset(); }); }} className="type-label min-h-11 underline underline-offset-4 disabled:opacity-50">Discard changes</button>}
    </div>
    {loadError && <AccountFeedback notice={{ tone: "error", title: "Saved details are unavailable", detail: loadError }} focus={false}><button type="button" disabled={disabled} onClick={() => {
      const reload = () => {
        const result = loadDetails(account.uid); setLoadError(result.error);
        if (!result.error) { const value = { ...result.details, name: account.name }; setSaved(value); setDraft(value); }
      };
      if (!dirty) { reload(); return; }
      void confirmAction({ title: "Discard unsaved changes?", message: "Retry loading saved details and discard your unsaved changes?", confirmLabel: "Retry & discard", cancelLabel: "Keep editing", destructive: true }).then((ok) => { if (ok) reload(); });
    }} className="type-label mt-ds-sm min-h-11 underline underline-offset-4">Retry reading saved details</button></AccountFeedback>}
    {notice && <AccountFeedback notice={notice} focus={notice.tone !== "error" || !Object.keys(errors).length} />}
    <div role="tabpanel" id="profile-settings-panel" aria-labelledby={`profile-${section}-tab`} className="ds-tab-panel" aria-busy={saving}>
      <form id="gardenia-profile-form" onSubmit={event => void submit(event)} noValidate>
        <fieldset disabled={disabled} hidden={section !== "details"} className="min-w-0 space-y-ds-md">
          <legend className="type-label mb-ds-sm">Name & contact details</legend>
          <div className="ds-field"><label htmlFor="profile-name" className="ds-field-label">Your name (required)</label><input id="profile-name" autoComplete="name" value={draft.name} maxLength={100} onChange={e => change("name", e.target.value)} {...field("name")} className="ds-input min-h-12 w-full" />{errors.name && <p id="profile-name-error" className="type-caption text-destructive">{errors.name}</p>}</div>
          <div className="grid gap-ds-md sm:grid-cols-2">
            <div className="ds-field"><label htmlFor="profile-contactEmail" className="ds-field-label">Contact email (optional)</label><input id="profile-contactEmail" type="email" autoComplete="email" autoCapitalize="none" maxLength={254} value={draft.contactEmail} placeholder={account.email || "you@example.com"} onChange={e => change("contactEmail", e.target.value)} {...field("contactEmail", "profile-contact-help")} className="ds-input min-h-12 w-full" />{errors.contactEmail && <p id="profile-contactEmail-error" className="type-caption text-destructive">{errors.contactEmail}</p>}</div>
            <div className="ds-field"><label htmlFor="profile-phone" className="ds-field-label">Phone (optional)</label><input id="profile-phone" type="tel" autoComplete="tel" maxLength={40} value={draft.phone} onChange={e => change("phone", e.target.value)} {...field("phone")} className="ds-input min-h-12 w-full" />{errors.phone && <p id="profile-phone-error" className="type-caption text-destructive">{errors.phone}</p>}</div>
          </div>
          <p id="profile-contact-help" className="type-caption text-muted-foreground">Leave contact email blank to use your sign-in email. These contact details do not change how you log in or automatically update a submitted inquiry.</p>
        </fieldset>
        <fieldset disabled={disabled} hidden={section !== "preferences"} className="min-w-0 space-y-ds-md">
          <legend className="type-label mb-ds-sm">Planning preferences</legend>
          <p className="type-body text-muted-foreground">Keep a reference for your planning. These choices are not sent to Gardenia or used to subscribe you to messages.</p>
          <div className="ds-field"><label htmlFor="profile-contactBy" className="ds-field-label">Preferred way to be contacted</label><select id="profile-contactBy" value={draft.contactBy} onChange={e => change("contactBy", e.target.value)} className="ds-input min-h-12 w-full"><option>Email</option><option>Phone</option></select><p className="type-caption text-muted-foreground">Choose Phone only after adding your number in Profile.</p></div>
          <div className="ds-field"><label htmlFor="profile-style" className="ds-field-label">Style direction</label><select id="profile-style" value={draft.style} onChange={e => change("style", e.target.value)} className="ds-input min-h-12 w-full"><option>Not decided</option><option>Garden & botanical</option><option>Classic & romantic</option><option>Modern & minimal</option><option>Warm & candlelit</option></select></div>
        </fieldset>
        <fieldset disabled={disabled} hidden={section !== "event"} className="min-w-0 space-y-ds-md">
          <legend className="type-label mb-ds-sm flex items-center gap-ds-sm"><CalendarDays size={17} aria-hidden="true" />Your saved event</legend>
          <p className="type-body text-muted-foreground">{saved.eventDate || saved.occasion || saved.venue || saved.guests ? "Update your event reference as plans develop. Every field is optional." : "No event saved yet. Add what you know now; you can leave undecided details blank."}</p>
          <div className="grid gap-ds-md sm:grid-cols-2">
            <div className="ds-field"><label htmlFor="profile-occasion" className="ds-field-label">Occasion</label><input id="profile-occasion" maxLength={100} value={draft.occasion} placeholder="e.g. Wedding reception" onChange={e => change("occasion", e.target.value)} className="ds-input min-h-12 w-full" /></div>
            <div className="ds-field"><label htmlFor="profile-eventDate" className="ds-field-label">Event date</label><input id="profile-eventDate" type="date" value={draft.eventDate} onChange={e => change("eventDate", e.target.value)} {...field("eventDate")} className="ds-input min-h-12 w-full" />{errors.eventDate && <p id="profile-eventDate-error" className="type-caption text-destructive">{errors.eventDate}</p>}</div>
            <div className="ds-field"><label htmlFor="profile-venue" className="ds-field-label">Venue or city</label><input id="profile-venue" maxLength={200} value={draft.venue} onChange={e => change("venue", e.target.value)} className="ds-input min-h-12 w-full" /></div>
            <div className="ds-field"><label htmlFor="profile-guests" className="ds-field-label">Estimated guests</label><input id="profile-guests" type="number" inputMode="numeric" min={1} max={100000} step={1} value={draft.guests} onChange={e => change("guests", e.target.value)} {...field("guests")} className="ds-input min-h-12 w-full" />{errors.guests && <p id="profile-guests-error" className="type-caption text-destructive">{errors.guests}</p>}</div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-ds-sm"><p className="type-caption max-w-md text-muted-foreground">Saving an event does not reserve inventory, check availability, or change your rental quote.</p><button type="button" disabled={disabled || ![draft.eventDate, draft.occasion, draft.venue, draft.guests].some(Boolean)} onClick={() => { setDraft(current => ({ ...current, occasion: "", eventDate: "", venue: "", guests: "" })); setErrors({}); setNotice(null); }} className="type-label min-h-11 underline underline-offset-4 disabled:opacity-50">Clear event fields</button></div>
        </fieldset>
      </form>
      <div hidden={section !== "security"}><AccountSecurity onBusyChange={onBusyChange} /></div>
    </div>
    {section !== "security" && <p className="type-caption mt-ds-md border-t border-border pt-ds-md text-muted-foreground">Only your name syncs to your account. Other details stay in this browser, may be visible to other people using this device, and are removed if browser data is cleared. Avoid using a shared device.</p>}
  </div>;
}
