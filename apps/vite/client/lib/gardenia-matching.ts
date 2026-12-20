import type { Product, CartLine } from "./rental-store";
import type { EventPlan } from "./quote";
import type { GalleryAlbum, GalleryEntry } from "./gallery-store";
import { gardeniaBrand } from "./gardenia-brand";
import { allowsRecommendation, type RecommendationPreferences } from "./recommendation-policy";
import { needsRentalInquiry } from "./rental-pricing";

export const editMoods = {
  romantic: { id: "romantic", title: "Timeless romance", style: "Romantic & timeless", detail: "Soft layers. A little grandeur.", image: gardeniaBrand.wedding, alt: "A Gardenia wedding setting with abundant flowers", terms: ["romantic", "wedding", "gold", "crystal", "white", "champagne", "sweetheart", "candelabra", "linen"], story: "Softness, balanced with a sense of occasion." },
  garden: { id: "garden", title: "Garden poetry", style: "Garden-inspired", detail: "Natural texture. Flowers in motion.", image: gardeniaBrand.florals, alt: "Gardenia flowers and foliage in a naturally abundant arrangement", terms: ["garden", "floral", "flower", "foliage", "green", "botanical", "arch", "canopy", "linen", "pedestal"], story: "An unhurried interplay of flowers, texture, and air." },
  sculptural: { id: "sculptural", title: "Sculpted simplicity", style: "Modern & sculptural", detail: "Clean lines. Beautiful restraint.", image: gardeniaBrand.celebration, alt: "An architectural Gardenia celebration setting", terms: ["modern", "sculptur", "pedestal", "plinth", "clear", "glass", "geometric", "white", "acrylic", "wall"], story: "Expressive silhouettes, with room for every detail to breathe." },
  candlelit: { id: "candlelit", title: "After the last light", style: "Candlelit & intimate", detail: "Warm reflections. Intimate evenings.", image: gardeniaBrand.candelabra, alt: "An ornate Gardenia candelabra in a romantic reception", terms: ["candle", "candelabra", "lantern", "hurricane", "gold", "amber", "evening", "dinner", "intimate", "glass"], story: "Warmth that gathers around the table and stays a little longer." },
} as const;
export type EditMood = keyof typeof editMoods;
export const moodForStyle = (style: string): EditMood => (Object.keys(editMoods) as EditMood[]).find(id => editMoods[id].style === style) || "romantic";
const countTerms = (text: string, terms: readonly string[]) => terms.filter(term => text.includes(term));
export function moodFromText(text: string): EditMood {
  const lower = text.toLowerCase();
  return (Object.keys(editMoods) as EditMood[]).sort((a, b) => countTerms(lower, editMoods[b].terms).length - countTerms(lower, editMoods[a].terms).length)[0] || "romantic";
}

const focusTerms: Record<string, string[]> = {
  "Reception tables": ["glass", "goblet", "linen", "tablecloth", "charger", "stemware", "napkin"],
  "Candlelit atmosphere": ["candle", "lantern", "hurricane"],
  "Ceremony moment": ["arch", "canop", "cabana", "pedestal"],
  "Photo backdrop": ["wall", "backdrop", "arch"],
  "Entrance & displays": ["pedestal", "plinth", "display"],
  "Sweetheart setting": ["sweetheart"],
};
const objectGroup = (text: string) => /candle|lantern|hurricane/.test(text) ? "candlelight" : /glass|linen|tablecloth|goblet|charger|stemware/.test(text) ? "tabletop" : /arch|canop|cabana|wall|backdrop/.test(text) ? "focal" : /pedestal|plinth/.test(text) ? "display" : "other";
const paletteTerms: Record<string, string[]> = { warm: ["gold", "champagne", "amber", "candle", "lantern"], airy: ["white", "clear", "glass", "ivory"], botanical: ["green", "garden", "floral", "arch"], vivid: ["color", "floral", "flower", "backdrop"], moody: ["black", "candle", "gold", "lantern"] };

