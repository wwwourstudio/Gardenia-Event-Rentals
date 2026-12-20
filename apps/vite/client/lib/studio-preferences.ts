import type { Settings } from "./rental-store";
import { validCheckoutUrl } from "./delivery";
import { emailPreferences, templateNames, unknownEmailTokens, validEmail, type EmailTemplateId } from "./email-settings";
import { validFormEndpoint, type Connections } from "./notifications";
import { chargePolicyIssue, type RentalChargePolicy } from "./rental-charge-policy";

export const settingsKey = "gardenia-settings-v1";
export const connectionsKey = "gardenia-connections-v1";
export const emptySettings: Settings = { depositType: "percent", depositValue: 0, deliveryFee: 0, taxRate: 0, checkoutUrl: "", categoryPayments: {}, deliveryOrigin: "", originConfirmed: false };
const record = (value: unknown): value is Record<string, unknown> => !!value && typeof value === "object" && !Array.isArray(value);
const amount = (value: unknown, max: number, positive = false, decimals = 2) => typeof value === "number" && Number.isFinite(value) && value >= (positive ? 0.01 : 0) && value <= max && Math.abs(value * 10 ** decimals - Math.round(value * 10 ** decimals)) < 0.000001;

export function validateRentalSettings(value: Settings): { message: string; section: "pricing" | "payments" | "delivery" | "checkout"; field?: string; category?: string } | null {
  const pricingIssue = chargePolicyIssue(value.pricing);
  if (pricingIssue) return { ...pricingIssue, section: "pricing" };
  if (!["percent", "fixed"].includes(value.depositType) || !amount(value.depositValue, value.depositType === "percent" ? 100 : 100000)) return { message: "Enter a minimum from 0 to 100% or $100,000, with up to two decimal places. Zero leaves the minimum unconfigured.", section: "payments", field: "deposit-value" };
  for (const [category, rule] of Object.entries(value.categoryPayments ?? {})) {
    if (!rule || !["percent", "fixed"].includes(rule.type) || !amount(rule.value, rule.type === "percent" ? 100 : 100000, true)) return { message: `Check the payment rule for ${category}. Enter a positive value with up to two decimals; percentages cannot exceed 100%.`, section: "payments", category };
  }
  if (!amount(value.deliveryFee, 10000)) return { message: "Enter a delivery estimate from $0 to $10,000, with up to two decimal places.", section: "delivery", field: "delivery-fee" };
  if (!amount(value.taxRate, 20, false, 4)) return { message: "Enter a tax rate from 0% to 20%, with up to four decimal places.", section: "delivery", field: "tax-rate" };
  if (value.originConfirmed && (!value.deliveryOrigin || value.deliveryOrigin.trim().length < 12)) return { message: "Enter the complete dispatch street address, city, state and ZIP before confirming the origin.", section: "delivery", field: "delivery-origin" };
  if (!validCheckoutUrl(value.checkoutUrl.trim())) return { message: "Use a public HTTPS hosted payment link from Stripe, Square or PayPal, or leave this field blank. Never enter credentials or secret keys.", section: "checkout", field: "checkout-url" };
  return null;
}

export function validateEmailConnection(value: Connections): string {
  if (!validFormEndpoint(value.formEndpoint)) return "Enter a valid public Formspree endpoint or leave it blank to disconnect.";
  const preferences = emailPreferences(value.email);
  if (!preferences.senderName.trim() || /[\r\n]/.test(preferences.senderName)) return "Enter a single-line studio display name.";
  if ((preferences.replyTo && !validEmail(preferences.replyTo)) || (preferences.senderEmail && !validEmail(preferences.senderEmail)) || preferences.recipients.some(address => !validEmail(address))) return "Check the email addresses in your preferences.";
  for (const id of ["custom", "rental", "quote"] as EmailTemplateId[]) {
    const template = preferences.templates[id];
    if (!template.subject.trim() || /[\r\n]/.test(template.subject) || !template.body.trim() || unknownEmailTokens(template.subject + template.body).length || /\{\{|\}\}/.test((template.subject + template.body).replace(/\{\{\s*\w+\s*\}\}/g, "")) || !/\{\{\s*message\s*\}\}/.test(template.body)) return `Check “${templateNames[id]}”. Each inquiry template needs a single-line subject, a body with {{message}}, and only supported variables.`;
  }
  return "";
}

