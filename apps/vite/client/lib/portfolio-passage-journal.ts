import type { JSONContent } from "@tiptap/core";
import { passagePhotos as photos, passagePhotoList } from "./portfolio-passage-photos";
import type { GalleryMoment } from "./gallery-portfolio";
import { postSnapshot, type JournalMedia, type JournalPost, type PostContent } from "./journal-types";

export const passageJournalRelease = "gardenia-portfolio-journal-14";
// Editorial publication metadata; never an inferred wedding or photography date.
const releasedAt = new Date().toISOString();
const p = (text: string): JSONContent => ({ type: "paragraph", content: [{ type: "text", text }] });
const h = (text: string): JSONContent => ({ type: "heading", attrs: { level: 2 }, content: [{ type: "text", text }] });
const image = (photo: GalleryMoment): JSONContent => ({ type: "image", attrs: { src: photo.image, alt: photo.alt, caption: photo.note } });
const doc = (...content: JSONContent[]): JSONContent => ({ type: "doc", content });
function story(id: string, cover: GalleryMoment, content: Omit<PostContent, "cover" | "coverAlt" | "author" | "seoTitle" | "seoDescription">): JournalPost {
  const post: JournalPost = {
    ...content, id, cover: cover.image, coverAlt: cover.alt, author: "Gardenia Studio",
    seoTitle: content.title, seoDescription: content.excerpt,
    status: "published", createdAt: releasedAt, updatedAt: releasedAt,
    publishedAt: releasedAt, scheduledAt: "", published: null, revisions: [],
  };
  post.published = postSnapshot(post);
  return post;
}

export const passageJournalMedia: JournalMedia[] = passagePhotoList.map((photo, index) => ({
  id: `journal-${photo.id}`, src: photo.image, alt: photo.alt, name: photo.title,
}));