type MatchContext = { products: Product[]; cart: CartLine[]; plan: EventPlan; venue: string; mood: EditMood; palette?: string; sourceText?: string; sourceLabel?: string; dismissed: string[]; hasDate: boolean; available: (id: string) => number; preferences?: RecommendationPreferences; eventDate?: string; learnedSimilarity?: (text: string) => number | null; includeInquiry?: boolean; includeSelected?: boolean; limit?: number };
export function matchRentalPieces(context: MatchContext) {
  const { products, cart, plan, venue, mood, palette, sourceText = "", dismissed, hasDate, available } = context;
  const chosen = products.filter(product => cart.some(line => line.productId === product.id));
  const chosenGroups = chosen.map(product => objectGroup(`${product.category} ${product.name}`.toLowerCase()));
  const sourceTerms = [...new Set(sourceText.toLowerCase().split(/[^a-z]+/).filter(word => word.length > 4 && ["candle", "crystal", "floral", "flowers", "garden", "table", "glass", "white", "gold", "ceremony", "arch", "backdrop", "sweetheart", "linen"].some(term => word.includes(term))))];
  const noteTerms = [...new Set(plan.notes.toLowerCase().split(/[^a-z]+/).filter(word => word.length > 3 && !["would", "like", "with", "that", "this", "want", "have", "some", "about", "event", "please"].includes(word)))].slice(0, 40);
  return products.filter(product => product.active && ((context.includeInquiry && needsRentalInquiry(product)) || (Number.isFinite(product.price) && product.price >= 0 && Number.isSafeInteger(product.stock) && product.stock > 0)) && !dismissed.includes(product.id) && (context.includeSelected || !cart.some(line => line.productId === product.id))).flatMap(product => {
    const inquiry = needsRentalInquiry(product);
    if (inquiry && context.includeInquiry) {
      const preferences = context.preferences;
      if (preferences && (preferences.hiddenProducts.includes(product.id) || preferences.excludedCategories.includes(product.category) || preferences.availableOnly || preferences.maximumUnitPrice !== "")) return [];
    } else if (!allowsRecommendation(product, context.preferences, context.eventDate, hasDate, hasDate ? available(product.id) : undefined)) return [];
    const text = `${product.name} ${product.category} ${product.description}`.toLowerCase();
    const moodTerms = countTerms(text, editMoods[mood].terms);
    let score = moodTerms.length * 3;
    const reasons: string[] = [];
    const noteMatches = noteTerms.filter(term => text.includes(term));
    if (noteMatches.length) { score += Math.min(12, noteMatches.length * 4); reasons.push(`Matches your brief: ${noteMatches.slice(0, 3).join(", ")}.`); }
    if (moodTerms.length) reasons.push(`In keeping with ${editMoods[mood].title.toLowerCase()}.`);
    const focus = plan.focus.find(area => focusTerms[area]?.some(term => text.includes(term)));
    if (focus) { score += 4; reasons.push(`For your ${focus.toLowerCase()}.`); }
    const group = objectGroup(text);
    const companion = group === "tabletop" && chosenGroups.includes("candlelight") ? "candlelight" : group === "candlelight" && chosenGroups.includes("tabletop") ? "tabletop" : group === "display" && chosenGroups.includes("focal") ? "ceremony or backdrop" : group === "focal" && chosenGroups.includes("display") ? "display" : "";
    if (companion) { score += 7; reasons.unshift(`A styling companion to your selected ${companion} pieces.`); }
    if (palette && countTerms(text, paletteTerms[palette] || []).length) { score += 2; reasons.unshift(`Echoes the ${palette} palette in your image.`); }
    if (sourceTerms.some(term => text.includes(term))) { score += 3; reasons.unshift(context.sourceLabel || "Shares details with your chosen gallery."); }
    if (plan.eventType === "Wedding" && /sweetheart|ceremony|arch/.test(text)) { score += 2; reasons.push("A focal-point direction for your wedding."); }
    const guests = Number(plan.guests);
    if (Number.isInteger(guests) && guests > 0 && guests <= 30 && group === "candlelight") { score += 2; reasons.push("An atmospheric direction for an intimate guest count."); }
    if (Number.isInteger(guests) && guests >= 75 && group === "focal") { score += 2; reasons.push("A focal-point direction for a larger gathering."); }
    if (plan.setting !== "Indoor" && /hurricane|lantern|arch|canop/.test(text)) { score += 2; reasons.push("For an open-air direction; venue suitability needs review."); }
    if (/garden|courtyard|terrace/.test(venue.toLowerCase()) && /arch|garden|lantern|floral/.test(text)) { score += 2; reasons.unshift("A garden-inspired direction for the venue you described."); }
    if (/ballroom|hotel|banquet/.test(venue.toLowerCase()) && /crystal|candelabra|gold|linen/.test(text)) { score += 2; reasons.unshift("A formal direction for the venue you described."); }
    if (context.preferences?.preferredCategories.includes(product.category)) { score += 8; reasons.unshift("You asked to see more from this category."); }
    if (!score) return [];
    // The prototype may refine an already-grounded style match, never create
    // stock, override a dismissal/budget or make an unrelated piece eligible.
    let learned: number | null | undefined;
    try { learned = context.learnedSimilarity?.(text); }
    catch { learned = null; /* A failed scorer must leave ordinary styling usable. */ }
    if (typeof learned === "number" && Number.isFinite(learned)) {
      score += Math.max(-1, Math.min(1, learned)) * 1.5;
      if (learned > 0.2) reasons.push("Local description similarity also supports this direction.");
    }
    return [{ product, score, reasons: reasons.slice(0, 2), allReasons: reasons, remaining: hasDate && !inquiry ? available(product.id) : null, className: product.className || "" }];
  }).sort((a, b) => (hasDate ? Number(b.remaining !== null && b.remaining > 0) - Number(a.remaining !== null && a.remaining > 0) : 0) || b.score - a.score || a.product.name.localeCompare(b.product.name)).slice(0, context.limit ?? 6);
}

