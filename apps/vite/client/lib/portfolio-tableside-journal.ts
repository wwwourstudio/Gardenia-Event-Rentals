import type { JSONContent } from "@tiptap/core";
import { tablesidePhotos as photos, tablesidePhotoList } from "./portfolio-tableside-photos";
import type { GalleryMoment } from "./gallery-portfolio";
import { postSnapshot, type JournalMedia, type JournalPost, type PostContent } from "./journal-types";

export const tablesideJournalRelease = "gardenia-portfolio-journal-08";
const p = (text: string): JSONContent => ({ type: "paragraph", content: [{ type: "text", text }] });
const h = (text: string): JSONContent => ({ type: "heading", attrs: { level: 2 }, content: [{ type: "text", text }] });
const image = (photo: GalleryMoment): JSONContent => ({ type: "image", attrs: { src: photo.image, alt: photo.alt, caption: photo.note } });
const doc = (...content: JSONContent[]): JSONContent => ({ type: "doc", content });

function story(id: string, cover: GalleryMoment, content: Omit<PostContent, "cover" | "coverAlt" | "author" | "seoTitle" | "seoDescription">): JournalPost {
  // Source publication metadata follows the existing portfolio; not an event date.
  const publishedAt = "2026-01-15T12:00:00Z";
  const post: JournalPost = {
    ...content, id, cover: cover.image, coverAlt: cover.alt,
    author: "Gardenia Studio", seoTitle: content.title, seoDescription: content.excerpt,
    status: "published", createdAt: publishedAt, updatedAt: publishedAt,
    publishedAt, scheduledAt: "", published: null, revisions: [],
  };
  post.published = postSnapshot(post);
  return post;
}

export const tablesideJournalMedia: JournalMedia[] = tablesidePhotoList.map((photo, index) => ({
  id: `journal-${photo.id}`, src: photo.image, alt: photo.alt, name: photo.title,
}));

