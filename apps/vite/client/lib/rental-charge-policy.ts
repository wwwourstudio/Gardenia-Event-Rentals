export type RentalChargePolicy = {
  minimumDelivery: number;
  minimumPickup: number;
  weekendMultiplier: number;
  weekendDays: number[];
  waiverMode: "off" | "optional" | "required";
  waiverType: "percent" | "fixed";
  waiverValue: number;
  waiverTerms: string;
  laborFee: number;
  laborScope: "delivery" | "all";
  taxDelivery: boolean;
  taxWaiver: boolean;
  taxLabor: boolean;
};

// Neutral, backward-compatible defaults. Never infer a business's rates or terms.
export function defaultChargePolicy(): RentalChargePolicy {
  return { minimumDelivery: 0, minimumPickup: 0, weekendMultiplier: 1, weekendDays: [6, 0], waiverMode: "off", waiverType: "percent", waiverValue: 0, waiverTerms: "", laborFee: 0, laborScope: "delivery", taxDelivery: true, taxWaiver: false, taxLabor: false };
}

const amount = (value: unknown, max: number) => typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= max && Math.abs(value * 100 - Math.round(value * 100)) < 0.000001;
export function chargePolicyIssue(input: unknown): { message: string; field: string } | null {
  if (input === undefined) return null; // Older saved settings have no charge policy.
  if (!input || typeof input !== "object" || Array.isArray(input)) return { message: "Rental pricing rules need recovery. No charges were inferred.", field: "pricing-minimum-delivery" };
  const p = input as RentalChargePolicy;
  if (!amount(p.minimumDelivery, 100000) || !amount(p.minimumPickup, 100000)) return { message: "Order minimums must be from $0 to $100,000, with up to two decimal places.", field: !amount(p.minimumDelivery, 100000) ? "pricing-minimum-delivery" : "pricing-minimum-pickup" };
  if (!amount(p.weekendMultiplier, 10) || p.weekendMultiplier < 1 || !Array.isArray(p.weekendDays) || new Set(p.weekendDays).size !== p.weekendDays.length || p.weekendDays.some(day => !Number.isInteger(day) || day < 0 || day > 6) || (p.weekendMultiplier > 1 && !p.weekendDays.length)) return { message: "Use a weekend multiplier from 1.00 to 10.00 and select at least one applicable day when it exceeds 1.", field: "pricing-weekend-multiplier" };
  if (!["off", "optional", "required"].includes(p.waiverMode) || !["percent", "fixed"].includes(p.waiverType) || !amount(p.waiverValue, p.waiverType === "percent" ? 100 : 100000)) return { message: "Damage waivers need a valid mode and an amount up to 100% or $100,000, with up to two decimals.", field: "pricing-waiver-value" };
  if (typeof p.waiverTerms !== "string" || p.waiverTerms.length > 2000 || (p.waiverMode !== "off" && (p.waiverValue <= 0 || p.waiverTerms.trim().length < 10))) return { message: "An enabled damage waiver needs a positive fee and owner-written coverage/exclusions (10–2,000 characters).", field: "pricing-waiver-terms" };
  if (!amount(p.laborFee, 100000) || !["delivery", "all"].includes(p.laborScope)) return { message: "Enter a flat labor fee from $0 to $100,000 and choose where it applies.", field: "pricing-labor-fee" };
  if ([p.taxDelivery, p.taxLabor, p.taxWaiver].some(value => typeof value !== "boolean")) return { message: "Confirm whether each fee is taxable before saving.", field: "pricing-tax-delivery" };
  return null;
}

export function validPricingDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T12:00:00Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}
