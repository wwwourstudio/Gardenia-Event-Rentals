import type { CartLine, Product, Settings } from "./rental-store";
import { keepsakePath, type Keepsake } from "./celebration-notebook";
import { currencyCents, needsRentalInquiry, productPricingError, validPaymentRule } from "./rental-pricing";
import { chargePolicyIssue, defaultChargePolicy, validPricingDate } from "./rental-charge-policy";

export type EventPlan = {
  clientName: string;
  email: string;
  eventName: string;
  eventType: string;
  guests: string;
  tables: string;
  seatsPerTable?: string;
  tableEstimateBasis?: { guests: string; seats: string };
  style: string;
  setting: string;
  focus: string[];
  budget: string;
  fulfillment: "delivery" | "pickup";
  notes: string;
  inspiration?: Keepsake[];
  damageWaiver?: boolean;
};

export function inspirationText(plan: EventPlan) {
  if (!plan.inspiration?.length) return "";
  return ["INSPIRATION REFERENCES · not rental selections", ...plan.inspiration.map(idea => `${idea.title} (${keepsakePath(idea)})`)].join("\n");
}

export function eventNotes(plan: EventPlan) {
  return [plan.notes, inspirationText(plan)].filter(Boolean).join("\n\n");
}

export const defaultEventPlan: EventPlan = {
  clientName: "", email: "", eventName: "", eventType: "Wedding", guests: "", tables: "",
  style: "Romantic & timeless", setting: "Indoor", focus: ["Reception tables"], budget: "",
  fulfillment: "delivery", notes: "",
};

export function calculateQuote(subtotal: number, settings: Settings, fulfillment: EventPlan["fulfillment"], date = "", waiverSelected = false, hasItems = subtotal > 0) {
  const policy = settings.pricing ?? defaultChargePolicy();
  const meta = { version: 2 as const, policy, eventDate: date, fulfillment, waiverSelected: waiverSelected === true, taxRate: settings.taxRate };
  const invalid = { ...meta, subtotal: Number.NaN, weekendAdjustment: Number.NaN, weekendMultiplier: 1, rentalSubtotal: Number.NaN, damageWaiver: Number.NaN, waiverApplied: false, delivery: Number.NaN, labor: Number.NaN, taxable: Number.NaN, tax: Number.NaN, total: Number.NaN, deposit: Number.NaN, balance: Number.NaN, orderMinimum: Number.NaN, minimumShortfall: Number.NaN, minimumMet: false, ready: false, pricingIssue: "Pricing needs studio review. Your selections are kept; contact Gardenia for help." };
  const base = currencyCents(subtotal);
  const deliveryRate = currencyCents(settings.deliveryFee);
  if (chargePolicyIssue(settings.pricing) || base === null || deliveryRate === null || !validPaymentRule({ type: settings.depositType, value: settings.depositValue }, true) || !Number.isFinite(settings.taxRate) || settings.taxRate < 0 || settings.taxRate > 20 || !["delivery", "pickup"].includes(fulfillment) || (date && !validPricingDate(date))) return invalid;
  const dateRequired = hasItems && policy.weekendMultiplier > 1 && !date;
  const weekendMultiplier = hasItems && date && policy.weekendDays.includes(new Date(`${date}T12:00:00Z`).getUTCDay()) ? policy.weekendMultiplier : 1;
  // Seasonal unit rates first; multiply the extended rental subtotal once. Fees
  // are rounded separately to cents and never compounded into one another.
  const weekendAdjustment = Math.round(base * (weekendMultiplier - 1));
  const rentalSubtotal = base + weekendAdjustment;
  const waiverApplied = hasItems && (policy.waiverMode === "required" || (policy.waiverMode === "optional" && waiverSelected === true));
  const damageWaiver = waiverApplied ? policy.waiverType === "percent" ? Math.round(rentalSubtotal * policy.waiverValue / 100) : currencyCents(policy.waiverValue)! : 0;
  const delivery = hasItems && fulfillment === "delivery" ? deliveryRate : 0;
  const labor = hasItems && (policy.laborScope === "all" || fulfillment === "delivery") ? currencyCents(policy.laborFee)! : 0;
  const taxable = rentalSubtotal + (policy.taxDelivery ? delivery : 0) + (policy.taxLabor ? labor : 0) + (policy.taxWaiver ? damageWaiver : 0);
  const tax = Math.round(taxable * (settings.taxRate / 100));
  const total = rentalSubtotal + damageWaiver + delivery + labor + tax;
  const orderMinimum = currencyCents(fulfillment === "delivery" ? policy.minimumDelivery : policy.minimumPickup)!;
  const minimumShortfall = hasItems ? Math.max(0, orderMinimum - rentalSubtotal) : orderMinimum;
  const minimumMet = hasItems && minimumShortfall === 0;
  if (![weekendAdjustment, rentalSubtotal, damageWaiver, labor, taxable, tax, total].every(Number.isSafeInteger)) return invalid;
  const minimum = settings.depositType === "percent" ? Math.round(total * (settings.depositValue / 100)) : currencyCents(settings.depositValue)!;
  const deposit = Math.min(total, minimum);
  return { ...meta, subtotal: base / 100, weekendAdjustment: weekendAdjustment / 100, weekendMultiplier, rentalSubtotal: rentalSubtotal / 100, damageWaiver: damageWaiver / 100, waiverApplied, delivery: delivery / 100, labor: labor / 100, taxable: taxable / 100, tax: tax / 100, total: total / 100, deposit: deposit / 100, balance: (total - deposit) / 100, orderMinimum: orderMinimum / 100, minimumShortfall: minimumShortfall / 100, minimumMet, ready: hasItems && !dateRequired && minimumMet, pricingIssue: dateRequired ? "Select an event date to finalize weekend pricing." : "" };
}

