import type { Product } from "./rental-store";
import type { VenueRules } from "./celebration-notebook";

export type VenueFinding = { id: string; title: string; detail: string; question: string; caution: boolean; className: string };
export function venueFindings(products: Product[], setting: string, rules: VenueRules): VenueFinding[] {
  const findings: VenueFinding[] = [];
  const light = products.filter(product => /candle|lantern|candelabra|hurricane/i.test(`${product.name} ${product.category}`));
  const structures = products.filter(product => /arch|wall|canop|cabana|table|pedestal/i.test(`${product.name} ${product.category}`));
  if (light.length) findings.push({ id: "flame", title: rules.flame === "restricted" ? "A glow without an open flame" : "Confirm the candle policy", detail: `${light.map(product => product.name).join(", ")}: ${rules.flame === "permitted" ? "you noted that flames are permitted; confirm the exact enclosure and supervision rules." : rules.flame === "restricted" ? "you noted a flame restriction. Ask about compatible LED or enclosed options; none are assumed included." : "the venue’s flame policy is not recorded."}`, question: "Which selected candlelight pieces can be used under the venue’s candle policy, and what is included?", caution: rules.flame === "restricted", className: "venue-flame" });
  if (setting !== "Indoor") {
    const indoorOnly = products.filter(product => /indoor (use|only)|indoors only/i.test(`${product.description} ${product.dimensions}`));
    findings.push({ id: "weather", title: indoorOnly.length ? "Indoor-use details need attention" : "Plan for the open air", detail: indoorOnly.length ? `${indoorOnly.map(product => product.name).join(", ")}: the catalog mentions indoor use. Ask the studio before planning an outdoor placement.` : rules.weather === "covered" ? "You noted a covered backup. Wind, ground conditions, and installation approval still need review." : "No verified weather plan is on file. A covered backup, stable ground, and approved anchoring may be needed.", question: "What weather backup, ground protection, and anchoring does this setting require?", caution: indoorOnly.length > 0 || rules.weather === "exposed", className: "venue-weather" });
  }
  if (structures.length || rules.access === "restricted") findings.push({ id: "access", title: "The journey into the room", detail: rules.access === "restricted" ? "You noted steps or narrow access. Catalog dimensions do not confirm packed dimensions, weight, or delivery suitability." : "Compare the catalog dimensions with entrances and placement areas. Packed sizes and installation clearance need studio confirmation.", question: "Can these pieces pass through the venue entrances, and what setup space, crew, or lift access is required?", caution: rules.access === "restricted", className: "venue-access" });
  if (!findings.length) findings.push({ id: "general", title: "A few details before the beautiful part", detail: "As your selection grows, this review highlights candle, access, and weather questions. It does not certify venue suitability.", question: "What are the venue’s delivery window, access restrictions, and collection arrangements?", caution: false, className: "venue-general" });
  return findings;
}
