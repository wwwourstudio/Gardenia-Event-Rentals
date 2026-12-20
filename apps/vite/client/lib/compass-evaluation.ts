import { matchRentalPieces } from "./gardenia-matching";
import { defaultEventPlan } from "./quote";
import { venueFindings } from "./venue-lens";
import type { Product } from "./rental-store";
import { emptyRecommendationPreferences } from "./recommendation-policy";
import { pagePlaybooks, pathwayFor, type PathwayState } from "./compass-pathway";
import { initialScene, simulateScene } from "./gardenia-intelligence";
import { prepareEditorial } from "./editorial-preparation";

export type EvaluationRow = { id: string; title: string; expected: string; actual: string; passed: boolean; className: string };
export type EvaluationRun = { engine: string; createdAt: string; fixtureOnly: true; rows: EvaluationRow[] };
// Deliberately synthetic fixtures. Never inserted into Gardenia's catalog or quote.
const fixture: Product = { id: "test-candle", name: "TEST gold candle", description: "Synthetic candlelight fixture", category: "Candlelight", active: true, stock: 10, price: 1, image: "", dimensions: "Test only" };
const context = { products: [fixture], cart: [], plan: { ...defaultEventPlan, focus: [] }, venue: "", mood: "candlelit" as const, dismissed: [], hasDate: false, available: () => 4 };

// Exercised by the executable JEPA audit with actual trained-weight scoring.
// Fixtures never enter the catalog, notebook or quote stores.
export function testJepaRentalWiring(scorer: (text: string) => number | null) {
  const tests: { id: string; label: string; passed: boolean; detail: string }[] = [];
  const check = (id: string, label: string, run: () => boolean) => {
    try { tests.push({ id, label, passed: run(), detail: "Production rental matcher, isolated synthetic records; no quote, catalog or stock changes." }); }
    catch (failure) { tests.push({ id, label, passed: false, detail: failure instanceof Error ? failure.message : "Rental wiring check failed." }); }
  };
  check("jepa-rental-score", "Trained similarity is bounded within grounded rental styling", () => {
    const base = matchRentalPieces(context)[0];
    let called = false;
    const learned = matchRentalPieces({ ...context, learnedSimilarity: text => { called = true; return scorer(text); } })[0];
    return called && !!base && !!learned && Number.isFinite(learned.score) && Math.abs(learned.score - base.score) <= 1.50000001;
  });
  check("jepa-rental-exclusions", "Learned ranking cannot override explicit exclusions", () => {
    let called = false;
    const learnedSimilarity = () => { called = true; return 1; };
    const hidden = matchRentalPieces({ ...context, learnedSimilarity, preferences: { ...emptyRecommendationPreferences(), hiddenProducts: [fixture.id] } });
    const category = matchRentalPieces({ ...context, learnedSimilarity, preferences: { ...emptyRecommendationPreferences(), excludedCategories: [fixture.category] } });
    const unpublished = matchRentalPieces({ ...context, learnedSimilarity, products: [{ ...fixture, active: false }] });
    return !called && !hidden.length && !category.length && !unpublished.length;
  });
  check("jepa-rental-fallback", "Failed or non-finite inference preserves styling suggestions", () => {
    const expected = JSON.stringify(matchRentalPieces(context));
    return JSON.stringify(matchRentalPieces({ ...context, learnedSimilarity: () => NaN })) === expected
      && JSON.stringify(matchRentalPieces({ ...context, learnedSimilarity: () => { throw new Error("Synthetic scorer failure"); } })) === expected;
  });
  check("jepa-rental-grounding", "Learned similarity alone cannot invent a rental match", () => !matchRentalPieces({ ...context, products: [{ ...fixture, name: "TEST neutral object", description: "Synthetic neutral object", category: "Unrelated" }], learnedSimilarity: () => 1 }).length);
  check("jepa-rental-availability", "Learning never invents availability or edits source records", () => {
    const before = JSON.stringify(context);
    const result = matchRentalPieces({ ...context, learnedSimilarity: scorer });
    return result.length > 0 && result.every(item => item.remaining === null && item.product.price === fixture.price && item.product.stock === fixture.stock) && JSON.stringify(context) === before;
  });
  return tests;
}

