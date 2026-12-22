import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { Check, Eye, Info, LoaderCircle, Mail, RotateCcw, Send } from "lucide-react";
import { useRentals } from "../../lib/rental-store";
import type { Connections } from "../../lib/notifications";
import { defaultEmailPreferences, emailPreferences, emailTokens, renderEmail, templateNames, validEmail, type EmailPreferences, type EmailTemplateId } from "../../lib/email-settings";
import { validateEmailConnection } from "../../lib/studio-preferences";
import { confirmAction } from "../ConfirmDialog";

type ActiveTemplate = Extract<EmailTemplateId, "custom" | "rental" | "quote">;
const normalized = (value: Connections): Connections => ({ ...value, email: emailPreferences(value.email) });

export function EmailSettings({ resetToken, onDirtyChange, onBusyChange }: { resetToken: number; onDirtyChange: (dirty: boolean) => void; onBusyChange: (busy: boolean) => void }) {
  const { connections, setConnections, notifyStudio } = useRentals();
  const [draft, setDraft] = useState(() => normalized(connections));
  const [base, setBase] = useState(() => normalized(connections));
  const [templateId, setTemplateId] = useState<ActiveTemplate>("custom");
  const [testContact, setTestContact] = useState("");
  const [testName, setTestName] = useState("");
  const [testMessage, setTestMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [lastField, setLastField] = useState<"subject" | "body">("body");
  const lock = useRef(false);
  const subjectRef = useRef<HTMLInputElement>(null);
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const errorRef = useRef<HTMLParagraphElement>(null);
  const dirty = JSON.stringify(draft) !== JSON.stringify(base);
  const conflict = JSON.stringify(normalized(connections)) !== JSON.stringify(base);
  const preferences = emailPreferences(draft.email);
  const template = preferences.templates[templateId];
  const values: Record<string, string> = { studio_name: preferences.senderName, reply_to: preferences.replyTo };
  if (testName.trim()) values.name = testName.trim();
  if (testContact.trim()) values.email = testContact.trim();
  if (testMessage.trim()) values.message = testMessage.trim();
  const patch = (value: Partial<Connections>) => { setDraft(previous => ({ ...previous, ...value })); setError(""); setFeedback(""); };
  const patchEmail = (value: Partial<EmailPreferences>) => patch({ email: { ...preferences, ...value } });
  const updateTemplate = (value: Partial<typeof template>) => patchEmail({ templates: { ...preferences.templates, [templateId]: { ...template, ...value } } });
  useEffect(() => { onDirtyChange(dirty); }, [dirty, onDirtyChange]);
  useEffect(() => { onBusyChange(busy); }, [busy, onBusyChange]);
  useEffect(() => { if (error) errorRef.current?.focus(); }, [error]);
  useEffect(() => {
    const next = normalized(connections);
    setDraft(next); setBase(next); setError(""); setFeedback("");
  }, [resetToken]);
  useEffect(() => {
    if (!dirty && conflict) { const next = normalized(connections); setDraft(next); setBase(next); setFeedback("Saved email preferences updated from another tab."); }
  }, [connections, dirty, conflict]);

  const save = (event: FormEvent) => {
    event.preventDefault(); setError(""); setFeedback("");
    if (lock.current) return;
    if (conflict) { setError("Email preferences changed in another tab. Discard this draft to load the latest saved values before editing again."); return; }
    const next: Connections = { ...draft, formEndpoint: draft.formEndpoint.trim(), email: { ...preferences, senderName: preferences.senderName.trim(), replyTo: preferences.replyTo.trim() } };
    const invalid = validateEmailConnection(next);
    if (invalid) { const invalidId = (["custom", "rental", "quote"] as ActiveTemplate[]).find(id => invalid.includes(templateNames[id])); if (invalidId) setTemplateId(invalidId); setError(invalid); return; }
    try {
      setConnections(latest => {
        if (JSON.stringify(normalized(latest)) !== JSON.stringify(base)) throw new Error("Email preferences changed in another tab. Your draft is retained. Discard it to load the latest values before saving again.");
        return next;
      });
      setDraft(next); setBase(next); setFeedback(next.formEndpoint ? "Email preferences saved on this device. Send a real connection test to check service acceptance." : "Email preferences saved. Direct submissions are disconnected; email-app options remain available.");
    }
    catch (failure) { setError(failure instanceof Error ? failure.message : "Could not save email preferences. Check browser storage permissions or available space, then retry. Your draft is retained."); }
  };
  const test = async () => {
    if (lock.current) return;
    setError(""); setFeedback("");
    if (dirty || conflict || !connections.formEndpoint || !validEmail(testContact.trim()) || !testName.trim() || !testMessage.trim()) { setError("Save your preferences, then enter your name, email and test message below. No example client details are supplied."); return; }
    lock.current = true; setBusy(true);
    const reference = `TEST-${Date.now()}`;
    try {
      await notifyStudio({ kind: "Connection test", reference, name: testName.trim(), email: testContact.trim(), message: testMessage.trim(), testTemplate: templateId });
      setFeedback("Test accepted by Formspree. Check your provider’s verified form inbox and spam folder; acceptance does not confirm inbox delivery. The contact email is reply-to metadata, not the destination.");
    } catch (failure) {
      const message = failure instanceof Error ? failure.message : "The connection test failed. Check your provider settings.";
      setError(message);
    } finally { lock.current = false; setBusy(false); }
  };
  const templateKeys = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const tabs = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]'));
    const current = tabs.indexOf(document.activeElement as HTMLButtonElement);
    const next = event.key === "Home" ? 0 : event.key === "End" ? tabs.length - 1 : (current + (event.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length;
    tabs[next]?.focus(); tabs[next]?.click();
  };
  const insertToken = (token: string) => {
    const field = lastField === "subject" ? subjectRef.current : bodyRef.current;
    const text = template[lastField]; const start = field?.selectionStart ?? text.length; const end = field?.selectionEnd ?? start;
    const insertion = `{{${token}}}`;
    updateTemplate({ [lastField]: text.slice(0, start) + insertion + text.slice(end) });
    requestAnimationFrame(() => { field?.focus(); field?.setSelectionRange(start + insertion.length, start + insertion.length); });
  };

  return <form id="studio-email-form" noValidate onSubmit={save}>
    {error && <p ref={errorRef} tabIndex={-1} role="alert" className="type-body mb-ds-lg border border-destructive bg-background p-ds-lg text-destructive">{error}</p>}
    {feedback && <p role="status" className="type-body mb-ds-lg flex items-start gap-ds-sm border border-border bg-success p-ds-lg text-success-foreground"><Check size={18} className="shrink-0" aria-hidden="true" /><span>{feedback}</span></p>}
    {conflict && dirty && <p role="alert" className="type-body mb-ds-lg border border-border bg-warning p-ds-lg text-warning-foreground">Saved preferences changed in another tab. Copy any wording you want to keep, then use Discard to load the latest version.</p>}
    <fieldset disabled={busy} className="grid min-w-0 items-start gap-ds-lg 2xl:grid-cols-[minmax(0,1fr)_320px]">
      <legend className="sr-only">Email delivery and inquiry templates</legend>
      <div className="min-w-0 space-y-ds-lg">
        <section className="border border-border bg-card p-ds-lg lg:p-ds-xl" aria-labelledby="email-provider-title">
          <div className="flex flex-wrap items-start justify-between gap-ds-md"><div><h3 id="email-provider-title" className="type-body font-bold">Studio inbox connection</h3><p className="type-caption mt-ds-xs text-muted-foreground">Public Formspree endpoint for inquiries, rental requests and quote notifications.</p></div><span className="type-caption border border-border bg-secondary px-ds-sm py-ds-xs text-muted-foreground">{connections.formEndpoint ? "Configured · test delivery" : "Not connected"}</span></div>
          <div className="ds-field mt-ds-lg"><label htmlFor="email-form-url" className="ds-field-label">Public Formspree URL</label><input id="email-form-url" type="url" value={draft.formEndpoint} onChange={event => patch({ formEndpoint: event.target.value })} placeholder="Paste your public form endpoint" className="ds-input min-h-12 w-full" aria-describedby="email-form-hint" /><p id="email-form-hint" className="type-caption mt-ds-xs text-muted-foreground">Leave blank and save to disconnect. Never enter SMTP credentials or secret keys.</p></div>
          <label className="type-body mt-ds-lg flex min-h-11 cursor-pointer items-start gap-ds-md"><input type="checkbox" checked={draft.attachments} onChange={event => patch({ attachments: event.target.checked })} className="mt-ds-xs size-4 shrink-0 accent-primary" /><span>Include inspiration images with custom requests</span></label><p className="type-caption mt-ds-sm text-muted-foreground">Requires attachment support in your Formspree plan. Connection tests do not upload images.</p>
          <a href="https://formspree.io/forms" target="_blank" rel="noopener noreferrer" className="ds-button ds-button-secondary mt-ds-lg min-h-11">Open Formspree settings</a>
          <p className="type-caption mt-ds-md border-t border-border pt-ds-md text-muted-foreground">Verify actual recipients and sender identity in Formspree. Keep spam protection and allowed-origin checks enabled. Browser fields cannot authorize email routing.</p>
        </section>
        <section className="border border-border bg-card p-ds-lg lg:p-ds-xl" aria-labelledby="sender-title">
          <h3 id="sender-title" className="type-body font-bold">Studio message identity</h3><p className="type-caption mt-ds-xs text-muted-foreground">Used by the studio_name and reply_to variables in your templates; these do not change provider delivery headers.</p>
          <div className="mt-ds-lg grid gap-ds-lg sm:grid-cols-2"><div className="ds-field"><label htmlFor="email-sender-name" className="ds-field-label">Studio display name</label><input id="email-sender-name" maxLength={120} value={preferences.senderName} onChange={event => patchEmail({ senderName: event.target.value })} className="ds-input min-h-12 w-full" autoComplete="organization" /></div><div className="ds-field"><label htmlFor="email-reply" className="ds-field-label">Studio contact email in message</label><input id="email-reply" type="email" maxLength={254} value={preferences.replyTo} onChange={event => patchEmail({ replyTo: event.target.value })} placeholder="Enter your studio email" className="ds-input min-h-12 w-full" /></div></div>
        </section>
        <section className="min-w-0 border border-border bg-card p-ds-lg lg:p-ds-xl" aria-labelledby="template-editor-title">
          <h3 id="template-editor-title" className="type-body font-bold">Inquiry templates</h3><p className="type-caption mt-ds-xs text-muted-foreground">These templates are used by the site’s actual submission flows. Automated booking confirmations and receipts are not connected.</p>
          <div className="ds-tabs mt-ds-lg min-w-0"><div role="tablist" aria-label="Inquiry templates" className="ds-tab-list max-w-full overflow-x-auto" onKeyDown={templateKeys}>
            <button type="button" role="tab" id="template-tab-custom" aria-controls="email-template-content" aria-selected={templateId === "custom"} tabIndex={templateId === "custom" ? 0 : -1} onClick={() => setTemplateId("custom")} className="ds-tab min-h-12 shrink-0 px-ds-sm">Custom requests</button>
            <button type="button" role="tab" id="template-tab-rental" aria-controls="email-template-content" aria-selected={templateId === "rental"} tabIndex={templateId === "rental" ? 0 : -1} onClick={() => setTemplateId("rental")} className="ds-tab min-h-12 shrink-0 px-ds-sm">Rental requests</button>
            <button type="button" role="tab" id="template-tab-quote" aria-controls="email-template-content" aria-selected={templateId === "quote"} tabIndex={templateId === "quote" ? 0 : -1} onClick={() => setTemplateId("quote")} className="ds-tab min-h-12 shrink-0 px-ds-sm">Quote downloads</button>
          </div><div role="tabpanel" id="email-template-content" aria-labelledby={`template-tab-${templateId}`} className="ds-tab-panel space-y-ds-lg pt-ds-lg">
            <div className="flex flex-wrap items-center justify-between gap-ds-sm"><label className="type-label flex min-h-11 cursor-pointer items-center gap-ds-sm"><input type="checkbox" checked={template.enabled} onChange={event => updateTemplate({ enabled: event.target.checked })} className="size-4 accent-primary" /><span>Enable this notification</span></label><button type="button" className="type-caption flex min-h-11 items-center gap-ds-xs text-muted-foreground underline underline-offset-4" onClick={() => { void confirmAction({ title: "Reset template wording?", message: "Restore the original wording and enabled state for this template? Save to apply the reset.", confirmLabel: "Reset wording", destructive: true }).then((ok) => { if (ok) updateTemplate({ ...defaultEmailPreferences.templates[templateId] }); }); }}><RotateCcw size={14} aria-hidden="true" />Reset wording</button></div>
            {!template.enabled && <p className="type-caption border border-border bg-warning p-ds-md text-warning-foreground">Direct sending is disabled for this request type. Clients will be directed to the email-app alternative.</p>}
            <div className="ds-field"><label htmlFor="template-subject" className="ds-field-label">Subject line</label><input ref={subjectRef} id="template-subject" maxLength={300} value={template.subject} onFocus={() => setLastField("subject")} onChange={event => updateTemplate({ subject: event.target.value })} className="ds-input min-h-12 w-full" /></div>
            <div className="ds-field"><label htmlFor="template-body" className="ds-field-label">Message</label><textarea ref={bodyRef} id="template-body" rows={10} maxLength={20000} value={template.body} onFocus={() => setLastField("body")} onChange={event => updateTemplate({ body: event.target.value })} className="ds-input w-full resize-y" aria-describedby="template-message-hint" /><p id="template-message-hint" className="type-caption mt-ds-xs text-muted-foreground">Keep the message variable to include the client’s event details.</p></div>
            <div><p className="type-caption mb-ds-sm text-muted-foreground">Insert a variable at your cursor</p><ul className="flex flex-wrap gap-ds-sm">{emailTokens.map((token, index) => <li key={token} data-token={token} className="email-variable"><button type="button" onMouseDown={event => event.preventDefault()} onClick={() => insertToken(token)} aria-label={`Insert ${token} variable`} className="type-caption min-h-11 border border-border bg-muted/40 px-ds-sm text-foreground hover:bg-accent"><code>{`{{${token}}}`}</code></button></li>)}</ul></div>
          </div></div>
        </section>
      </div>
      <aside className="min-w-0 space-y-ds-lg 2xl:sticky 2xl:top-ds-xl">
        <section className="overflow-hidden border border-border bg-card" aria-labelledby="email-preview-title"><div className="bg-primary p-ds-lg text-primary-foreground"><p className="type-caption flex items-center justify-between text-primary-foreground/70"><span>MESSAGE PREVIEW</span><Eye size={17} aria-hidden="true" /></p><h3 id="email-preview-title" className="type-body mt-ds-lg font-bold text-primary-foreground">{templateNames[templateId]}</h3><p className="type-caption mt-ds-xs text-primary-foreground/70">Your wording · not sent</p></div><div className="p-ds-lg"><p className="type-label flex items-center gap-ds-sm border-b border-border pb-ds-md"><Mail size={17} className="shrink-0" aria-hidden="true" /><span className="break-words">{preferences.senderName || "Studio display name needed"}</span></p><p className="type-label mt-ds-lg break-words">{renderEmail(template.subject, values)}</p><p className="type-caption mt-ds-lg whitespace-pre-wrap break-words text-muted-foreground">{renderEmail(template.body, values)}</p></div><p className="type-caption border-t border-border bg-muted/30 p-ds-md text-muted-foreground">No client examples are inserted. Use the test fields below to preview your own content; a reference is generated only when you send.</p></section>
        <section className="border border-border bg-card p-ds-lg" aria-labelledby="email-test-title"><Send size={21} className="text-muted-foreground" aria-hidden="true" /><h3 id="email-test-title" className="type-label mt-ds-md">Send a real connection test</h3><p className="type-caption mt-ds-sm text-muted-foreground">Delivered to the verified inbox configured at Formspree, never to a client.</p>
          <div className="ds-field mt-ds-lg"><label htmlFor="email-test-name" className="ds-field-label">Your name</label><input id="email-test-name" maxLength={120} value={testName} onChange={event => setTestName(event.target.value)} className="ds-input min-h-12 w-full" autoComplete="name" /></div>
          <div className="ds-field mt-ds-md"><label htmlFor="email-test-contact" className="ds-field-label">Your contact email</label><input id="email-test-contact" type="email" maxLength={254} value={testContact} onChange={event => setTestContact(event.target.value)} className="ds-input min-h-12 w-full" autoComplete="email" aria-describedby="test-contact-hint" /><p id="test-contact-hint" className="type-caption mt-ds-xs text-muted-foreground">Reply-to metadata, not the destination.</p></div>
          <div className="ds-field mt-ds-md"><label htmlFor="email-test-message" className="ds-field-label">Your test message</label><textarea id="email-test-message" rows={4} maxLength={2000} value={testMessage} onChange={event => setTestMessage(event.target.value)} className="ds-input w-full resize-y" /></div>
          <button type="button" disabled={busy || dirty || conflict || !connections.formEndpoint || !validEmail(testContact.trim()) || !testName.trim() || !testMessage.trim()} onClick={test} className="ds-button ds-button-secondary mt-ds-lg min-h-12 w-full gap-ds-sm">{busy ? <LoaderCircle size={16} className="animate-spin motion-reduce:animate-none" aria-hidden="true" /> : <Send size={16} aria-hidden="true" />}<span>{busy ? "Sending test…" : "Send connection test"}</span></button>
          <p className="type-caption mt-ds-sm text-muted-foreground">{dirty ? "Save your changes before testing." : !connections.formEndpoint ? "Add and save a Formspree URL first." : "Complete all test fields. Results appear in Submission activity."}</p><p className="type-caption mt-ds-md flex items-start gap-ds-sm border-t border-border pt-ds-md text-muted-foreground"><Info size={16} className="shrink-0" aria-hidden="true" /><span>Connection tests bypass the template’s notification toggle, but never create a booking or receipt.</span></p>
        </section>
      </aside>
    </fieldset>
  </form>;
}