// A backup contains configuration only, never passwords, customers or payment data.
export function parsePreferencesBackup(text: string): { settings: Settings; connections: Connections } {
  const data: unknown = JSON.parse(text);
  if (!record(data) || (data.version !== undefined && data.version !== 1) || (data.app !== undefined && data.app !== "gardenia-studio") || !record(data.settings) || !record(data.connections)) throw new Error("Choose a Gardenia studio settings backup. Inventory and customer exports cannot be restored here.");
  const s = data.settings; const c = data.connections;
  if (!["percent", "fixed"].includes(s.depositType as string) || typeof s.depositValue !== "number" || typeof s.deliveryFee !== "number" || typeof s.taxRate !== "number" || typeof s.checkoutUrl !== "string" || (s.deliveryOrigin !== undefined && typeof s.deliveryOrigin !== "string") || (s.originConfirmed !== undefined && typeof s.originConfirmed !== "boolean") || (s.categoryPayments !== undefined && !record(s.categoryPayments))) throw new Error("The backup contains invalid rental preferences.");
  const categoryPayments: NonNullable<Settings["categoryPayments"]> = {};
  for (const [name, value] of Object.entries(s.categoryPayments ?? {})) {
    if (["__proto__", "constructor", "prototype"].includes(name) || !name.trim() || !record(value) || !["percent", "fixed"].includes(value.type as string) || typeof value.value !== "number") throw new Error("The backup contains an invalid category payment rule.");
    Object.defineProperty(categoryPayments, name, { value: { type: value.type, value: value.value }, enumerable: true, configurable: true, writable: true });
  }
  const pricingIssue = chargePolicyIssue(s.pricing);
  if (pricingIssue) throw new Error(pricingIssue.message);
  const settings: Settings = { depositType: s.depositType as Settings["depositType"], depositValue: s.depositValue, deliveryFee: s.deliveryFee, taxRate: s.taxRate, checkoutUrl: s.checkoutUrl.trim(), deliveryOrigin: typeof s.deliveryOrigin === "string" ? s.deliveryOrigin.trim() : "", originConfirmed: s.originConfirmed === true, categoryPayments, ...(s.pricing !== undefined ? { pricing: s.pricing as RentalChargePolicy } : {}) };
  if (typeof c.formEndpoint !== "string" || typeof c.attachments !== "boolean") throw new Error("The backup contains an invalid email connection.");
  let email = emailPreferences();
  if (c.email !== undefined) {
    if (!record(c.email) || typeof c.email.senderName !== "string" || typeof c.email.senderEmail !== "string" || typeof c.email.replyTo !== "string" || !Array.isArray(c.email.recipients) || c.email.recipients.some(item => typeof item !== "string") || !record(c.email.templates)) throw new Error("The backup contains invalid email preferences.");
    email = { ...email, senderName: c.email.senderName, senderEmail: c.email.senderEmail, replyTo: c.email.replyTo, recipients: c.email.recipients as string[] };
    for (const id of ["custom", "rental", "quote", "booking", "receipt"] as EmailTemplateId[]) {
      const template = c.email.templates[id];
      if (template === undefined) continue;
      if (!record(template) || typeof template.enabled !== "boolean" || typeof template.subject !== "string" || typeof template.body !== "string") throw new Error("The backup contains an invalid email template.");
      email.templates[id] = { enabled: template.enabled, subject: template.subject, body: template.body };
    }
  }
  const connections: Connections = { formEndpoint: c.formEndpoint.trim(), attachments: c.attachments, email };
  const invalid = validateRentalSettings(settings)?.message || validateEmailConnection(connections);
  if (invalid) throw new Error(invalid);
  return { settings, connections };
}
