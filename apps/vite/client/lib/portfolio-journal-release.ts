import type { JSONContent } from "@tiptap/core";
import { portfolioPhotos, portfolioReleasePhotos } from "./portfolio-photo-release";
import { postSnapshot, type JournalMedia, type JournalPost, type PostContent } from "./journal-types";
import type { GalleryMoment } from "./gallery-portfolio";

export const portfolioJournalRelease = "gardenia-portfolio-journal-02";
const p = (text: string): JSONContent => ({ type: "paragraph", content: [{ type: "text", text }] });
const h = (text: string): JSONContent => ({ type: "heading", attrs: { level: 2 }, content: [{ type: "text", text }] });
const image = (photo: GalleryMoment): JSONContent => ({ type: "image", attrs: { src: photo.image, alt: photo.alt, caption: photo.note } });
const doc = (...content: JSONContent[]): JSONContent => ({ type: "doc", content });

// Publication metadata is a source release date, never an asserted event date.
function story(id: string, photo: GalleryMoment, content: Omit<PostContent, "cover" | "coverAlt" | "author" | "seoTitle" | "seoDescription">): JournalPost {
  const post: JournalPost = {
    ...content,
    id,
    cover: photo.image,
    coverAlt: photo.alt,
    author: "Gardenia Studio",
    seoTitle: content.title,
    seoDescription: content.excerpt,
    status: "published",
    createdAt: "2026-01-15T12:00:00Z",
    updatedAt: "2026-01-15T12:00:00Z",
    publishedAt: "2026-01-15T12:00:00Z",
    scheduledAt: "",
    published: null,
    revisions: [],
  };
  post.published = postSnapshot(post);
  return post;
}

export const portfolioJournalMedia: JournalMedia[] = portfolioReleasePhotos.map((photo, index) => ({
  id: `journal-${photo.id}`, src: photo.image, alt: photo.alt, name: photo.title,
}));

