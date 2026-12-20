import { useSyncExternalStore } from "react";
import { z } from "zod";
import { editMoods, type EditMood } from "./gardenia-matching";
import type { EventPlan } from "./quote";
import type { Product } from "./rental-store";
import type { ImagePalette } from "./inspiration-image";
import type { Keepsake, VenueRules } from "./celebration-notebook";

const text = z.string().max(12000);
const pickSchema = z.object({ id: text, name: text, category: text, image: text, reason: text, selected: z.boolean() });
const boardSchema = z.object({
  id: text, title: z.string().min(1).max(100), createdAt: text, updatedAt: text, signature: z.string().max(60000),
  mood: z.enum(["romantic", "garden", "sculptural", "candlelit"]), moodText: text,
  palette: z.array(z.object({ name: text, color: z.string().regex(/^(var\(--[a-z-]+\)|rgb\(\d{1,3}, \d{1,3}, \d{1,3}\))$/) })).max(5),
  paletteNote: text, floral: text, materials: text, nextSteps: z.array(text).max(12),
  event: z.object({ occasion: text, date: text, guests: text, venue: text, setting: text, focus: z.array(text).max(20), budget: text, notes: text }),
  picks: z.array(pickSchema).max(6), references: z.array(z.object({ id: text, kind: z.enum(["product", "gallery", "story"]), title: text, text })).max(12),
  review: z.enum(["pending", "approved", "changes"]), reviewNote: text, reviewedAt: text,
});
export type AtelierBoard = z.infer<typeof boardSchema>;
export type AtelierReview = AtelierBoard["review"];
const briefSchema = z.object({ reference: text, board: boardSchema, status: z.enum(["prepared", "accepted", "unconfirmed"]), updatedAt: text });
const storeSchema = z.object({ boards: z.array(boardSchema).max(40), briefs: z.array(briefSchema).max(200) });
type Store = z.infer<typeof storeSchema>;
const key = "gardenia-atelier-boards-v1";
const handoffKey = "gardenia-atelier-inquiry-v1";
const changed = "gardenia-atelier-changed";
const empty: Store = { boards: [], briefs: [] };
let cachedRaw: string | null | undefined;
let cached: Store & { error: string } = { ...empty, error: "" };
function snapshot() {
  try {
    const raw = localStorage.getItem(key);
    if (raw === cachedRaw) return cached;
    cachedRaw = raw;
    const parsed = raw ? storeSchema.safeParse(JSON.parse(raw)) : { success: true as const, data: empty };
    cached = parsed.success ? { ...parsed.data, error: "" } : { ...empty, error: "Saved ATELIER data needs recovery. Export your browser data before clearing storage; new saves are paused." };
  } catch { cachedRaw = undefined; if (cached.error !== "ATELIER storage is unavailable. Restore browser storage to save or review boards.") cached = { ...empty, error: "ATELIER storage is unavailable. Restore browser storage to save or review boards." }; }
  return cached;
}
function subscribe(listener: () => void) {
  window.addEventListener(changed, listener);
  window.addEventListener("storage", listener);
  return () => { window.removeEventListener(changed, listener); window.removeEventListener("storage", listener); };
}
export function useAtelierActivity() { return useSyncExternalStore(subscribe, snapshot, snapshot); }
function commit(update: (data: Store) => Store) {
  const current = snapshot();
  if (current.error) throw new Error(current.error);
  const result = storeSchema.safeParse(update(current));
  if (!result.success) throw new Error("This browser’s ATELIER archive is full or this board is too large. Download your board and contact the studio instead.");
  try { localStorage.setItem(key, JSON.stringify(result.data)); }
  catch { throw new Error("The board could not be saved. Your current edit is kept here. Free browser storage or download it before leaving."); }
  window.dispatchEvent(new Event(changed));
}
export function saveAtelierBoard(board: AtelierBoard) {
  let saved = board;
  const content = (item: AtelierBoard) => { const { review, reviewNote, reviewedAt, updatedAt, ...design } = item; return JSON.stringify(design); };
  commit(data => {
    const previous = data.boards.find(item => item.id === board.id);
    if (previous && content(previous) === content(board)) saved = previous;
    else if (previous && previous.updatedAt > board.updatedAt) throw new Error("A newer version of this board was saved in another tab. Reopen the saved board before editing it.");
    else if (previous) saved = { ...board, updatedAt: new Date().toISOString(), review: "pending", reviewNote: "", reviewedAt: "" };
    return { ...data, boards: [saved, ...data.boards.filter(item => item.id !== board.id)] };
  });
  return saved;
}
export function reviewAtelierBoard(id: string, review: AtelierReview, note: string, expectedVersion: string) {
  commit(data => {
    const current = data.boards.find(board => board.id === id);
    if (!current || current.updatedAt !== expectedVersion) throw new Error("This board changed in another tab. Reopen its latest saved snapshot before recording a decision; your notes are kept here.");
    return { ...data, boards: data.boards.map(board => board.id === id ? { ...board, review, reviewNote: note.trim(), reviewedAt: new Date().toISOString() } : board) };
  });
}
export function handoffAtelierBoard(board: AtelierBoard) {
  try { sessionStorage.setItem(handoffKey, JSON.stringify(boardSchema.parse(board))); }
  catch { throw new Error("Your board could not be attached to the inquiry. Restore tab storage and retry, or download the board to share manually."); }
}
export function readAtelierHandoff(): AtelierBoard | null {
  try { const parsed = boardSchema.safeParse(JSON.parse(sessionStorage.getItem(handoffKey) || "null")); return parsed.success ? parsed.data : null; }
  catch { return null; }
}
export function clearAtelierHandoff() { try { sessionStorage.removeItem(handoffKey); } catch { /* The inquiry still owns its snapshot. */ } }
export function recordAtelierBrief(reference: string, board: AtelierBoard, status: "prepared" | "accepted" | "unconfirmed") {
  commit(data => {
    const previous = data.briefs.find(item => item.reference === reference);
    // A confirmed hosted-service acceptance must never regress on a retry.
    if (previous?.status === "accepted") return data;
    return { ...data, briefs: [{ reference, board, status, updatedAt: new Date().toISOString() }, ...data.briefs.filter(item => item.reference !== reference)] };
  });
}