export function rentalRate(product: Product, date: string) {
  if (product.priceOnRequest || productPricingError(product)) return Number.NaN;
  const rule = date ? product.priceRules?.find(rule => date >= rule.start && date <= rule.end) : undefined;
  return rule?.price ?? product.price;
}

// Largest-remainder allocation keeps displayed line amounts equal to the
// rounded overall amount. Stable index order resolves equal remainders.
function apportionCents(exact: number[], target: number) {
  if (!Number.isSafeInteger(target) || exact.some(value => !Number.isFinite(value) || value < 0)) return exact.map(() => Number.NaN);
  const cents = exact.map(Math.floor);
  const remainder = target - cents.reduce((sum, value) => sum + value, 0);
  if (!Number.isSafeInteger(remainder) || remainder < 0 || remainder > exact.length) return exact.map(() => Number.NaN);
  const ranked = exact.map((value, index) => ({ index, fraction: value - cents[index] })).sort((a, b) => b.fraction - a.fraction || a.index - b.index);
  for (let index = 0; index < remainder; index++) cents[ranked[index].index]++;
  return cents;
}

export function calculateRentalQuote(lines: CartLine[], products: Product[], settings: Settings, fulfillment: EventPlan["fulfillment"], date: string, waiverSelected = false) {
  // One product is one charge line even when an older/restored cart contains
  // repeated entries. Fixed product minimums cannot multiply with duplicates.
  const quantities = new Map<string, number>();
  for (const line of lines) quantities.set(line.productId, (quantities.get(line.productId) ?? 0) + (Number.isSafeInteger(line.quantity) && line.quantity > 0 ? line.quantity : Number.NaN));
  const grouped = [...quantities].map(([productId, quantity]) => ({ productId, quantity }));
  const extensions = grouped.map(line => {
    const product = products.find(product => product.id === line.productId);
    const rate = product?.active && !needsRentalInquiry(product) ? rentalRate(product, date) : Number.NaN;
    const cents = currencyCents(rate);
    const extended = cents === null ? Number.NaN : cents * line.quantity;
    return Number.isSafeInteger(line.quantity) && line.quantity > 0 && Number.isSafeInteger(extended) ? extended : Number.NaN;
  });
  const subtotalCents = extensions.reduce((sum, value) => Number.isSafeInteger(sum + value) ? sum + value : Number.NaN, 0);
  const quote = calculateQuote(subtotalCents / 100, settings, fulfillment, date, waiverSelected, grouped.length > 0);
  // Zero-priced products can still carry configured fixed service fees. Give
  // equal shares only when the rental subtotal is zero, never lose those fees.
  const weights = extensions.map(value => subtotalCents > 0 ? value / subtotalCents : 1 / grouped.length);
  const totalCents = Math.round(quote.total * 100);
  const shares = apportionCents(weights.map(weight => totalCents * weight), totalCents);
  const rules = grouped.map(line => {
    const product = products.find(item => item.id === line.productId);
    const categoryRule = product && Object.prototype.hasOwnProperty.call(settings.categoryPayments ?? {}, product.category) ? settings.categoryPayments?.[product.category] : undefined;
    return { product, override: product?.paymentRule ?? categoryRule };
  });
  const required = grouped.map((line, index) => {
    const override = rules[index].override;
    if (override && !validPaymentRule(override)) return Number.NaN;
    const rule = override ?? { type: settings.depositType, value: settings.depositValue };
    const amount = rule.type === "percent" ? shares[index] * (rule.value / 100) : override ? currencyCents(rule.value)! : currencyCents(rule.value)! * weights[index];
    return Math.min(shares[index], amount);
  });
  const minimumCents = Math.round(required.reduce((sum, value) => sum + value, 0));
  const allocated = apportionCents(required, minimumCents);
  const paymentLines = grouped.map((line, index) => {
    const { product, override } = rules[index];
    const rule = override ?? { type: settings.depositType, value: settings.depositValue };
    return { productId: line.productId, name: product?.name ?? line.productId, amount: allocated[index] / 100, source: product?.paymentRule ? "Product rule" : override ? "Category rule" : "Studio default", label: `${rule.type === "fixed" ? "$" : ""}${rule.value}${rule.type === "percent" ? "%" : " minimum"}`, className: `payment-line-${index}` };
  });
  // A malformed override invalidates the whole estimate, not just the minimum.
  if (!Number.isSafeInteger(minimumCents) || allocated.some(value => !Number.isSafeInteger(value))) return { ...calculateQuote(Number.NaN, settings, fulfillment, date, waiverSelected), paymentLines };
  const deposit = Math.min(totalCents, minimumCents) / 100;
  return { ...quote, deposit, balance: (totalCents - Math.round(deposit * 100)) / 100, paymentLines };
}