export const passageJournalPosts: JournalPost[] = [
  story("portfolio-aisles-architecture-floral-frames", photos.gardenAisle, {
    title: "An aisle with a point of view.",
    slug: "ceremony-aisles-chapel-light-industrial-beams-garden-flowers",
    category: "Design notes",
    excerpt: "Chapel light, exposed beams and a white garden frame: ceremony references that show how architecture and flowers can guide the eye together.",
    tags: ["Ceremony", "Aisle", "Chapel", "Industrial", "Garden wedding", "White flowers", "Floral arch", "Suspended flowers"],
    content: doc(
      p("The ceremony begins visually before anyone reaches the front. Seating, flowers and the shape of the room establish a path. These portfolio photographs offer different ways to think about that approach, from a bright chapel to an industrial interior and a garden framed in white. They are design references, not a claim that every photograph belongs to one celebration."),
      h("See the whole setting first"),
      p("In the wide garden view, white arrangements repeat along a pale path between clear chairs. The surrounding lawn and trees remain visible, while the curved colonnade gives the far end a recognizable silhouette. Before choosing more flowers, notice what the existing architecture already contributes: a line, an opening or a natural focal point."),
      image(photos.gardenVows),
      h("Bring the frame closer"),
      p("The closer ceremony view shows a rectangular white floral arch within the garden’s curved structure. Aisle flowers carry the same pale palette forward. The contrast is in the shapes rather than the colors: straight floral edges against rounded architecture, with the couple held at the center."),
      image(photos.chapel),
      h("Let daylight do some of the work"),
      p("In the chapel, white pews establish a strong rhythm without additional aisle decoration in every row. A light greenery frame sits behind the couple, leaving the windows and bright interior visible. It is a useful reference for a setting where a restrained floral outline can be enough to mark the ceremony space."),
      image(photos.industrial),
      h("Look upward in a darker room"),
      p("The industrial setting has a different balance: dark beams, warm hanging bulbs and a pale runner between raised floral arrangements. Suspended flowers create a focal point above the end of the aisle. That overhead layer is part of the room’s composition, not simply an extra centerpiece."),
      p("For your own ceremony, bring a wide room photograph alongside any floral references. Discuss aisle width, accessible routes, sightlines and venue rules before deciding on arrangement positions. Suspended installations need venue approval and qualified installation planning. These images do not confirm that structures, flowers or rental pieces are available for your date."),
    ),
  }),
  story("portfolio-tables-sage-blush-garden-color", photos.gardenTable, {
    title: "Four tables. Four kinds of atmosphere.",
    slug: "sage-blush-orchids-and-colorful-garden-tables",
    category: "The art of gathering",
    excerpt: "Sage napkins on wood, a purple orchid runner, blush linen and vivid garden flowers: four separate table studies to help you name what you love.",
    tags: ["Tablescape", "Sage", "Blush", "Purple orchids", "Wood tables", "Garden dining", "Pink candles", "Head table"],
    content: doc(
      p("A table’s atmosphere comes from more than its centerpiece. The surface, chairs, place settings and light all change how flowers are seen. These four separate portfolio settings are useful starting points for identifying a direction—not a ready-made package or a promise that the photographed pieces are in inventory."),
      h("Garden color, carried down the table"),
      p("Outdoors, a wooden table holds vivid red and pink flowers, pink taper candles and draped fabric. Patterned plates and textured drinking glasses give each place its own detail. Color runs along the center without covering the entire surface, and transparent chairs keep the surrounding lawn present in the composition."),
      image(photos.sageTable),
      h("Wood grain and a quieter palette"),
      p("The sage setting keeps its flowers and foliage low. A greenery garland connects gold chargers, pale folded napkins and glass candle cylinders, with wooden cross-back chairs repeating the table’s warm material. If this reference appeals to you, consider whether it is the muted color, the visible wood or the low arrangement that matters most."),
      image(photos.blushTable),
      h("Blush linen with a geometric accent"),
      p("In the bright reception room, blush fabric creates a softer field beneath compact purple arrangements. Small geometric frames add structure, while white chairs and low votives keep the table line readable. This is a different way to use purple: a contained accent rather than an all-over effect."),
      image(photos.orchidTable),
      h("An abundant edge for the head table"),
      p("The orchid setting brings flowers forward in a dense runner across the table’s edge. White blooms and purple orchids sit below tall clear cylinders, with ornate gold chairs behind them. Violet event lighting changes the whole scene, so save this reference with a note about whether you prefer the flower palette, the abundance or the lighting."),
      p("A useful inquiry names those choices separately: table material, linen color, floral height and lighting. Guest count, table dimensions and venue candle rules will help refine the design. Confirm furniture, flower selections, installation requirements and pricing with the studio; inspiration photographs are not inventory listings."),
    ),
  }),
  story("portfolio-burgundy-bouquet-cake-details", photos.bouquet, {
    title: "Burgundy petals, from bouquet to cake.",
    slug: "burgundy-blush-bouquet-and-floral-cake-cascade",
    category: "Flowers & foliage",
    excerpt: "A loose bridal bouquet and a floral cake cascade offer two perspectives on deep red flowers, pale petals and long lines of greenery.",
    tags: ["Bridal bouquet", "Cake flowers", "Burgundy", "Blush roses", "Eucalyptus", "Ferns", "Floral details"],
    content: doc(
      p("Deep red flowers can feel rich without filling every part of a design. In these two detail photographs, burgundy sits beside white and blush, while greenery loosens the outline. The photographs are paired as a palette study; they do not establish that the bouquet and cake came from the same event."),
      h("A bouquet with an open outline"),
      p("Pale roses bring light into the bouquet’s burgundy center. Eucalyptus branches and fern fronds reach beyond the main flowers, and the exposed stems extend the shape below the bride’s hands. The result reads differently from a compact round bouquet: its silhouette is part of the design, not just the colors inside it."),
      image(photos.cake),
      h("A diagonal line across white tiers"),
      p("On the cake, deep red roses and pale flowers travel downward across textured white frosting. Long eucalyptus leaves carry the cascade between the tiers. White flowers connect visually with the cake surface while the darker petals give the eye a path to follow."),
      h("Repeat a detail, not necessarily the whole arrangement"),
      p("When collecting references, write down the specific connection you want: a red-and-blush palette, loose greenery or a cascading shape. Those ideas can be discussed independently. A bouquet’s size and weight serve a different purpose from flowers arranged beside a cake, so the two designs do not need identical proportions."),
      p("Cake flowers require coordination with the cake maker. Confirm flower suitability, food-safe separation and handling before any fresh material is placed near edible surfaces. These photographs are inspiration, not instructions for food-safe flower use or confirmation of particular blooms, quantities or availability."),
    ),
  }),
];