export function matchGalleryAlbums(albums: GalleryAlbum[], entries: GalleryEntry[], mood: EditMood, palette?: string, sourceId?: string, learnedSimilarity?: (text: string) => number | null, limit = 3) {
  return albums.map((album, index) => {
    const photos = entries.filter(entry => entry.galleryId === album.id && entry.published);
    const text = `${album.title} ${album.category} ${album.description} ${photos.map(photo => `${photo.title} ${photo.note} ${photo.alt}`).join(" ")}`.toLowerCase();
    const moodMatches = countTerms(text, editMoods[mood].terms);
    const paletteMatches = palette ? countTerms(text, paletteTerms[palette] || []) : [];
    const baseScore = moodMatches.length * 3 + paletteMatches.length;
    const similarity = learnedSimilarity?.(text);
    const learned = typeof similarity === "number" && Number.isFinite(similarity);
    // The learned signal is deliberately small. Published visibility and all
    // rental eligibility, prices, availability and quote rules stay untouched.
    const score = baseScore + (learned ? Math.max(-1, Math.min(1, similarity)) * 1.5 : 0);
    const reason = album.id === sourceId ? "Your inspiration collection" : learned ? "Styling rules + experimental browser-trained text similarity" : baseScore ? `A study in ${editMoods[mood].title.toLowerCase()}` : "Another Gardenia perspective";
    return { album, score, reason, moodMatches, paletteMatches, baseScore, metadataText: text, learnedContribution: learned ? Math.max(-1, Math.min(1, similarity)) * 1.5 : 0, className: album.className || "", order: index };
  }).sort((a, b) => b.score - a.score || a.order - b.order).slice(0, limit);
}
