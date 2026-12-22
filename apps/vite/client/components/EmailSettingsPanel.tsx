import { useId, useRef, useState, type FormEvent } from "react";
import { Check, Download, Eye, LoaderCircle, Mail, Send, ShieldCheck } from "lucide-react";
import { useRentals } from "../lib/rental-store";
import { sendStudioNotification, validFormEndpoint, type Connections } from "../lib/notifications";
import { defaultEmailPreferences, emailPreferences, renderEmail, templateNames, unknownEmailTokens, validEmail, type EmailPreferences, type EmailTemplateId } from "../lib/email-settings";
import { confirmAction } from "./ConfirmDialog";

export function EmailSettingsPanel() {
  const { connections, setConnections, setNotifications } = useRentals();
  const id = useId();
  const [endpoint, setEndpoint] = useState(connections.formEndpoint);
  const [attachments, setAttachments] = useState(connections.attachments);
  const [preferences, setPreferences] = useState<EmailPreferences>(() => emailPreferences(connections.email));
  const [recipients, setRecipients] = useState(() => connections.email?.recipients.join(", ") ?? "");
  const [templateId, setTemplateId] = useState<EmailTemplateId>("custom");
  const [testContact, setTestContact] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");
  const lock = useRef(false);
  const template = preferences.templates[templateId];
  const transactional = templateId === "booking" || templateId === "receipt";
  const recipientList = Array.from(new Set(recipients.split(/[\s,;]+/).filter(Boolean)));
  const draft: Connections = { ...connections, formEndpoint: endpoint.trim(), attachments, email: { ...preferences, recipients: recipientList } };
  const saved: Connections = { ...connections, email: emailPreferences(connections.email) };
  const dirty = JSON.stringify(draft) !== JSON.stringify(saved);
  const patch = <K extends keyof EmailPreferences>(key: K, value: EmailPreferences[K]) => { setPreferences(previous => ({ ...previous, [key]: value })); setFeedback(""); };
  const updateTemplate = (value: Partial<typeof template>) => { patch("templates", { ...preferences.templates, [templateId]: { ...template, ...value } }); };
  const sampleValues = { name: "Alex Morgan", email: "alex@example.com", reference: "TEST-GE-2026", studio_name: preferences.senderName, reply_to: preferences.replyTo || "[Studio reply-to email]", message: transactional ? "TEST PREVIEW ONLY\n\nEvent: A garden celebration · June 20, 2026\nVenue: Sample venue\nEvent total: $1,000.00 · Reservation minimum: $300.00\n\nNo payment was made, no date was reserved, and no official receipt was issued." : "TEST PREVIEW ONLY\n\nEvent: A garden celebration · June 20, 2026\nVenue: Sample venue · 80 guests\nRequested: Gold circle arch and candlelight styling\n\nSample planning details only. Nothing is reserved or paid." };
  const validate = () => {
    if (!validFormEndpoint(endpoint.trim())) return "Use a public Formspree URL in the format https://formspree.io/f/yourFormId. No credentials or keys.";
    if (!preferences.senderName.trim() || /[\r\n]/.test(preferences.senderName)) return "Add a single-line studio sender name.";
    if ((preferences.senderEmail && !validEmail(preferences.senderEmail)) || (preferences.replyTo && !validEmail(preferences.replyTo)) || recipientList.some(email => !validEmail(email))) return "Check the sender, reply-to and recipient email addresses.";
    const invalid = Object.values(preferences.templates).some(value => !value.subject.trim() || /[\r\n]/.test(value.subject) || !value.body.trim() || unknownEmailTokens(value.subject + value.body).length || !/\{\{\s*message\s*\}\}/.test(value.body));
    if (invalid) return "Each template needs a single-line subject, a body with {{message}}, and only the supported variables shown below.";
    return "";
  };
  const save = (event: FormEvent) => {
    event.preventDefault(); setError(""); setFeedback("");
    const invalid = validate(); if (invalid) { setError(invalid); return; }
    try { localStorage.setItem("gardenia-connections-v1", JSON.stringify(draft)); }
    catch { setError("This browser could not save settings. Free storage or enable local storage before trying again."); return; }
    setConnections(draft); setEndpoint(draft.formEndpoint); setFeedback("Saved on this device. Inquiry templates apply to form submissions; sender identity and recipient routing still require verification at your provider.");
  };
  const test = async () => {
    if (lock.current) return;
    setError(""); setFeedback("");
    if (dirty || !connections.formEndpoint || !validEmail(testContact.trim())) { setError("Save your settings, connect the public form URL and add a valid test contact email first."); return; }
    lock.current = true; setBusy(true);
    const reference = `TEST-${Date.now()}`;
    const logId = crypto.randomUUID();
    setNotifications(previous => [{ id: logId, kind: "Connection test" as const, reference, created: new Date().toISOString(), state: "sending" as const, detail: `Testing ${templateNames[templateId].toLowerCase()} template; delivery unknown` }, ...previous].slice(0, 40));
    try {
      await sendStudioNotification({ ...connections, attachments: false }, { kind: "Connection test", reference, name: "Gardenia template test", email: testContact.trim(), message: sampleValues.message, testTemplate: templateId });
      setFeedback("Test accepted by Formspree, not delivery-confirmed. Check the verified form inbox and spam folder. The test contact is reply-to metadata, not the destination.");
      setNotifications(previous => previous.map(entry => entry.id === logId ? { ...entry, state: "accepted", detail: `Test template: ${templateNames[templateId]}. Service accepted; inbox delivery not verified.` } : entry));
    } catch (err) {
      const message = err instanceof Error ? err.message : "The test failed. Check the hosted form settings.";
      setError(message); setNotifications(previous => previous.map(entry => entry.id === logId ? { ...entry, state: "failed", detail: message } : entry));
    } finally { lock.current = false; setBusy(false); }
  };
  const download = () => {
    const blob = new Blob([JSON.stringify({ ...draft, deploymentNote: "Local preferences, not a live sender configuration. Verify From/Reply-To and recipient routing with the provider. Enable allowed domains and spam protection. Booking and receipt templates require a trusted backend after verified payment." }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob); const anchor = document.createElement("a"); anchor.href = url; anchor.download = "gardenia-email-configuration.json"; anchor.click(); window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return <div className="py-ds-lg">
    <div className="mb-ds-xl flex flex-wrap items-start justify-between gap-ds-lg"><div><h3 className="type-label flex items-center gap-ds-sm"><Mail size={20} />The studio correspondence desk</h3><p className="type-body mt-ds-sm max-w-3xl text-muted-foreground">A consistent voice for every inquiry. Set your preferences, refine the wording, then test the real hosted form.</p></div><span className="type-caption border border-border px-ds-md py-ds-sm">{connections.formEndpoint ? "Public form configured · delivery unverified" : "Email provider setup required"}</span></div>
    <form onSubmit={save}>
      <fieldset disabled={busy} className="min-w-0">
        <legend className="sr-only">Owner email configuration</legend>
        <div className="grid items-start gap-ds-xl xl:grid-cols-[1.15fr_0.85fr]">
          <div className="space-y-ds-xl">
            <section className="border border-border p-ds-lg">
              <p className="type-caption mb-ds-sm text-muted-foreground">01 / IDENTITY & ROUTING</p><h4 className="type-label">Sender details & studio recipients</h4>
              <p className="type-caption mt-ds-sm text-muted-foreground">These are deployment preferences, not authorization to send as this address. Verify the sender and configure actual recipients in Formspree; browser fields cannot change mail routing.</p>
              <div className="mt-ds-lg grid gap-ds-md sm:grid-cols-2">
                <div className="ds-field sm:col-span-2"><label htmlFor={`${id}-name`} className="ds-field-label">Studio sender name</label><input id={`${id}-name`} required maxLength={120} value={preferences.senderName} onChange={event => patch("senderName", event.target.value)} className="ds-input min-h-12" /></div>
                <div className="ds-field"><label htmlFor={`${id}-from`} className="ds-field-label">Preferred From address</label><input id={`${id}-from`} type="email" value={preferences.senderEmail} onChange={event => patch("senderEmail", event.target.value)} placeholder="studio@yourdomain.com" className="ds-input min-h-12" /></div>
                <div className="ds-field"><label htmlFor={`${id}-reply`} className="ds-field-label">Customer-facing reply-to</label><input id={`${id}-reply`} type="email" value={preferences.replyTo} onChange={event => patch("replyTo", event.target.value)} placeholder="hello@yourdomain.com" className="ds-input min-h-12" /></div>
                <div className="ds-field sm:col-span-2"><label htmlFor={`${id}-recipients`} className="ds-field-label">Requested notification recipients</label><textarea id={`${id}-recipients`} rows={2} value={recipients} onChange={event => { setRecipients(event.target.value); setFeedback(""); }} placeholder="Separate studio email addresses with commas" className="ds-input" /><p className="type-caption text-muted-foreground">Save as a routing brief, then add and verify each recipient in your hosted form dashboard.</p></div>
              </div>
            </section>
            <section className="border border-border p-ds-lg">
              <p className="type-caption mb-ds-sm text-muted-foreground">02 / PROVIDER CONNECTION</p><h4 className="type-label">Public hosted form</h4>
              <div className="ds-field mt-ds-lg"><label htmlFor={`${id}-endpoint`} className="ds-field-label">Formspree form URL</label><input id={`${id}-endpoint`} type="url" value={endpoint} onChange={event => { setEndpoint(event.target.value); setFeedback(""); }} placeholder="https://formspree.io/f/yourFormId" className="ds-input min-h-12" /><p className="type-caption text-muted-foreground">A public form URL only. Never enter SMTP passwords or email / Stripe secret keys.</p></div>
              <label className="type-caption mt-ds-lg flex min-h-11 items-start gap-ds-sm"><input type="checkbox" checked={attachments} onChange={event => { setAttachments(event.target.checked); setFeedback(""); }} className="mt-ds-xs size-4 shrink-0 accent-primary" /><span>Include inspiration images. My hosted form plan supports file attachments.</span></label>
              <p className="type-caption mt-ds-md border-t border-border pt-ds-md text-muted-foreground">Activate the form, verify the studio recipients, keep spam protection enabled and restrict allowed domains to the published website. Local settings are not shared with other visitors; export the configuration for deployment.</p>
            </section>
          </div>
          <aside className="border border-border bg-secondary/40 p-ds-lg">
            <p className="type-caption mb-ds-sm text-muted-foreground">03 / EDITORIAL VOICE</p><h4 className="type-label">Notification templates</h4>
            <div className="ds-field mt-ds-lg"><label htmlFor={`${id}-template`} className="ds-field-label">Edit a template</label><select id={`${id}-template`} value={templateId} onChange={event => { setTemplateId(event.target.value as EmailTemplateId); setFeedback(""); }} className="ds-input min-h-12"><option value="custom">Custom piece request</option><option value="quote">Quote download</option><option value="rental">Rental request</option><option value="booking">Booking confirmation · backend draft</option><option value="receipt">Payment receipt · backend draft</option></select></div>
            {transactional ? <p className="type-caption mt-ds-md border border-border bg-background p-ds-md text-muted-foreground">Draft only. Booking confirmations need verified inventory and payment; official receipts come from Stripe. This browser cannot send either as a real transaction.</p> : <label className="type-caption my-ds-md flex min-h-11 items-center gap-ds-sm"><input type="checkbox" checked={template.enabled} onChange={event => updateTemplate({ enabled: event.target.checked })} className="size-4 accent-primary" /><span>Enable this studio inquiry notification</span></label>}
            <div className="ds-field mt-ds-lg"><label htmlFor={`${id}-subject`} className="ds-field-label">Subject</label><input id={`${id}-subject`} required maxLength={200} value={template.subject} onChange={event => updateTemplate({ subject: event.target.value })} className="ds-input min-h-12" /></div>
            <div className="ds-field mt-ds-md"><label htmlFor={`${id}-body`} className="ds-field-label">Message body</label><textarea id={`${id}-body`} required rows={9} maxLength={6000} value={template.body} onChange={event => updateTemplate({ body: event.target.value })} className="ds-input" /><p className="type-caption text-muted-foreground">Keep the message variable to include the event details.</p></div>
            <p className="type-caption mt-ds-md text-muted-foreground">Supported variables</p><p className="type-caption mt-ds-xs break-words"><code>{"{{name}} · {{email}} · {{reference}} · {{message}} · {{studio_name}} · {{reply_to}}"}</code></p>
            <button type="button" className="type-caption mt-ds-md min-h-11 underline" onClick={() => { void confirmAction("Restore this template’s original subject and message?").then(confirmed => { if (confirmed) updateTemplate({ ...defaultEmailPreferences.templates[templateId] }); }); }}>Restore this template</button>
          </aside>
        </div>
        <div className="mt-ds-xl flex flex-wrap items-center gap-ds-md border-y border-border py-ds-lg"><button type="submit" className="ds-button ds-button-primary min-h-12 gap-ds-sm"><Check size={16} />Save email settings</button><button type="button" onClick={download} className="ds-button ds-button-secondary min-h-12 gap-ds-sm"><Download size={16} />Export configuration</button><span className="type-caption text-muted-foreground">{dirty ? "Unsaved changes" : "Settings match this device’s saved configuration"}</span></div>
      </fieldset>
    </form>
    <div className="mt-ds-xl grid items-start gap-ds-xl xl:grid-cols-[1.15fr_0.85fr]">
      <section aria-label="Email preview" className="border border-border"><div className="flex items-center justify-between gap-ds-sm border-b border-border bg-muted/50 p-ds-md"><h4 className="type-label flex items-center gap-ds-sm"><Eye size={16} />Client correspondence preview</h4><span className="type-caption">Sample data</span></div><div className="p-ds-lg md:p-ds-xl"><p className="type-caption text-muted-foreground">GARDENIA EVENT DECOR</p><p className="type-caption mt-ds-lg text-muted-foreground">{`Preferred sender: ${preferences.senderName}${preferences.senderEmail ? ` <${preferences.senderEmail}>` : ""} · Not verified`}</p><h5 className="type-label mt-ds-lg border-y border-border py-ds-md">{renderEmail(template.subject, sampleValues)}</h5><p className="type-body mt-ds-lg whitespace-pre-wrap break-words">{renderEmail(template.body, sampleValues)}</p><p className="type-caption mt-ds-xl border-t border-border pt-ds-md text-muted-foreground">Preview only. Provider sender, layout and footer may differ. No message has been sent.</p></div></section>
      <section className="border border-border p-ds-lg"><h4 className="type-label flex items-center gap-ds-sm"><Send size={17} />Send a real template test</h4><p className="type-caption mt-ds-md text-muted-foreground">Sends the selected saved template to your verified Formspree destination. It does not send to an arbitrary address entered here, and is prominently labeled TEST.</p><div className="ds-field mt-ds-lg"><label htmlFor={`${id}-test`} className="ds-field-label">Test contact email · reply-to metadata</label><input id={`${id}-test`} type="email" value={testContact} disabled={busy} onChange={event => setTestContact(event.target.value)} placeholder="Your email, for the test contact field" className="ds-input min-h-12" /></div><button type="button" onClick={() => void test()} disabled={busy || dirty || !connections.formEndpoint || !validEmail(testContact.trim())} className="ds-button ds-button-primary mt-ds-lg min-h-12 w-full gap-ds-sm">{busy ? <LoaderCircle size={16} className="animate-spin" /> : <Mail size={16} />}<span>{busy ? "Contacting email service…" : "Send test to studio inbox"}</span></button>{dirty && <p className="type-caption mt-ds-sm text-muted-foreground">Save your changes before testing.</p>}<p className="type-caption mt-ds-lg flex items-start gap-ds-sm text-muted-foreground"><ShieldCheck size={17} className="shrink-0" />Service acceptance is not proof of inbox delivery. Check your real inbox and spam folder.</p></section>
    </div>
    {error && <p role="alert" className="type-body mt-ds-lg border border-destructive/30 bg-background p-ds-md text-destructive">{error}</p>}
    {feedback && <p role="status" className="type-body mt-ds-lg border border-border bg-success p-ds-md text-success-foreground">{feedback}</p>}
  </div>;
}
