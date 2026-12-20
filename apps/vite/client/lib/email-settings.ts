export type EmailTemplateId = "custom" | "quote" | "rental" | "booking" | "receipt";
export type EmailTemplate = { enabled: boolean; subject: string; body: string };
export type EmailPreferences = { senderName: string; senderEmail: string; replyTo: string; recipients: string[]; templates: Record<EmailTemplateId, EmailTemplate> };
export const templateNames: Record<EmailTemplateId, string> = { custom: "Custom piece request", quote: "Quote download", rental: "Rental request", booking: "Booking confirmation", receipt: "Payment receipt" };
export const defaultEmailPreferences: EmailPreferences = {
  senderName: "Gardenia Event Decor", senderEmail: "", replyTo: "", recipients: [],
  templates: {
    custom: { enabled: true, subject: "Gardenia · Custom piece request · {{reference}}", body: "A new custom design brief from {{name}}.\n\n{{message}}\n\nContact: {{email}}\nReference: {{reference}}\n\nThis is an inquiry, not a confirmed booking." },
    quote: { enabled: true, subject: "Gardenia · Quote downloaded · {{reference}}", body: "{{name}} downloaded an estimate and agreed to notify the studio.\n\n{{message}}\n\nContact: {{email}}\nAn estimate is not an inventory hold or a confirmed reservation." },
    rental: { enabled: true, subject: "Gardenia · Rental request · {{reference}}", body: "A rental request from {{name}} is ready for studio review.\n\n{{message}}\n\nContact: {{email}}\nVerify stock, logistics and payment before confirming this event." },
    booking: { enabled: false, subject: "Your Gardenia reservation · {{reference}}", body: "Hello {{name}},\n\n{{message}}\n\nWith care,\n{{studio_name}}\n\nQuestions? {{reply_to}}" },
    receipt: { enabled: false, subject: "Your Gardenia payment receipt · {{reference}}", body: "Hello {{name}},\n\n{{message}}\n\nThank you,\n{{studio_name}}\n\nYour official receipt must link to the verified Stripe receipt." }
  }
};
export function emailPreferences(value?: EmailPreferences): EmailPreferences {
  return { ...defaultEmailPreferences, ...value, templates: { ...defaultEmailPreferences.templates, ...value?.templates } };
}
export const emailTokens = ["name", "email", "reference", "message", "studio_name", "reply_to"];
export function renderEmail(text: string, values: Record<string, string>) { return text.replace(/\{\{\s*(\w+)\s*\}\}/g, (match, token: string) => values[token] ?? match); }
export function unknownEmailTokens(text: string) { return Array.from(text.matchAll(/\{\{([^{}]*)\}\}/g)).map(match => match[1].trim()).filter(token => !emailTokens.includes(token)); }
export const validEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