const directions = {
  romantic: {
    mood: "A softly layered celebration: generous focal flowers, luminous glass and considered negative space. Repeat a few delicate details rather than dressing every surface equally.",
    floral: "Explore rounded garden-style blooms with lighter, trailing accents. Keep guest-table flowers low enough for conversation; concentrate a fuller composition at your main focal point. Ask the florist for seasonal alternatives rather than assuming specific stems are available.",
    materials: "Soft linen, reflective glass and restrained warm-metal details. Carry one finish from the welcome moment through to the tables.",
    palette: [{ name: "Warm ivory · base", color: "var(--secondary)" }, { name: "Soft neutral · layer", color: "var(--muted)" }, { name: "Foliage · accent", color: "var(--accent-foreground)" }],
  },
  garden: {
    mood: "An airy, garden-led gathering with movement and natural texture. Let asymmetry lead the focal moment, then repeat smaller botanical gestures across the guest experience.",
    floral: "Explore loose branching shapes, seasonal flowers and foliage with breathing room between stems. Echo the focal installation in smaller table arrangements. Confirm seasonal substitutions, mechanics and any outdoor wind exposure with the florist.",
    materials: "Textured linen, clear glass and quiet pedestal forms. Keep botanical abundance concentrated so the room still feels open.",
    palette: [{ name: "Botanical · accent", color: "var(--accent-foreground)" }, { name: "Pale leaf · layer", color: "var(--accent)" }, { name: "Warm ivory · base", color: "var(--secondary)" }],
  },
  sculptural: {
    mood: "A composed, architectural celebration: fewer objects, stronger silhouettes and deliberate contrasts. Give the hero arrangement enough space to feel intentional.",
    floral: "Explore a small number of sculptural stem shapes in asymmetric arrangements. Use varying heights at the focal installation while preserving sightlines at dinner. Ask the florist to confirm stable mechanics, stem availability and venue attachment rules.",
    materials: "Clean plinths, glass and smooth textiles. Choose one dominant finish and repeat it instead of mixing many decorative surfaces.",
    palette: [{ name: "Light · base", color: "var(--background)" }, { name: "Stone · layer", color: "var(--border)" }, { name: "Charcoal · accent", color: "var(--primary)" }],
  },
  candlelit: {
    mood: "An intimate evening shaped by warm reflections and pools of light. Build the atmosphere at guest level, with a single stronger focal moment beyond the tables.",
    floral: "Explore low, textural flowers with selective darker foliage and small accent arrangements. Leave room for enclosed candle vessels or LED alternatives. Confirm flame restrictions and heat-safe clearances before choosing any lighting treatment.",
    materials: "Reflective glass, soft textiles and restrained warm-metal accents. Mix heights carefully without crowding place settings.",
    palette: [{ name: "Charcoal · accent", color: "var(--primary)" }, { name: "Warm ivory · base", color: "var(--secondary)" }, { name: "Foliage · layer", color: "var(--accent-foreground)" }],
  },
} satisfies Record<EditMood, { mood: string; floral: string; materials: string; palette: { name: string; color: string }[] }>;