export const tablesideJournalPosts: JournalPost[] = [
  story("portfolio-woodland-sage-tables", photos.woodland, {
    title: "Woodland texture, a little gold, a trace of sage.",
    slug: "woodland-tables-sage-napkins-gold-details",
    category: "The art of gathering",
    excerpt: "Driftwood, amber glass, sage napkins and a greenery-trimmed cake: four portfolio photographs offer practical starting points for a naturally layered table.",
    tags: ["Tablescapes", "Woodland", "Rustic", "Sage", "Gold", "Lanterns", "Driftwood", "Cake", "Greenery", "Place settings"],
    content: doc(
      p("A table can feel connected to its surroundings without matching every surface. In the opening photograph, sculptural pale driftwood sits among amber goblets, green pears and a gold candelabra beneath the trees. The wood brings irregular shapes; the repeated glass and plates give the setting order. The photographs in this story are separate portfolio views, gathered for their shared approach to texture and color rather than presented as one event."),
      h("Choose a texture to lead"),
      p("Here, the driftwood is the most expressive element. Other details work around it: pale plates, warm glass and small green accents. If you are drawn to the setting, identify whether it is the woodland atmosphere, the unusual centerpiece or the amber-and-green palette that matters most. Taking one strong idea into a design conversation leaves room to adapt it to your venue."),
      image(photos.lanternTable),
      h("Change the scale for a round table"),
      p("The round reception table uses a different arrangement: a gold lantern, a small ring of greenery and amber votives surrounded by sage napkins. Its central composition stays compact, while the gold chargers repeat around the perimeter. Before choosing a centerpiece, consider the table size, the space needed for service and how easily guests will see one another across it."),
      image(photos.placeSetting),
      h("Let the smallest detail carry the color"),
      p("On the wooden table, one folded sage napkin is enough to introduce a soft green note. A rope-edged gold charger and cut-glass stemware add definition without another large arrangement. This is a useful reference when you want a layered place setting but prefer flowers to remain elsewhere in the room."),
      image(photos.cake),
      h("Repeat the idea, not every object"),
      p("A white tiered cake with a light trail of greenery offers another expression of the wood-and-leaf pairing. Its wooden stand relates to the table beneath it, while the icing stays visible. Any flowers or foliage near a cake should be agreed with the baker, including food-safe placement and protection from direct contact."),
      h("Bring the references into your plan"),
      p("Save the images you like and note the feature you want to explore: sage linen, amber glass, a lantern centerpiece or natural wood. Share table dimensions, guest count and venue candle rules with the studio. These images are inspiration, not an inventory list; materials, quantities, installation and availability need separate confirmation."),
    ),
  }),
  story("portfolio-flowers-held-close", photos.bouquet, {
    title: "Flowers for the moments held close.",
    slug: "white-bridal-bouquet-purple-head-table-red-rose-details",
    category: "Flowers & foliage",
    excerpt: "A white bridal bouquet, a purple floral table garland and a red-rose centerpiece explore three different ways to bring flowers close to the people in the frame.",
    tags: ["Weddings", "Bouquet", "White roses", "Hydrangeas", "Purple", "Eucalyptus", "Red rose", "Head table", "Centerpieces"],
    content: doc(
      p("The white bouquet in the opening portrait sits between the couple, close enough to become part of the embrace. Rounded roses and hydrangeas create a soft shape, with green stems left visible beneath. It is a reminder that floral design is experienced at human scale, not only as a room-wide impression. These three photographs show different settings and palettes, not a single wedding story."),
      h("Consider how the bouquet will be held"),
      p("Shape and proportion matter alongside color. In this portrait, the bouquet is full but its outline remains clear against the couple’s clothes. When discussing a bouquet, bring a photograph of your outfit and describe whether you prefer a rounded, loose or trailing shape. Ask about comfortable handling and the practicalities of carrying it through the day rather than judging by a close-up alone."),
      image(photos.headTable),
      h("Follow the line of the table"),
      p("Purple flowers and eucalyptus stretch along a pale-draped head table, then fall toward the floor. Tall glass candle cylinders provide a vertical counterpoint, with whitewashed brick behind them. The long floral line draws attention across the seated group rather than to one central vase. For a similar direction, consider the seated view, clearance for chairs and whether the trailing sections will meet a walkway."),
      image(photos.centerpiece),
      h("Give one color a clear role"),
      p("The low arrangement takes a more concentrated approach. A red rose provides the strongest color against pale hydrangeas, a blush rose and green foliage in a textured square vase. A small arrangement can still make a distinct statement when the contrast is deliberate. You do not need to repeat every bloom from the bouquet to create a thoughtful relationship between floral pieces."),
      h("Make your inquiry specific"),
      p("Choose a favorite silhouette, a color relationship and the places where flowers matter most to you. Add your ceremony and reception locations, approximate quantities and any venue restrictions. Flower varieties, vessel choices and candle arrangements should be discussed with the studio; a photograph cannot establish seasonal supply, price or rental availability."),
    ),
  }),
  story("portfolio-sweetheart-floral-canopies", photos.blushSeat, {
    title: "A seat, a canopy, a moment for two.",
    slug: "sweetheart-seats-blush-flowers-blue-roses-ivory-canopies",
    category: "Design notes",
    excerpt: "Blush flowers around a scalloped loveseat, blue roses with white orchids, and an ivory floral canopy offer three distinct approaches to a sweetheart focal point.",
    tags: ["Sweetheart table", "Loveseat", "Floral canopy", "Blush", "Blue roses", "Burgundy", "White orchids", "Ivory", "Draping", "Backdrops"],
    content: doc(
      p("A sweetheart setting brings several decisions into one small area: seating, flowers, backdrop and light. These three separate portfolio scenes show how changing just a few of those elements changes the whole impression. Start with the feature you want people to notice, then let the surrounding details support it rather than compete."),
      h("Keep the seat in the composition"),
      p("In the opening image, a scalloped ivory loveseat remains visible behind abundant white and pink flowers. Taller arrangements stand to either side, while blue-lit draping creates a cooler background. The pale seat gives the eye somewhere to rest between the floral layers. When reviewing a reference, look at the balance with people seated as well as the arrangement on its own."),
      image(photos.blueSweetheart),
      h("Connect the table with the canopy"),
      p("Blue roses and burgundy flowers appear among white orchids both above and below the ornate white loveseat. Repeated color ties the canopy to the sweetheart table, while cascading orchids soften its edges. The repetition does the connecting work; every flower does not need to be identical. Consider the full view from the room before concentrating on individual stems."),
      image(photos.ivoryCanopy),
      h("Use texture when the palette is quiet"),
      p("The ivory setting relies less on flower color and more on layers: tufted upholstery, an ornate seat frame, pale blooms, hanging bead strands and gold-toned draping. Cool accent light changes how those surfaces read. If you are drawn to a neutral reference, name the texture you like as well as the color, and share images of the venue under its event lighting."),
      h("Plan the space around the picture"),
      p("Allow room for entering and leaving the seat, table service and photographs. Ask the venue about attachment points, lighting, clearances and installation access before settling on an overhead design. Bring the favorite image, your venue measurements and the features you want to keep into a design inquiry. The studio must confirm structures, seating, flowers and setup; these portfolio scenes do not promise stock or availability."),
    ),
  }),
];
