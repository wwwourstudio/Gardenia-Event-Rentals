import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowUpRight, Save } from "lucide-react";
import type { ClientRecord, StudioMessage } from "../../lib/studio-data";
import { validEmail } from "../../lib/email-settings";
import { dashboardSaveError, useDashboardForm } from "../../lib/use-dashboard-form";
import { DashboardFieldError, DashboardFormFeedback } from "./DashboardFormFeedback";
import { confirmAction } from "../ConfirmDialog";

export function EmailDraftEditor({ entry, existing, clients, onSave, onClose, onSent, onDirtyChange, onBusyChange }: {
  entry: StudioMessage; existing: boolean; clients: ClientRecord[]; onSave: (message: StudioMessage, expected: StudioMessage | null) => Promise<void>;
  onClose: () => void; onSent: () => void; onDirtyChange: (dirty: boolean) => void; onBusyChange: (busy: boolean) => void;
}) {
  const [draft, setDraft] = useState(entry);
  const [base, setBase] = useState(JSON.stringify(entry));
  const [savedOnce, setSavedOnce] = useState(false);
  const baseline = useRef<StudioMessage | null>(existing ? entry : null);
  const handoffLock = useRef(false);
  const form = useDashboardForm();
  const dirty = JSON.stringify(draft) !== base;
  const hasContent = !!(draft.email.trim() || draft.subject.trim() || draft.body.trim());
  useEffect(() => { onDirtyChange(dirty); return () => onDirtyChange(false); }, [dirty, onDirtyChange]);
  useEffect(() => { onBusyChange(form.pending); return () => onBusyChange(false); }, [form.pending, onBusyChange]);
  useEffect(() => {
    if (!dirty && !form.pending) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ""; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, form.pending]);
  const validate = (complete: boolean) => form.validate({
    "mail-to": (complete || !!draft.email.trim()) && !validEmail(draft.email.trim()) ? "Enter a valid recipient email address." : complete && /@(example\.(com|org|net)|test\.com)$/i.test(draft.email.trim()) ? "Replace the example address with the client’s real email." : "",
    "mail-subject": complete && !draft.subject.trim() ? "Add a subject before opening an email composer." : /[\r\n]/.test(draft.subject) || draft.subject.length > 200 ? "Use a single-line subject of up to 200 characters." : "",
    "mail-body": complete && !draft.body.trim() ? "Write a message before opening an email composer." : draft.body.length > 20000 ? "Keep the message within 20,000 characters." : "",
  });
  const persist = async (next: StudioMessage, message: string) => {
    const saved = await form.run(async () => { await onSave(next, baseline.current); baseline.current = next; setDraft(next); setBase(JSON.stringify(next)); setSavedOnce(true); }, message, "Saving correspondence record…");
    return saved;
  };
  const save = async (event: FormEvent) => {
    event.preventDefault(); if (form.pending || !validate(false)) return;
    if (!hasContent) { form.report("Add a recipient, subject or message before saving a draft."); return; }
    await persist({ ...draft, email: draft.email.trim(), subject: draft.subject.trim(), date: new Date().toISOString(), folder: "Drafts" }, "Draft saved to this workspace. No email has been sent.");
  };
  const handoff = async (mode: "gmail" | "email") => {
    if (form.pending || handoffLock.current || !validate(true)) return;
    handoffLock.current = true;
    try {
      const email = draft.email.trim();
      const url = mode === "gmail" ? `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(email)}&su=${encodeURIComponent(draft.subject)}&body=${encodeURIComponent(draft.body)}` : `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(draft.subject)}&body=${encodeURIComponent(draft.body)}`;
      if (mode === "gmail") {
        const popup = window.open(url, "_blank");
        if (!popup) { form.report("Your browser blocked the Gmail window. Allow popups for this site or choose Use email app. Your draft is unchanged."); return; }
        popup.opener = null;
      } else window.location.href = url;
      await persist({ ...draft, email, status: "Email app opened", folder: "Drafts", date: new Date().toISOString() }, "Email composer requested. Review and send there; this is not a delivery confirmation. A copy of this draft is saved here.");
    } catch (failure) { form.report(dashboardSaveError(failure)); }
    finally { handoffLock.current = false; }
  };
  const markSent = async () => {
    if (form.pending || !validate(true) || !(await confirmAction("Confirm you sent this message in your email app. This only updates the studio record; delivery is not verified."))) return;
    if (await persist({ ...draft, folder: "Sent", status: "Manually marked sent", date: new Date().toISOString() }, "Marked as sent by you. Delivery has not been verified.")) onSent();
  };
  return <form noValidate onSubmit={save} onChangeCapture={form.editing} aria-busy={form.pending} className="space-y-ds-lg">
    <div className="flex items-center justify-between gap-ds-md"><h2 className="type-label">A note from Gardenia</h2><button type="button" disabled={form.pending} className="ds-button ds-button-secondary min-h-11" onClick={onClose}>Close</button></div>
    <DashboardFormFeedback form={form} />
    <fieldset disabled={form.pending} className="space-y-ds-lg">
      <legend className="sr-only">Email draft details</legend>
      <div className="ds-field"><label htmlFor="mail-client" className="ds-field-label">Choose a client (optional)</label><select id="mail-client" className="ds-input min-h-12" value={draft.clientId} onChange={event => { const client = clients.find(item => item.id === event.target.value); setDraft(client ? { ...draft, clientId: client.id, email: client.email, name: client.name } : { ...draft, clientId: "" }); }}><option value="">Enter a recipient below</option>{clients.filter(item => !item.sample).map((client, index) => <option key={client.id} value={client.id}>{client.name}</option>)}</select></div>
      <div className="ds-field"><label className="ds-field-label" htmlFor="mail-to">Recipient email</label><input id="mail-to" type="email" autoComplete="email" maxLength={254} className="ds-input min-h-12" value={draft.email} onChange={event => setDraft({ ...draft, clientId: "", email: event.target.value })} {...form.field("mail-to")} /><DashboardFieldError id="mail-to" errors={form.errors} /></div>
      <div className="ds-field"><label className="ds-field-label" htmlFor="mail-subject">Subject</label><input id="mail-subject" maxLength={200} className="ds-input min-h-12" value={draft.subject} onChange={event => setDraft({ ...draft, subject: event.target.value })} {...form.field("mail-subject")} /><DashboardFieldError id="mail-subject" errors={form.errors} /></div>
      <div className="ds-field"><label className="ds-field-label" htmlFor="mail-body">Your message</label><textarea id="mail-body" rows={12} maxLength={20000} className="ds-input resize-y" value={draft.body} onChange={event => setDraft({ ...draft, body: event.target.value })} {...form.field("mail-body")} /><DashboardFieldError id="mail-body" errors={form.errors} /></div>
    </fieldset>
    <p className="type-caption text-muted-foreground">You can save an incomplete draft. Recipient, subject and message are all required to open a composer. Your email app controls the sender; this workspace never sends automatically.</p>
    <div className="flex flex-wrap gap-ds-md"><button type="button" disabled={form.pending} onClick={() => void handoff("gmail")} className="ds-button ds-button-primary min-h-12 gap-ds-sm">Open Gmail to send <ArrowUpRight size={16} aria-hidden="true" /></button><button type="button" disabled={form.pending} onClick={() => void handoff("email")} className="ds-button ds-button-secondary min-h-12">Use email app</button><button disabled={form.pending || !hasContent || savedOnce && !dirty} className="ds-button ds-button-secondary min-h-12 gap-ds-sm"><Save size={16} aria-hidden="true" /><span>{form.pending ? "Saving…" : "Save draft"}</span></button></div>
    <p className="type-caption text-muted-foreground" role="status">{form.pending ? "Please keep this draft open while saving." : dirty ? "Unsaved draft changes" : savedOnce ? "No unsaved changes" : "Draft ready to edit"}</p>
    {draft.status === "Email app opened" && <button type="button" disabled={form.pending} onClick={() => void markSent()} className="type-label min-h-11 underline">I sent this email — mark as sent</button>}
  </form>;
}
