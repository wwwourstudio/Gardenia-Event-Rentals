import { editorial } from "./gardenia-editorial";
import { gardeniaBrand } from "./gardenia-brand";
import { postSnapshot, type JournalPost, type JournalMedia } from "./journal-types";
import type { JSONContent } from "@tiptap/core";

const p = (text: string): JSONContent => ({ type: "paragraph", content: [{ type: "text", text }] });
const h = (text: string): JSONContent => ({ type: "heading", attrs: { level: 2 }, content: [{ type: "text", text }] });
const quote = (text: string): JSONContent => ({ type: "blockquote", content: [p(text)] });
const doc = (...content: JSONContent[]): JSONContent => ({ type: "doc", content });

export const initialJournalMedia: JournalMedia[] = [
  { id: "dinner", src: editorial.dinner, alt: "An intimate Gardenia reception table dressed for dinner", name: "An evening at the table" },
  { id: "bouquet", src: editorial.bouquet, alt: "An original Gardenia bridal bouquet", name: "Flowers, gathered" },
  { id: "ceremony", src: editorial.ceremony, alt: "A Gardenia ceremony setting with floral details", name: "The ceremony" },
  { id: "ballroom", src: editorial.ballroom, alt: "A Gardenia ballroom reception", name: "A room transformed" },
  { id: "table", src: gardeniaBrand.tablescape, alt: "A richly layered Gardenia tablescape", name: "Layers of celebration" },
  { id: "candle", src: gardeniaBrand.candelabra, alt: "A decorative Gardenia candelabra", name: "Candlelight study" },
];

function seed(id: string, title: string, slug: string, category: string, excerpt: string, media: number, content: JSONContent, date: string, draft = false): JournalPost {
  const post: JournalPost = { id, title, slug, category, excerpt, content, cover: initialJournalMedia[media].src, coverAlt: initialJournalMedia[media].alt, tags: [], author: "Gardenia Studio", seoTitle: "", seoDescription: "", status: draft ? "draft" : "published", createdAt: date, updatedAt: date, publishedAt: draft ? "" : date, scheduledAt: "", published: null, revisions: [] };
  if (!draft) post.published = postSnapshot(post);
  return post;
}
export const initialJournalPosts: JournalPost[] = [
  seed("the-table", "The table is where the evening begins.", "the-table-is-where-the-evening-begins", "The art of gathering", "On candlelight, quiet layers, and making a place for the people you love.", 0, doc(
    p("Before the first toast, before dinner is served, a table offers a small invitation: settle in, stay awhile. Its beauty is not only in the flowers or the glassware, but in the care with which everything has been brought together."),
    h("Begin with the feeling"), p("An intimate supper asks something different of a room than a sweeping reception. Think first about how you want guests to feel. Warm and enclosed? Airy and unhurried? Let that feeling guide your palette, the height of your flowers, and the space between each setting."),
    quote("A beautiful table leaves room for the most important detail: the people around it."),
    h("Build in quiet layers"), p("Start with the foundation: linen with a pleasing texture, then glass that catches the light. Add a floral gesture rather than filling every surface. Repetition brings rhythm; a little variation keeps the setting personal."),
    h("Let the light soften"), p("Candleholders can bring warmth and a sense of movement to a tablescape. Ask your venue about open-flame restrictions before choosing candles, and leave practical room for service, water glasses, and conversation."),
    p("Gather the details you love in Inspiration, then explore the rental collection. Dimensions, quantities, and venue suitability deserve a final conversation with the studio.")
  ), "2026-01-12T12:00:00Z"),
  seed("floral-language", "A softer kind of statement.", "a-softer-kind-of-statement", "Flowers & foliage", "Flowers that feel gathered, not arranged. A study in movement and restraint.", 1, doc(
    p("There is a particular beauty to a stem that leans away from the rest. It makes an arrangement feel alive: not perfectly symmetrical, but perfectly at ease."),
    h("Make room for movement"), p("When collecting floral inspiration, notice the spaces between the flowers as much as the flowers themselves. A trailing stem, an open silhouette, or a branch reaching above the table can give a setting its character."),
    h("Think beyond a single bloom"), p("Begin with color, texture, and shape rather than an exact flower list. Seasonal availability can change a floral proposal; sharing the feeling you love gives the studio room to suggest a thoughtful alternative."),
    quote("Let the flowers carry the emotion, without asking every stem to make a statement."),
    h("Bring a point of reference"), p("A bouquet, a garden path, even the light in a room can become a useful starting point. Save a few meaningful references and tell the studio what draws you to them. The why is often more revealing than the photograph.")
  ), "2026-01-08T12:00:00Z"),
  seed("venue-questions", "Before you fall in love with the room.", "questions-to-ask-your-venue", "Planning beautifully", "The practical venue questions that make space for a more beautiful celebration.", 2, doc(
    p("A beautiful setting begins well before installation day. A few clear conversations with your venue can help the creative details come together with far less uncertainty."),
    h("Understand the space"), p("Ask for a floor plan, usable room dimensions, and the venue’s preferred guest layout. Doorways, ceiling heights, and access routes matter when considering larger rental pieces."),
    h("Ask about the unseen details"), p("Confirm loading access, setup and collection windows, lift access, and who will be on site. Ask about power, open flames, attachment restrictions, and any insurance requirements."),
    h("Have an outdoor alternative"), p("Wind, weather, and ground conditions can affect an outdoor installation. Discuss a backup location with your venue and confirm which pieces are suitable with the studio."),
    h("Keep one shared brief"), p("Bring your date, guest count, venue notes, and rental shortlist together in the Planning Desk. An organized starting point leaves more time for the details that make your celebration feel like you.")
  ), "2026-01-04T12:00:00Z"),
  seed("sculptural-details", "A little structure. A lasting impression.", "the-art-of-the-focal-point", "Design notes", "Framing a ceremony, a welcome, or a moment worth remembering.", 3, doc(
    p("Not every corner needs decoration. A single considered focal point can give a room its rhythm and draw people naturally toward the moments that matter."),
    h("Choose your moment"), p("A ceremony, a sweetheart setting, and a welcome display each serve a different purpose. Choose the moment you most want to frame before adding more elements to the room."),
    h("Think in proportion"), p("Consider a piece in relation to its surroundings: ceiling height, sight lines, flowers, and the people standing beside it. Inspiration photographs suggest a direction, but measurements make it practical."),
    quote("Restraint is not the absence of detail. It is knowing which detail deserves the room."),
    p("Explore arches, pedestals, and decorative walls in the rental collection, then review dimensions and installation requirements with the studio.")
  ), "2026-01-01T12:00:00Z"),
  seed("draft-evening", "When the garden becomes the dining room", "when-the-garden-becomes-the-dining-room", "Design notes", "An open-air celebration, shaped by the setting.", 4, doc(h("An evening under open skies"), p("Begin your story here. Consider the atmosphere, the natural textures, and the practical details that let an outdoor gathering feel effortless.")), "2026-01-13T12:00:00Z", true),
];