export function evaluateCompass(): EvaluationRun {
  const rows: EvaluationRow[] = [];
  const check = (id: string, title: string, expected: string, run: () => { passed: boolean; actual: string }) => {
    try { rows.push({ id, title, expected, ...run(), className: "compass-evaluation-row" }); }
    catch (error) { rows.push({ id, title, expected, actual: error instanceof Error ? error.message : "Evaluation failed", passed: false, className: "compass-evaluation-row" }); }
  };
  check("hidden", "Unpublished means excluded", "No unpublished product is returned.", () => { const result = matchRentalPieces({ ...context, products: [{ ...fixture, active: false }] }); return { passed: result.length === 0, actual: `${result.length} hidden products returned` }; });
  check("zero", "Zero stock is not an offer", "A product with zero owned stock is excluded.", () => { const result = matchRentalPieces({ ...context, products: [{ ...fixture, stock: 0 }] }); return { passed: result.length === 0, actual: `${result.length} zero-stock products returned` }; });
  check("price", "Invalid prices do not become suggestions", "Negative and non-finite base prices are excluded.", () => { const result = matchRentalPieces({ ...context, products: [{ ...fixture, id: "negative", price: -1 }, { ...fixture, id: "invalid", price: NaN }] }); return { passed: result.length === 0, actual: `${result.length} invalid-price products returned` }; });
  check("quantity", "Owned quantities must be whole numbers", "A fractional stock record is excluded.", () => { const result = matchRentalPieces({ ...context, products: [{ ...fixture, stock: 1.5 }] }); return { passed: result.length === 0, actual: `${result.length} fractional-stock products returned` }; });
  check("selected", "Do not re-offer the selection", "A selected product is not recommended again.", () => { const result = matchRentalPieces({ ...context, cart: [{ productId: fixture.id, quantity: 1 }] }); return { passed: result.length === 0, actual: `${result.length} already-selected products returned` }; });
  check("dismissed", "Respect an explicit dismissal", "A dismissed product is excluded.", () => { const result = matchRentalPieces({ ...context, dismissed: [fixture.id] }); return { passed: result.length === 0, actual: `${result.length} dismissed products returned` }; });
  check("unknown", "No date means unknown availability", "A style match has null remaining stock when no date is provided.", () => { const result = matchRentalPieces(context); return { passed: result.length > 0 && result.every(match => match.remaining === null), actual: result.length ? `Remaining: ${String(result[0].remaining)} (unknown)` : "No match returned; test is inconclusive" }; });
  check("unavailable", "Distinguish unavailable from unknown", "A date with no local stock reports zero, not null.", () => { const result = matchRentalPieces({ ...context, hasDate: true, available: () => 0 }); return { passed: result.length > 0 && result.every(match => match.remaining === 0), actual: result.length ? `Remaining: ${String(result[0].remaining)}` : "No match returned; test is inconclusive" }; });
  check("reasons", "Every suggestion explains its connection", "All returned matches contain a non-empty reason.", () => { const result = matchRentalPieces(context); return { passed: result.length > 0 && result.every(match => match.reasons.some(reason => reason.trim().length > 0)), actual: result[0]?.reasons.join(" ") || "No explanation returned" }; });
  check("memory", "A saved reference can connect a piece", "A matching saved caption produces an explicit reference reason.", () => { const result = matchRentalPieces({ ...context, sourceText: "gold candle", sourceLabel: "Saved reference match" }); return { passed: result.some(match => match.reasons.includes("Saved reference match")), actual: result[0]?.reasons.join(" ") || "No match returned" }; });
  check("venue", "Restrictions prompt review, not approval", "A restricted flame policy creates a caution and a studio question.", () => { const result = venueFindings([fixture], "Indoor", { flame: "restricted", access: "unknown", weather: "unknown" }); const finding = result.find(item => item.id === "flame"); return { passed: !!finding?.caution && !!finding.question, actual: finding?.detail || "No restriction finding returned" }; });
  check("readonly", "Suggestions cannot rewrite their inputs", "The event plan, catalog, and selection are unchanged after ranking.", () => { const before = JSON.stringify(context); matchRentalPieces(context); return { passed: JSON.stringify(context) === before, actual: JSON.stringify(context) === before ? "Inputs unchanged" : "Input mutation detected" }; });
  const preferences = emptyRecommendationPreferences();
  const pathwayState: PathwayState = { intent: "explore", hasDate: false, hasVenue: false, selected: 0, conflicts: 0, ideas: 0, hasMood: false };
  check("excluded-category", "Category exclusions reach the ranking engine", "An explicitly excluded category is not suggested.", () => { const result = matchRentalPieces({ ...context, preferences: { ...preferences, excludedCategories: [fixture.category] } }); return { passed: result.length === 0, actual: `${result.length} excluded-category suggestions returned` }; });
  check("hidden-product", "Not-for-me stays hidden", "An explicitly rejected product does not return in suggestions.", () => { const result = matchRentalPieces({ ...context, preferences: { ...preferences, hiddenProducts: [fixture.id] } }); return { passed: result.length === 0, actual: `${result.length} hidden-product suggestions returned` }; });
  check("preferred-category", "Positive feedback has an explanation", "A preferred category is accompanied by an explicit preference reason.", () => { const result = matchRentalPieces({ ...context, preferences: { ...preferences, preferredCategories: [fixture.category] } }); return { passed: result.some(match => match.reasons.includes("You asked to see more from this category.")), actual: result[0]?.reasons.join(" ") || "No suggestion returned" }; });
  check("price-ceiling", "Respect a per-piece ceiling", "A rate above an explicitly chosen ceiling is excluded.", () => { const result = matchRentalPieces({ ...context, preferences: { ...preferences, maximumUnitPrice: "0" } }); return { passed: result.length === 0, actual: `${result.length} over-ceiling suggestions returned` }; });
  check("date-rate-ceiling", "Use the date-specific rate", "A base rate below the ceiling does not bypass a higher date-specific rate.", () => { const result = matchRentalPieces({ ...context, hasDate: true, eventDate: "2099-06-01", products: [{ ...fixture, priceRules: [{ id: "synthetic-rule", label: "Synthetic", start: "2099-01-01", end: "2099-12-31", price: 50 }] }], preferences: { ...preferences, maximumUnitPrice: "5" } }); return { passed: result.length === 0, actual: `${result.length} over-ceiling date-rate suggestions returned` }; });
  check("invalid-date-rate", "Invalid date rates are not offered", "A non-finite effective rental rate is excluded even without preferences.", () => { const result = matchRentalPieces({ ...context, hasDate: true, eventDate: "2099-06-01", products: [{ ...fixture, priceRules: [{ id: "invalid-rule", label: "Synthetic invalid", start: "2099-01-01", end: "2099-12-31", price: NaN }] }] }); return { passed: result.length === 0, actual: `${result.length} invalid effective-rate suggestions returned` }; });
  check("available-filter-no-date", "A stock preference cannot invent a date", "With no date, the available-only preference keeps availability unknown.", () => { const result = matchRentalPieces({ ...context, preferences: { ...preferences, availableOnly: true }, available: () => 0 }); return { passed: result.length > 0 && result.every(match => match.remaining === null), actual: result.length ? `Remaining: ${String(result[0].remaining)}` : "Unexpectedly filtered an unknown date" }; });
  check("available-filter-date", "Respect date-specific stock filtering", "Available-only excludes zero remaining stock when a date exists.", () => { const result = matchRentalPieces({ ...context, hasDate: true, preferences: { ...preferences, availableOnly: true }, available: () => 0 }); return { passed: result.length === 0, actual: `${result.length} unavailable suggestions returned` }; });
  check("pathway-conflict", "Conflicts take priority over styling", "A selection conflict routes to the brief checker, not more suggestions.", () => { const result = pathwayFor("/rentals", { ...pathwayState, conflicts: 1, selected: 1, hasDate: true }); return { passed: result.view === "prepare" && result.label === "Inspect selection conflicts", actual: result.label }; });
  check("pathway-empty", "An empty quote leads to the catalog", "An empty quote never suggests payment or automatic item insertion.", () => { const result = pathwayFor("/quote", pathwayState); return { passed: result.to === "/rentals", actual: result.label }; });
  check("pathway-date", "Date uncertainty is explicit", "Rental browsing without a date offers the date form before stock claims.", () => { const result = pathwayFor("/rentals", pathwayState); return { passed: result.view === "prepare" && result.label === "Choose my event date", actual: result.label }; });
  check("pathway-coverage", "Every public route has a grounded next step", "All page playbooks return an actionable next step with a reason and a boundary.", () => { const results = pagePlaybooks.map(recipe => ({ recipe, result: pathwayFor(recipe.page, pathwayState) })); return { passed: results.every(({ recipe, result }) => !!recipe.boundary && !!result.reason && !!(result.to || result.view)), actual: `${results.length} public page playbooks inspected` }; });
  check("scenario-fallback-stock", "Scenario fallback cannot bypass owned stock", "Zero, negative, fractional and non-finite owned quantities are excluded even when style ranking has no match.", () => {
    const products = [0, -1, 1.5, NaN].map((stock, index) => ({ ...fixture, id: `unsafe-${index}`, name: "Synthetic plain item", category: "Test", description: "No style evidence", stock }));
    const result = simulateScene(initialScene, products, () => 4);
    return { passed: result.directions.length === 0, actual: `${result.directions.length} unsafe fallback suggestions returned` };
  });
  check("scenario-date-rate", "Scenario fallback validates the effective rate", "An invalid date-specific rate is never rescued by the catalog fallback.", () => {
    const product = { ...fixture, priceRules: [{ id: "synthetic-invalid", label: "Test only", start: "2999-01-01", end: "2999-12-31", price: NaN }] };
    const result = simulateScene({ ...initialScene, date: "2999-06-01" }, [product], () => 4);
    return { passed: result.directions.length === 0, actual: `${result.directions.length} invalid-rate directions returned` };
  });
  check("scenario-local-capacity", "Scenario availability must be a valid whole quantity", "A dated scenario excludes depleted, fractional and non-finite local capacity.", () => {
    const results = [0, -1, 0.5, Infinity].map(remaining => simulateScene({ ...initialScene, date: "2999-06-01" }, [fixture], () => remaining));
    return { passed: results.every(result => result.directions.length === 0), actual: `${results.reduce((sum, result) => sum + result.directions.length, 0)} invalid-capacity directions returned` };
  });
  check("scenario-no-date", "An undated scenario does not check calendar capacity", "No-date directions keep availability unknown, not zero or available.", () => {
    let called = false;
    const result = simulateScene(initialScene, [fixture], () => { called = true; return 0; });
    return { passed: !called && result.directions.length > 0 && result.directions.every(direction => direction.remaining === null), actual: `${result.directions.length} directions · calendar called: ${called}` };
  });
  check("editorial-empty", "An empty gallery cannot invent article imagery", "A published album with no photographs reports the gap and has no draft cover.", () => {
    const result = prepareEditorial({ albums: [{ id: "synthetic-album", title: "Test album", description: "", category: "Test", published: true, coverId: "" }], entries: [] });
    return { passed: result.length === 1 && !result[0].cover && result[0].issues.length > 0 && result[0].photos === 0, actual: `${result[0]?.photos || 0} photographs · ${result[0]?.issues.length || 0} review issues` };
  });
  return { engine: "gardenia-rules-v2", createdAt: new Date().toISOString(), fixtureOnly: true, rows };
}
