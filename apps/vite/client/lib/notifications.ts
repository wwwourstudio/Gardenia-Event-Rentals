import { emailPreferences, renderEmail, type EmailPreferences, type EmailTemplateId } from "./email-settings";

export type NotificationKind = "Custom design inquiry" | "Quote downloaded" | "Rental request" | "Connection test";
export type NotificationPayload = { kind: NotificationKind; reference: string; email: string; name: string; message: string; images?: string[]; testTemplate?: EmailTemplateId };
export type NotificationLog = { id: string; kind: NotificationKind; reference: string; created: string; state: "sending" | "accepted" | "failed" | "unknown"; detail: string; sample?: boolean; demo?: boolean };
export type Connections = { formEndpoint: string; attachments: boolean; email?: EmailPreferences };

export class UnconfirmedSubmissionError extends Error {
  constructor(message: string) { super(message); this.name = "UnconfirmedSubmissionError"; }
}

export function validFormEndpoint(value: string) {
  if (!value) return true;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.hostname === "formspree.io" && !url.port && !url.username && !url.password && /^\/f\/[a-zA-Z0-9]+$/.test(url.pathname) && !url.search && !url.hash;
  } catch { return false; }
}

export function notificationIsEnabled(connections: Connections, kind: NotificationKind) {
  if (!connections.formEndpoint || !validFormEndpoint(connections.formEndpoint)) return false;
  if (kind === "Connection test") return true;
  const id = kind === "Custom design inquiry" ? "custom" : kind === "Quote downloaded" ? "quote" : "rental";
  return emailPreferences(connections.email).templates[id].enabled;
}

// A public hosted form ID is safe in a client. No email/Stripe secret belongs here.
// This submits inquiries only; a client form must never authorize a booking or receipt.
export async function sendStudioNotification(connections: Connections, payload: NotificationPayload) {
  if (!connections.formEndpoint || !validFormEndpoint(connections.formEndpoint)) throw new Error("Direct email is not connected. Use the email-app option; your details are still saved.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email)) throw new Error("Add a valid contact email before sending.");
  const preferences = emailPreferences(connections.email);
  const templateId = payload.kind === "Connection test" ? payload.testTemplate : payload.kind === "Custom design inquiry" ? "custom" : payload.kind === "Quote downloaded" ? "quote" : "rental";
  const template = templateId ? preferences.templates[templateId] : undefined;
  if (template && !template.enabled && payload.kind !== "Connection test") throw new Error("This notification is disabled in studio settings. Your request is saved; use the email-app option to contact the studio.");
  const values = { name: payload.name, email: payload.email, reference: payload.reference, message: payload.message, studio_name: preferences.senderName, reply_to: preferences.replyTo };
  const subject = template ? renderEmail(template.subject, values) : `Gardenia · ${payload.kind} · ${payload.reference}`;
  const message = template ? renderEmail(template.body, values) : payload.message;
  const form = new FormData();
  form.append("email", payload.email);
  form.append("name", payload.name);
  form.append("_subject", `${payload.kind === "Connection test" ? "[TEST — NOT A BOOKING OR RECEIPT] " : ""}${subject}`.replace(/[\r\n]/g, " "));
  form.append("event_type", payload.kind);
  form.append("reference", payload.reference);
  form.append("message", message);
  form.append("studio_display_name", preferences.senderName);
  // Sender identity and recipients must be verified in the hosted provider.
  // Never use browser-controlled fields as From/To authorization.
  form.append("reservation_status", "Unconfirmed inquiry. This form is not proof of payment or inventory reservation.");
  if (connections.attachments) {
    for (const [index, image] of (payload.images ?? []).entries()) {
      if (!image.startsWith("data:image/jpeg;base64,")) continue;
      const blob = await (await fetch(image)).blob();
      form.append(`inspiration_${index + 1}`, blob, `Gardenia-inspiration-${index + 1}.jpg`);
    }
  }
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 25000);
  try {
    const response = await fetch(connections.formEndpoint, { method: "POST", headers: { Accept: "application/json" }, body: form, signal: controller.signal, credentials: "omit", redirect: "error" });
    const result = await response.json().catch(() => null);
    if (response.status === 404 || response.status === 410) throw new Error("The configured inquiry form is no longer available. Keep your reference and use the complete email request instead. The studio needs to update its hosted form connection.");
    if (response.status === 401 || response.status === 403) throw new Error("The inquiry service refused this submission. Use the complete email request instead; the studio needs to review the form’s permitted website origins and provider settings.");
    if (response.status === 422 || response.status === 400) throw new Error("The inquiry service rejected the submitted details. Your draft is kept. Review your name and email, or use the complete email request instead.");
    if (response.status === 429) throw new Error("The request service is receiving too many messages. Wait a few minutes before trying again, or use your email app. Your entered details have been kept.");
    if (response.status === 413) throw new Error("The inspiration attachments are too large for the request service. Email your brief and images to Gardenia instead; your details are still here.");
    if (!response.ok || result?.ok !== true) throw new UnconfirmedSubmissionError("The request service did not confirm acceptance. Delivery is unconfirmed, not a confirmed failure. Contact Gardenia with your reference before submitting another copy.");
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw new UnconfirmedSubmissionError("No response from the email service. Delivery is unknown; check with the studio before retrying to avoid duplicates.");
    if (error instanceof TypeError) throw new UnconfirmedSubmissionError("We couldn’t confirm delivery because the connection was interrupted. Keep this page open and check your internet connection. Check with Gardenia before retrying or emailing to avoid a duplicate inquiry.");
    throw error;
  } finally { window.clearTimeout(timeout); }
}
