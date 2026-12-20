import { useState } from "react";
import { editMoods, matchRentalPieces, type EditMood } from "./gardenia-matching";
import { defaultEventPlan, rentalRate } from "./quote";
import { dateAfter, money, type Product } from "./rental-store";

export type StudioGoal = "curate" | "alternative" | "followup";
export type Scene = { mood: EditMood; setting: "Indoor" | "Outdoor" | "Mixed"; guests: string; date: string; selected: string; goal: StudioGoal };
export const initialScene: Scene = { mood: "romantic", setting: "Indoor", guests: "80", date: "", selected: "", goal: "curate" };
export type Direction = { productId: string; name: string; category: string; rate: number; remaining: number | null; reasons: string[]; className: string };
export type Simulation = { scene: Scene; directions: Direction[]; draft: string; questions: string[]; createdAt: string };
export type LearningRecord = {
  id: string; createdAt: string; source: "owner-simulation"; engine: "gardenia-rules-v1";
  context: { mood: EditMood; setting: Scene["setting"]; guests: string; dateProvided: boolean; selectedProductIds: string[]; goal: StudioGoal };
  candidates: Direction[]; draft: string; verdict: "approved" | "revise"; rightsConfirmed: true;
};
export const learningKey = "gardenia-intelligence-learning-v1";
export function validSceneDate(date: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date < dateAfter(0)) return false;
  const parsed = new Date(`${date}T12:00:00`);
  return !Number.isNaN(parsed.getTime()) && `${parsed.getFullYear()}-${String(parsed.getMonth() + 1).padStart(2, "0")}-${String(parsed.getDate()).padStart(2, "0")}` === date;
}
export function simulateScene(scene: Scene, products: Product[], available: (id: string, date: string) => number): Simulation {
  const hasDate = validSceneDate(scene.date);
  const selected = products.find(product => product.id === scene.selected && product.active);
  const eligible = products.filter(product => {
    const rate = rentalRate(product, hasDate ? scene.date : "");
    const remaining = hasDate ? available(product.id, scene.date) : null;
    return product.active && Number.isFinite(product.price) && product.price >= 0 && Number.isFinite(rate) && rate >= 0 && Number.isSafeInteger(product.stock) && product.stock > 0 && (!hasDate || remaining !== null && Number.isSafeInteger(remaining) && remaining > 0);
  });
  const pool = scene.goal === "alternative" ? (selected ? eligible.filter(product => product.category === selected.category) : []) : eligible;
  const plan = { ...defaultEventPlan, style: editMoods[scene.mood].style, setting: scene.setting, guests: scene.guests };
  const ranked = matchRentalPieces({ products: pool, cart: selected ? [{ productId: selected.id, quantity: 1 }] : [], plan, venue: "", mood: scene.mood, dismissed: [], hasDate, available: id => available(id, scene.date) });
  const fallback = pool.filter(product => product.id !== selected?.id && !ranked.some(match => match.product.id === product.id)).map(product => ({ product, reasons: [scene.goal === "alternative" ? "Same catalog category; dimensions and suitability need review." : "Published catalog piece; no strong style match found."] }));
  const directions: Direction[] = [...ranked, ...fallback].slice(0, 3).map(match => ({ productId: match.product.id, name: match.product.name, category: match.product.category, rate: rentalRate(match.product, hasDate ? scene.date : ""), remaining: hasDate ? available(match.product.id, scene.date) : null, reasons: match.reasons, className: match.product.className || "" }));
  const questions: string[] = [];
  if (!hasDate) questions.push("What is your event date? Availability is not yet checked.");
  if (!scene.guests) questions.push("How many guests will you be welcoming?");
  if (scene.setting !== "Indoor") questions.push("Does your venue have weather, anchoring, or candle restrictions?");
  if (scene.goal === "alternative" && !selected) questions.push("Which published piece would you like an alternative to?");
  questions.push("Please confirm venue location and rental quantities with the studio.");
  const introduction = scene.goal === "followup" ? "A gentle note as your celebration takes shape: would you like to revisit your rental direction?" : `For a ${editMoods[scene.mood].title.toLowerCase()} celebration, here is a starting direction from Gardenia’s published collection.`;
  const selection = directions.length ? directions.map(item => `${item.name} (${money(item.rate)} per rental unit${hasDate ? ", date-specific rate" : ", base rate"})`).join("; ") + "." : "I don’t have a suitable published piece to suggest yet. The studio can help you explore a personal direction.";
  const draft = [introduction, selection, questions[0], "This is a proposal, not a reservation. Quantities, suitability, delivery eligibility, charges, and payment terms need studio confirmation."].join("\n\n");
  return { scene: { ...scene }, directions, draft, questions, createdAt: new Date().toISOString() };
}
export function makeLearningRecord(result: Simulation, verdict: LearningRecord["verdict"]): LearningRecord {
  return { id: crypto.randomUUID(), createdAt: new Date().toISOString(), source: "owner-simulation", engine: "gardenia-rules-v1", context: { mood: result.scene.mood, setting: result.scene.setting, guests: result.scene.guests, dateProvided: validSceneDate(result.scene.date), selectedProductIds: result.scene.selected ? [result.scene.selected] : [], goal: result.scene.goal }, candidates: result.directions, draft: result.draft, verdict, rightsConfirmed: true };
}
function isRecord(value: unknown): value is LearningRecord {
  if (!value || typeof value !== "object") return false;
  const row = value as LearningRecord;
  return typeof row.id === "string" && typeof row.createdAt === "string" && row.source === "owner-simulation" && row.engine === "gardenia-rules-v1" && row.rightsConfirmed === true && ["approved", "revise"].includes(row.verdict) && typeof row.draft === "string" && row.draft.length < 30000 && !!row.context && Object.prototype.hasOwnProperty.call(editMoods, row.context.mood) && ["Indoor", "Outdoor", "Mixed"].includes(row.context.setting) && typeof row.context.guests === "string" && typeof row.context.dateProvided === "boolean" && ["curate", "alternative", "followup"].includes(row.context.goal) && Array.isArray(row.context.selectedProductIds) && row.context.selectedProductIds.every(id => typeof id === "string") && Array.isArray(row.candidates) && row.candidates.length <= 3 && row.candidates.every(item => typeof item.productId === "string" && typeof item.name === "string" && typeof item.category === "string" && Number.isFinite(item.rate) && (item.remaining === null || Number.isFinite(item.remaining)) && typeof item.className === "string" && Array.isArray(item.reasons) && item.reasons.every(reason => typeof reason === "string"));
}
export function useLearningLibrary() {
  const [initial] = useState(() => {
    try { const raw = localStorage.getItem(learningKey); const parsed: unknown = raw ? JSON.parse(raw) : []; if (!Array.isArray(parsed) || !parsed.every(isRecord)) throw new Error(); return { records: parsed.slice(0, 200) as LearningRecord[], error: "" }; }
    catch { return { records: [] as LearningRecord[], error: "The learning library could not be loaded. No stored data was overwritten; check browser storage before saving." }; }
  });
  const [records, setRecords] = useState(initial.records);
  const [error, setError] = useState(initial.error);
  const commit = (next: LearningRecord[]) => {
    try { localStorage.setItem(learningKey, JSON.stringify(next)); setRecords(next); setError(""); return true; }
    catch { setError("Could not save: browser storage is unavailable or full. Export your existing examples before retrying."); return false; }
  };
  return { records, error, add: (record: LearningRecord) => {
    if (initial.error) { setError("Repair or remove the invalid browser entry before saving; existing data has not been overwritten."); return false; }
    if (records.length >= 200) { setError("This local library holds 200 examples. Export and remove older examples before adding more."); return false; }
    return commit([record, ...records]);
  }, remove: (id: string) => commit(records.filter(record => record.id !== id)) };
}
export function downloadArtifact(filename: string, content: string, type = "application/json") {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement("a"); link.href = url; link.download = filename; document.body.appendChild(link); link.click(); link.remove(); window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function approvedJsonl(records: LearningRecord[]) {
  return records.filter(record => record.verdict === "approved" && record.rightsConfirmed).map(record => JSON.stringify({ schema_version: "gardenia.example.v1", example_id: record.id, split_group: null, split_assignment: "Unassigned: group related scenarios by event/project before splitting", provenance: "owner-authored simulation, not an observed booking", engine: record.engine, context: record.context, retrieved_catalog_snapshot: record.candidates.map(({ className, ...candidate }) => candidate), target: { action: "propose_only", suggested_product_ids: record.candidates.map(item => item.productId), response: record.draft }, label: "owner_approved", training_status: "candidate_requires_external_validation" })).join("\n");
}
export const intelligenceBlueprint = {
  version: "gardenia.intelligence.v1", status: "design-and-local-prototype; no trained weights or inference service",
  world: { entities: ["event_brief", "style", "venue_constraints", "catalog_piece", "date_inventory_snapshot", "proposal", "human_review", "observed_outcome"], relationships: ["brief expresses style", "piece complements piece", "piece belongs to category", "proposal references versioned catalog and inventory", "review labels proposal", "confirmed outcome follows authorized action"], unknowns: ["venue suitability without owner validation", "delivery radius until owner-confirmed origin", "live shared stock", "actual customer outcome"], transitions: { context: "anonymized brief + retrieved catalog + authoritative constraints", proposed_action: "ask_question | retrieve_catalog | suggest_bundle | propose_substitute | draft_reply", predicted_state: "hypothesis only; never a confirmed booking", target_state: "separately observed and consented outcome; unavailable in current prototype" } },
  architecture: { perception: "licensed still-image encoder; benchmark against metadata and simple embedding baselines", research: "JEPA-style context/target encoders + latent predictor, stop-gradient EMA target, masked region/state objectives; no language generation", retrieval: "versioned catalog + owner terms; authoritative date/quantity and pricing tools", conversation: "Qwen2.5-7B-Instruct is one open-weight candidate; verify exact revision, Apache-2.0 applicability, dependencies, and commercial terms before adoption", adaptation: "retrieval-first baseline, then QLoRA SFT on reviewed conversations and tool calls; do not fine-tune on prices or stock as permanent knowledge", execution: "server-side allowlist, authenticated roles, scoped tools; explicit human approval for external effects" },
  data: { current: "explicit owner simulations with catalog references and review labels", excluded: ["client identity", "emails and phones", "venue addresses", "payment details", "free-text customer notes", "image pixels", "automatic behavioral tracking"], requires: ["rights to each training source; no automatic rights inference from gallery publication", "recorded consent and purpose", "access-controlled store and encryption", "deletion/retention policy and audit log", "event/project-level grouping; keep related variants together", "independent evaluation set", "JEPA needs licensed scenes and action/state sequences beyond these JSONL labels"] },
  evaluation: ["compare against rules and retrieval baselines", "catalog ID precision and retrieval recall", "expert pairwise style preference", "zero invented price/stock claims", "missing-date abstention", "quantity and venue constraint tests", "prompt injection and PII tests", "human-only external effects", "latency and cost on target hardware", "consented downstream outcomes, not approval as conversion"],
  deployment: ["separate authenticated backend required; do not deploy private data into this local-only prototype", "GPU training and inference service outside this static SPA", "server-held credentials only; never embed model provider secrets in browser", "keep owner-only access rules enabled", "read-only pilot, held-out evaluation and human review before broader rollout"],
};
export function runIntelligenceChecks() {
  const product: Product = { id: "fixture-only", name: "Test glass piece", category: "Glassware", price: 12, stock: 4, image: "", description: "Clear glass", dimensions: "Test fixture", active: true };
  const noDate = simulateScene(initialScene, [product], () => 4);
  const withDate = simulateScene({ ...initialScene, date: dateAfter(1) }, [product], () => 0);
  const inactive = simulateScene(initialScene, [{ ...product, active: false }], () => 4);
  const empty = simulateScene(initialScene, [], () => 0);
  const record = makeLearningRecord(noDate, "approved");
  const serialized = JSON.parse(approvedJsonl([record]));
  return [
    { name: "Missing date stays unknown", pass: noDate.directions.every(item => item.remaining === null) },
    { name: "Zero-stock pieces excluded for dates", pass: withDate.directions.length === 0 },
    { name: "Unpublished inventory stays hidden", pass: inactive.directions.length === 0 },
    { name: "Prices come from catalog records", pass: noDate.directions[0]?.rate === 12 },
    { name: "Empty catalog does not invent pieces", pass: empty.directions.length === 0 && empty.draft.includes("don’t have a suitable published piece") },
    { name: "Export omits identifying context fields", pass: Object.keys(serialized.context).every(key => ["mood", "setting", "guests", "dateProvided", "selectedProductIds", "goal"].includes(key)) },
    { name: "Refinement labels excluded from SFT", pass: approvedJsonl([{ ...record, verdict: "revise" }]) === "" },
  ];
}