export type RentalPricingSnapshot = ReturnType<typeof calculateRentalQuote>;

export function pricingText(quote: RentalPricingSnapshot): string[] {
  const usd = (value: number) => Number.isFinite(value) ? new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(value) : "Requires review";
  return [
    `Rental items subtotal: ${usd(quote.subtotal)}`,
    ...(quote.policy.weekendMultiplier > 1 ? [`Weekend adjustment (×${quote.weekendMultiplier}): ${usd(quote.weekendAdjustment)}`] : []),
    `Adjusted rentals: ${usd(quote.rentalSubtotal)}`,
    `Damage waiver${quote.waiverApplied ? " (included)" : " (not included)"}: ${usd(quote.damageWaiver)}`,
    `Delivery: ${usd(quote.delivery)}`,
    `Labor: ${usd(quote.labor)}`,
    `Tax (${quote.taxRate}% on ${usd(quote.taxable)}): ${usd(quote.tax)}`,
    `Estimated total: ${usd(quote.total)}`,
    `Minimum payment after approval: ${quote.deposit > 0 ? usd(quote.deposit) : "Studio to confirm"}`,
    `Balance after configured minimum: ${usd(quote.balance)}`,
    ...(quote.orderMinimum > 0 ? [`Rental order minimum: ${usd(quote.orderMinimum)} · ${quote.minimumMet ? "met" : `${usd(quote.minimumShortfall)} short; no surcharge added`}`] : []),
    ...(quote.waiverApplied ? [`Owner-supplied damage waiver terms: ${quote.policy.waiverTerms}`, "Waiver fee is not a refundable security deposit; no insurance is implied."] : []),
    ...(quote.pricingIssue ? [quote.pricingIssue] : []),
  ];
}