export type AtelierInputs = {
  plan: EventPlan; mood: EditMood; date: string; venue: string; ideas: Keepsake[];
  palette?: ImagePalette; rules: VenueRules; matches: { product: Product; reasons: string[] }[];
};
export function atelierInputSignature(input: AtelierInputs) {
  return JSON.stringify({ mood: input.mood, event: { occasion: input.plan.eventType, guests: input.plan.guests, setting: input.plan.setting, focus: input.plan.focus, notes: input.plan.notes, budget: input.plan.budget }, date: input.date, venue: input.venue, ideas: input.ideas, palette: input.palette, rules: input.rules, matches: input.matches.slice(0, 6).map(item => item.product.id) });
}
export function generateAtelierBoard(input: AtelierInputs): AtelierBoard {
  const direction = directions[input.mood];
  const now = new Date().toISOString();
  const savedIds = input.ideas.filter(idea => idea.kind === "product").map(idea => idea.id);
  const candidates = [...input.matches].sort((a, b) => Number(savedIds.includes(b.product.id)) - Number(savedIds.includes(a.product.id)));
  const ranked = candidates.filter(item => savedIds.includes(item.product.id)).slice(0, 6);
  // Introduce complementary categories before filling remaining spaces by rank.
  for (const candidate of candidates) {
    if (ranked.length >= 6) break;
    if (!ranked.some(item => item.product.id === candidate.product.id || item.product.category === candidate.product.category)) ranked.push(candidate);
  }
  for (const candidate of candidates) {
    if (ranked.length >= 6) break;
    if (!ranked.some(item => item.product.id === candidate.product.id)) ranked.push(candidate);
  }
  const notes = input.plan.notes.toLowerCase();
  const floral = /no flowers|no florals|flower-free|floral-free/.test(notes)
    ? "Your brief asks for a flower-free direction. Explore sculptural objects, considered vessels and venue-approved lighting instead of flower arrangements. Confirm whether greenery is welcome before including it."
    : `${direction.floral}${/allerg|scent|fragrance/.test(notes) ? " Discuss fragrance and allergy requirements with your florist; no particular stem is presumed safe." : ""}`;
  const nextSteps = [
    input.plan.focus.length ? `Prioritize ${input.plan.focus.join(" and ").toLowerCase()} in the first design proposal; agree on one focal moment before adding secondary details.` : "Choose the main focal moment so the studio can propose a clear design hierarchy.",
    !input.date ? "Choose an event date or tell the studio your flexible date window before asking for a stock check." : `Ask the studio to recheck inventory and date-based pricing for ${input.date}; this board holds no stock.`,
    !input.venue ? "Share the venue or city so the studio can review access, delivery eligibility and setup time." : `Confirm access, installation restrictions and delivery eligibility for ${input.venue}. The studio must check its owner-confirmed delivery origin.`,
    !input.plan.guests ? "Estimate your guest count and table layout before deciding rental quantities." : `Confirm a table plan for approximately ${input.plan.guests} guests before allocating quantities; no per-guest quantities have been assumed.`,
    input.rules.flame === "restricted" ? "Use LED candlelight; you noted a venue flame restriction. Confirm approved fixtures with the venue." : "Ask the venue about flame rules and choose enclosed candles or LED alternatives accordingly.",
    input.plan.setting !== "Indoor" ? "Agree on wind protection, stable installation mechanics and a weather backup for the open-air elements." : "Confirm room dimensions, ceiling clearances and installation/strike windows with the venue.",
    input.plan.budget ? `Ask for an itemized proposal against your planning budget (${input.plan.budget}); florals, labor, delivery and fees need a separate review.` : "Share a décor budget range so the studio can balance the focal installation, tables, florals and labor.",
  ];
  return {
    id: crypto.randomUUID(), title: `${editMoods[input.mood].title} · ${input.plan.eventType}${input.date ? ` · ${input.date}` : ""}`.slice(0, 100), createdAt: now, updatedAt: now, signature: atelierInputSignature(input), mood: input.mood,
    moodText: `${direction.mood} Your ${input.plan.eventType.toLowerCase()} direction is anchored by ${input.plan.focus.length ? input.plan.focus.join(" and ").toLowerCase() : "a focal moment to be chosen with the studio"}.`, floral, materials: direction.materials,
    palette: input.palette?.colors.length ? input.palette.colors.map((color, index) => ({ name: `Reference tone ${index + 1}`, color })) : direction.palette,
    paletteNote: input.palette ? `${input.palette.description} Sampled from your reference; final flower and material colors need review.` : "Suggested material tones, not exact paint or flower specifications. Refine with the studio.",
    event: { occasion: input.plan.eventType, date: input.date, guests: input.plan.guests, venue: input.venue, setting: input.plan.setting, focus: [...input.plan.focus], budget: input.plan.budget, notes: input.plan.notes },
    picks: ranked.map(item => ({ id: item.product.id, name: item.product.name, category: item.product.category, image: item.product.image, reason: item.reasons[0] || "A styling-rule match for this direction.", selected: savedIds.includes(item.product.id) })),
    references: input.ideas.filter(idea => idea.kind !== "product").map(idea => ({ ...idea })), nextSteps, review: "pending", reviewNote: "", reviewedAt: "",
  };
}
export const atelierReviewLabels: Record<AtelierReview, string> = { pending: "Awaiting design review", approved: "Design direction approved", changes: "Refinements requested" };
export function atelierBoardText(board: AtelierBoard) {
  return ["ATELIER DESIGN BOARD · JEPA Prototype guidance", board.title, `Mood: ${editMoods[board.mood].title}`, board.moodText, `Palette: ${board.palette.map(tone => tone.color.startsWith("rgb") ? `${tone.name} (${tone.color})` : tone.name).join(", ")}`, board.paletteNote, `Materials: ${board.materials}`, `Floral direction: ${board.floral}`, `Event: ${board.event.occasion} · ${board.event.date || "Flexible date"} · ${board.event.guests || "Undecided"} guests · ${board.event.setting}`, `Venue: ${board.event.venue || "Undecided"}`, `Focus: ${board.event.focus.join(", ") || "Open to guidance"}`, `Budget: ${board.event.budget || "Guidance requested"}`, `Client notes: ${board.event.notes || "None"}`, "RENTAL REFERENCES · no quantities, stock holds or confirmed prices", ...board.picks.filter(pick => pick.selected).map(pick => `${pick.name} · ${pick.category} · ${pick.reason}`), "SAVED INSPIRATION", ...board.references.filter(idea => idea.kind !== "product" || !board.picks.some(pick => pick.id === idea.id && !pick.selected)).map(idea => idea.title), "NEXT STEPS", ...board.nextSteps, `Design review: ${atelierReviewLabels[board.review]}`, board.reviewNote, "Rule-based planning guidance, not generative image design or a trained JEPA model. Studio review does not confirm pricing, availability, logistics or a booking."].filter(Boolean).join("\n\n");
}