export const portfolioJournalPosts: JournalPost[] = [
  story("portfolio-ivory-gold-candlelight", portfolioPhotos.banquet, {
    title: "Ivory, gold, and the art of a welcoming table.",
    slug: "ivory-gold-and-candlelight-table-studies",
    category: "The art of gathering",
    excerpt: "Four portfolio details to borrow thoughtfully: generous white flowers, golden silhouettes, lantern gardens, and room for conversation.",
    tags: ["Tablescapes", "Ivory", "Gold", "Candlelight"],
    content: doc(
      p("A welcoming table is built from relationships: flowers against linen, a metallic edge beside a soft petal, and the space left for people. These separate photographs from the Gardenia portfolio explore a shared vocabulary of ivory, gold, and warm light."),
      h("Let the room set the scale"),
      p("In the chandelier-lit hall above, long white tables and low flowers sit beneath ornate architecture. The room already offers height and detail; a continuous line of pale flowers gives the eye somewhere calm to rest. Before choosing centerpieces, look at what your venue already brings to the celebration."),
      h("Lift the flowers, not the visual clutter"),
      image(portfolioPhotos.centerpiece),
      p("A slender gold vase gives ivory roses and hydrangeas a lifted silhouette. Lower candleholders repeat its finish without repeating its height. If this is the feeling you love, share the photograph alongside your table dimensions and guest layout so the studio can discuss proportions and sight lines."),
      h("Make a small detail feel gathered"),
      image(portfolioPhotos.lantern),
      p("The lantern takes a different approach: greenery and delicate white flowers sit inside an architectural frame. Its open shape leaves little pockets of space around the leaves. Notice how the nearby amber votives and gold chargers make the composition feel connected without every element matching exactly."),
      h("Repeat one warm note"),
      image(portfolioPhotos.reception),
      p("Gold chargers, ivory napkins, and a tall candelabra create a clear rhythm across this reception table. Rather than borrowing every object from an image, choose the relationship that draws you in: warm metal with pale linen, a tall silhouette above low flowers, or an inviting glow."),
      h("Bring the feeling into your brief"),
      p("Save a favorite photograph in the gallery and note what you like about it. Include your venue, table sizes, guest count, and any candle restrictions in your design inquiry. Portfolio styling is inspiration, not a guarantee that the pictured pieces are available; rental quantities and installation requirements need a separate review.")
    ),
  }),
  story("portfolio-white-flowers-wedding-moments", portfolioPhotos.staircase, {
    title: "White flowers, from the welcome to the last step.",
    slug: "white-flowers-wedding-details-and-moments",
    category: "Flowers & foliage",
    excerpt: "A staircase, a lakeside bouquet, and a floral welcome: three ways a restrained palette can still feel deeply personal.",
    tags: ["Weddings", "White flowers", "Greenery", "Ceremony"],
    content: doc(
      p("White flowers can be quiet in color and generous in expression. These photographs show distinct moments and settings, brought together here as a study in shape, movement, and the way flowers frame people."),
      h("Follow the architecture"),
      p("An abundant sweep of white flowers follows the curved staircase above. The contrast between the pale blooms and the dark railing makes the curve legible from across the room, while the newlyweds remain at the heart of the photograph. A feature like this begins with the architecture, not a freestanding arrangement."),
      p("For any staircase installation, discuss attachment permissions, safe handrail access, clear walking space, and installation time with both the venue and the studio. An inspiration image is a starting point, not an installation plan."),
      h("Leave room for the landscape"),
      image(portfolioPhotos.lakeside),
      p("Beside the water, a white and green bouquet sits naturally against a lace dress and a green suit. Overhead foliage echoes the bouquet without enclosing the view. The useful detail to carry into a brief might be that openness: a floral gesture that belongs to its surroundings rather than hiding them."),
      h("Give the welcome its own moment"),
      image(portfolioPhotos.welcome),
      p("A band of white flowers softens the strong outline of a dark welcome sign. Behind it, a ceremony lawn and white seating continue the palette. An entrance can offer a small preview of the celebration without needing to reproduce the whole ceremony design."),
      h("Connect the details with intention"),
      p("Choose a few references and describe the part of each that matters: the staircase’s sweep, the bouquet’s loose greenery, or the contrast of the welcome sign. Bring those notes into Compass or a design inquiry alongside your date and venue. Exact flowers, structures, and rental availability are confirmed separately with the studio.")
    ),
  }),
  story("portfolio-color-finishing-touches", portfolioPhotos.pedestals, {
    title: "A little color. A memorable finishing touch.",
    slug: "color-florals-and-the-finishing-touch",
    category: "Design notes",
    excerpt: "Sculptural floral pedestals and two very different cake details show how color can draw the eye without taking over the room.",
    tags: ["Color", "Floral details", "Cake styling", "Pedestals"],
    content: doc(
      p("Color does not have to appear everywhere to give a celebration its character. A concentrated floral moment can be enough. These separate portfolio studies look at three ways to place that emphasis: a backdrop, a cascade, and a close-up flourish."),
      h("Give flowers a little structure"),
      p("Staggered gold pedestals lift purple, blue, and blush flowers against a marble-patterned backdrop. The spaces between the stands matter as much as the arrangements: they give each cluster its own outline. Purple lighting adds another layer, so consider how a proposed palette will look under your venue’s actual lighting."),
      h("Let a cascade become the focal point"),
      image(portfolioPhotos.marbleCake),
      p("Blue-gray marbled tiers and gold accents form a textured background for a generous cascade of white flowers. A few deep red roses interrupt the pale palette. The lesson is one of proportion: a strong accent can remain a small part of the whole composition."),
      h("Try contrast at a smaller scale"),
      image(portfolioPhotos.berryCake),
      p("Against pale, lightly finished cake tiers, burgundy roses, bright pink petals, and purple tulips feel particularly vivid. This close-up is a reminder to collect the details as well as the wide room views when gathering inspiration."),
      h("Keep beauty and practicality in the same conversation"),
      p("Cake photographs here are styling references, not a cake-ordering service or evidence that any particular bloom is suitable for food contact. Any real floral cake decoration should be coordinated with the baker and florist, including food-safe materials and barriers."),
      p("Save the color relationships you love, then describe them in your design inquiry. Pedestal sizes, placement, stability, flower choices, and available rental pieces should be reviewed for your actual venue and event rather than assumed from a photograph.")
    ),
  }),
];
