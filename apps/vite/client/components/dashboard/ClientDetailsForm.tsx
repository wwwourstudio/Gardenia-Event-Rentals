import { useEffect, useRef, useState, type FormEvent } from "react";
import { Save, X } from "lucide-react";
import type { ClientRecord } from "../../lib/studio-data";
import { validEmail } from "../../lib/email-settings";
import { useDashboardForm, validDashboardDate } from "../../lib/use-dashboard-form";
import { DashboardFieldError, DashboardFormFeedback } from "./DashboardFormFeedback";
import { confirmAction } from "../ConfirmDialog";

export function ClientDetailsForm({ client, clients, onSave, onClose }: { client: ClientRecord; clients: ClientRecord[]; onSave: (value: ClientRecord, expected: ClientRecord | null) => Promise<void>; onClose: () => void }) {
  const [draft, setDraft] = useState(client);
  const feedback = useDashboardForm();
  const dialog = useRef<HTMLDialogElement>(null);
  const dirty = JSON.stringify(draft) !== JSON.stringify(client);
  const existing = clients.some(item => item.id === client.id);
  const baseline = useRef<ClientRecord | null>(existing ? client : null);
  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (!element.open) element.showModal();
    return () => {
      if (element.open) element.close();
      if (previous?.isConnected) previous.focus({ preventScroll: true });
    };
  }, []);
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ""; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  const close = () => {
    if (feedback.pending) return;
    if (!dirty) { onClose(); return; }
    void confirmAction("Discard the unsaved changes to this client?").then(confirmed => { if (confirmed) onClose(); });
  };
  const save = async (event: FormEvent) => {
    event.preventDefault(); if (feedback.pending) return;
    const email = draft.email.trim().toLowerCase();
    if (!feedback.validate({
      "client-name": !draft.name.trim() ? "Enter the client’s full name." : draft.name.trim().length > 120 ? "Keep the name within 120 characters." : "",
      "client-email": !validEmail(email) ? "Enter a valid client email address." : clients.some(item => item.id !== draft.id && item.email.trim().toLowerCase() === email) ? "This email belongs to another client. Edit that client instead." : "",
      "client-phone": draft.phone.trim() && !/^[+\d\s().x#-]{7,40}$/i.test(draft.phone.trim()) ? "Enter a valid phone number, or leave it blank." : "",
      "client-date": draft.eventDate && !validDashboardDate(draft.eventDate) ? "Choose a valid event date, or leave it blank." : "",
    })) return;
    await feedback.run(() => onSave({ ...draft, name: draft.name.trim(), username: draft.username.trim(), email, phone: draft.phone.trim(), venue: draft.venue.trim(), notes: draft.notes.trim() }, baseline.current), "Client saved.", "Saving client details…");
  };
  return <dialog ref={dialog} aria-labelledby="client-editor-title" aria-describedby="client-editor-help" onCancel={event => { event.preventDefault(); close(); }} className="owner-client-dialog fixed inset-0 m-auto w-full max-w-3xl overflow-y-auto border border-border bg-card p-ds-lg font-body text-foreground backdrop:bg-primary/50 sm:p-ds-xl">
    <header className="mb-ds-lg flex items-center justify-between gap-ds-md"><h2 id="client-editor-title" className="type-label text-xl">{existing ? "Edit client details" : "Add a client"}</h2><button type="button" disabled={feedback.pending} aria-label="Close client editor" onClick={close} className="ds-button ds-button-secondary size-11 p-0"><X size={18} aria-hidden="true" /></button></header>
    <p id="client-editor-help" className="type-caption mb-ds-lg text-muted-foreground">Name and email are required. Past event dates are allowed for historical records.</p>
    <form noValidate onSubmit={save} onChangeCapture={feedback.editing} aria-busy={feedback.pending} className="space-y-ds-lg">
      <DashboardFormFeedback form={feedback} />
      <fieldset disabled={feedback.pending} className="grid gap-ds-lg md:grid-cols-2 xl:grid-cols-3">
        <legend className="sr-only">Client contact and planning details</legend>
        <div className="ds-field"><label className="ds-field-label" htmlFor="client-name">Full name *</label><input id="client-name" autoFocus required maxLength={120} autoComplete="name" className="ds-input min-h-12" value={draft.name} onChange={event => setDraft({ ...draft, name: event.target.value })} {...feedback.field("client-name")} /><DashboardFieldError id="client-name" errors={feedback.errors} /></div>
        <div className="ds-field"><label className="ds-field-label" htmlFor="client-user">Username / social handle</label><input id="client-user" maxLength={100} className="ds-input min-h-12" value={draft.username} onChange={event => setDraft({ ...draft, username: event.target.value })} /></div>
        <div className="ds-field"><label className="ds-field-label" htmlFor="client-email">Email *</label><input id="client-email" type="email" required maxLength={254} autoComplete="email" className="ds-input min-h-12" value={draft.email} onChange={event => setDraft({ ...draft, email: event.target.value })} {...feedback.field("client-email")} /><DashboardFieldError id="client-email" errors={feedback.errors} /></div>
        <div className="ds-field"><label className="ds-field-label" htmlFor="client-phone">Phone (optional)</label><input id="client-phone" type="tel" maxLength={40} autoComplete="tel" className="ds-input min-h-12" value={draft.phone} onChange={event => setDraft({ ...draft, phone: event.target.value })} {...feedback.field("client-phone")} /><DashboardFieldError id="client-phone" errors={feedback.errors} /></div>
        <div className="ds-field"><label className="ds-field-label" htmlFor="client-date">Event date (optional)</label><input id="client-date" type="date" className="ds-input min-h-12" value={draft.eventDate} onChange={event => setDraft({ ...draft, eventDate: event.target.value })} {...feedback.field("client-date")} /><DashboardFieldError id="client-date" errors={feedback.errors} /></div>
        <div className="ds-field"><label className="ds-field-label" htmlFor="client-edit-stage">Relationship stage</label><select id="client-edit-stage" className="ds-input min-h-12" value={draft.stage} onChange={event => setDraft({ ...draft, stage: event.target.value as ClientRecord["stage"] })}><option>Inquiry</option><option>Planning</option><option>Booked</option><option>Past event</option></select></div>
        <div className="ds-field md:col-span-2 xl:col-span-3"><label className="ds-field-label" htmlFor="client-venue">Venue / address (optional)</label><input id="client-venue" maxLength={500} className="ds-input min-h-12" value={draft.venue} onChange={event => setDraft({ ...draft, venue: event.target.value })} /></div>
        <div className="ds-field md:col-span-2 xl:col-span-3"><label className="ds-field-label" htmlFor="client-notes">Private planning notes (optional)</label><textarea id="client-notes" rows={3} maxLength={10000} className="ds-input resize-y" value={draft.notes} onChange={event => setDraft({ ...draft, notes: event.target.value })} /></div>
      </fieldset>
      <div className="flex flex-wrap items-center gap-ds-md border-t border-border pt-ds-lg"><button disabled={feedback.pending || existing && !dirty} className="ds-button ds-button-primary min-h-12 gap-ds-sm"><Save size={16} aria-hidden="true" /><span>{feedback.pending ? "Saving client…" : "Save client"}</span></button><button type="button" disabled={feedback.pending} onClick={close} className="ds-button ds-button-secondary min-h-12">Cancel</button><p className="type-caption text-muted-foreground">{feedback.pending ? "Please keep this form open." : dirty ? "Unsaved changes" : existing ? "No unsaved changes" : "New client · not saved yet"}</p></div>
    </form>
  </dialog>;
}
