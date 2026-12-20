import type { JSONContent } from "@tiptap/core";
import { additionalPortfolioPhotos as photos, additionalPortfolioPhotoList } from "./portfolio-photo-additions";
import type { GalleryMoment } from "./gallery-portfolio";
import { postSnapshot, type JournalMedia, type JournalPost, type PostContent } from "./journal-types";

export const additionalJournalRelease = "gardenia-portfolio-journal-03";
const p = (text: string): JSONContent => ({ type: "paragraph", content: [{ type: "text", text }] });
const h = (text: string): JSONContent => ({ type: "heading", attrs: { level: 2 }, content: [{ type: "text", text }] });
const image = (photo: GalleryMoment): JSONContent => ({ type: "image", attrs: { src: photo.image, alt: photo.alt, caption: photo.note } });
const doc = (...content: JSONContent[]): JSONContent => ({ type: "doc", content });

// These are editorial studies of supplied images, not reports about named
// clients or claims that photographs depict the same event. The date is
// publication metadata for the source collection, not a photographed event date.
function story(id: string, photo: GalleryMoment, content: Omit<PostContent, "cover" | "coverAlt" | "author" | "seoTitle" | "seoDescription">): JournalPost {
  const post: JournalPost = {
    ...content, id, cover: photo.image, coverAlt: photo.alt,
    author: "Gardenia Studio", seoTitle: content.title, seoDescription: content.excerpt,
    status: "published", createdAt: "2026-01-15T12:00:00Z", updatedAt: "2026-01-15T12:00:00Z",
    publishedAt: "2026-01-15T12:00:00Z", scheduledAt: "", published: null, revisions: [],
  };
  post.published = postSnapshot(post);
  return post;
}

export const additionalJournalMedia: JournalMedia[] = additionalPortfolioPhotoList.map((photo, index) => ({
  id: `journal-${photo.id}`, src: photo.image, alt: photo.alt, name: photo.title,
}));

export const additionalJournalPosts: JournalPost[] = [
  story("portfolio-pink-petals-warm-textures", photos.ranunculus, {
    title: "Pink petals, warm brick, and a softer kind of drama.",
    slug: "pink-petals-and-warm-textures",
    category: "Flowers & foliage",
    excerpt: "Look closer at layered ranunculus, bright tulips, and trailing greenery: two floral studies that pair delicate flowers with a strong backdrop.",
    tags: ["Pink", "Ranunculus", "Tulips", "Greenery", "Tablescapes", "Floral details"],
    content: doc(
      p("A floral palette can hold both tenderness and energy. In the detail above, blush and ivory petals sit beside bright pink tulips and coral flowers. Dark foliage and wood give the pale blooms an edge. This photograph and the table study below are separate portfolio references, connected by a balance of soft flowers and strong surroundings."),
      h("Start with texture, then choose an accent"),
      p("The fine layers of the ranunculus invite a closer look, while the tulip offers a simpler, bolder shape. Rather than collecting only a color swatch, notice which forms draw you in: tightly layered petals, a smooth cup, or a stem that reaches beyond the arrangement. Those observations give a florist more useful direction than a request for pink alone."),
      h("Let the setting provide the contrast"),
      image(photos.brickTablescape),
      p("Against exposed brick and dark chairs, a low line of pink flowers feels especially soft. Trailing eucalyptus carries the arrangement beyond its center, while white linen provides a quiet base. The hanging bulbs and taper candles belong to the atmosphere of this particular setting; their effect is worth considering alongside the flowers, not as an afterthought."),
      h("Borrow the relationship, not every detail"),
      p("You might love the trailing leaves without wanting a brick venue, or the pale ranunculus without the vivid coral accent. Save the photograph with a short note about that distinction. Bring your table dimensions and guest layout into the conversation so the design can leave room for place settings, conversation, and service."),
      h("Turn a favorite into a useful brief"),
      p("Explore the Pink Petals, Warm Textures gallery collection and choose the detail you would like to carry forward. In Compass or your design inquiry, describe the palette, shape, and mood separately. Exact flower varieties depend on the studio’s review and seasonal sourcing, and any candles or installed lighting need venue approval. These photographs are inspiration, not a statement of rental stock.")
    ),
  }),
  story("portfolio-white-flowers-room-studies", photos.overheadReception, {
    title: "White flowers, three ways to shape a room.",
    slug: "white-flowers-three-ways-to-shape-a-room",
    category: "Design notes",
    excerpt: "Curved tables, a gold-framed floral backdrop, and orchids against black linen show how one restrained palette can create very different settings.",
    tags: ["White flowers", "Orchids", "Reception", "Gold", "Black linen", "Room layout"],
    content: doc(
      p("White flowers do not prescribe a single mood. Their effect changes with the lines around them: a curved table, a geometric frame, or the dark surface of a dinner setting. These three separate portfolio photographs offer useful ways to think about a reception as a whole rather than choosing arrangements in isolation."),
      h("Design the open space, too"),
      p("Seen from above, curved tables and raised white flowers outline a circular dance floor. The open center is as important as the floral volume. Start a similar conversation with a floor plan, guest count, service routes, and accessibility needs. The photo offers a composition to discuss, not a layout that will automatically fit another venue."),
      h("Give abundance a clear outline"),
      image(photos.ivoryBackdrop),
      p("Gold geometric frames create a firm structure behind an abundant ivory floral table. Cascading orchids soften the edges, and smaller floral gestures extend outward over open grids. A limited palette allows those changes in line and density to become the focus. Ask which part of the image you want to borrow: the gold geometry, the cascade, or the generous concentration of flowers."),
      h("Use darkness to reveal the flower"),
      image(photos.orchidTables),
      p("White orchids feel airy above black linens and tall black vases. Smaller white arrangements keep flowers close to the guests, while gold-edged plates repeat a warm note around each table. The contrast comes from a few repeated materials rather than many competing colors."),
      h("Make the room part of the brief"),
      p("Bring a venue photograph, table sizes, ceiling height, and any installation rules to your design inquiry. Tall arrangements need a discussion about stability and sight lines; a large floral focal point needs an agreed footprint and setup plan. Explore the White Flowers, Room to Gather collection for these references. Specific structures, flowers, quantities, and rental availability are confirmed separately with the studio.")
    ),
  }),
  story("portfolio-greenery-candlelight-ceremony", photos.lakesideParty, {
    title: "A ceremony frame, with people at its heart.",
    slug: "greenery-and-candlelight-ceremony-inspiration",
    category: "Planning beautifully",
    excerpt: "An open lakeside pavilion and a candlelit aisle offer two different starting points for ceremony flowers, sight lines, and the moments between.",
    tags: ["Weddings", "Ceremony", "Greenery", "Candlelight", "Lakeside", "Bouquets"],
    content: doc(
      p("The most useful ceremony inspiration shows more than flowers. It shows where people stand, what remains visible behind them, and how a space feels when it is occupied. These two photographs depict different settings: a wedding party beneath an open pavilion, and a bride framed by a candlelit aisle."),
      h("Keep the view in the picture"),
      p("At the lakeside pavilion, foliage follows the white beams rather than filling the whole opening. The landscape remains visible behind the wedding party. White bouquets and pale blue dresses sit naturally beside green suits and leaves. If openness is what you love, include that word in your brief; it can be more useful than asking for a particular arch shape."),
      h("Frame the aisle without competing with it"),
      image(photos.candlelitBride),
      p("In the indoor setting, tall gold candle stands draw lines above the dark chairs, while low red floral arrangements sit near the aisle. The bride’s gown remains the brightest uninterrupted shape. The contrast offers a different kind of frame: intimate and architectural rather than open to the landscape."),
      h("Plan for the people moving through it"),
      p("Before settling on an aisle design, discuss a clear walking route, seating access, photography positions, and the space a dress or mobility aid may need. Venue approval is essential for candles and any attached greenery. An outdoor setting also needs a weather plan and a review of wind exposure; an inspiration photo cannot establish those conditions."),
      h("Carry a clear direction into the conversation"),
      p("Save the references from the Greenery & Candlelit Vows gallery collection, then explain whether it is the open canopy, the white-and-green palette, or the candle silhouettes that matter to you. Add your date, venue, and ceremony layout in Compass or your design inquiry. The studio can then discuss suitable flowers, structures, and practical requirements without treating the photograph as a confirmed package.")
    ),
  }),
  story("portfolio-color-candlelight-celebrations", photos.redIvoryCenterpiece, {
    title: "A room with contrast: ivory, gold, and a little theater.",
    slug: "color-candlelight-and-celebration-styling",
    category: "The art of gathering",
    excerpt: "A red-accented centerpiece, a candlelit banquet, and a magenta stage explore three ways to give a celebration a distinct focal point.",
    tags: ["Celebrations", "Color", "Gold", "Candlelight", "Centerpieces", "Magenta", "Backdrops"],
    content: doc(
      p("A strong focal point gives the eye somewhere to arrive. It might be a small concentration of red roses, a repeating line of candlelight, or a stage filled with color. These separate portfolio studies explore contrast at three different scales; they are not photographs of one event."),
      h("Let a little color do the work"),
      p("Above, deep red roses punctuate an arrangement of pale flowers and cascading orchids. A gold vase raises the flowers over black linen, while clear chairs keep another large surface from competing with them. If this balance appeals to you, describe the red as an accent rather than asking for a wholly red floral palette."),
      h("Read the room before adding to it"),
      image(photos.festiveBanquet),
      p("In the ornate hall, chandeliers, festive garlands, and decorated trees already provide an abundance of detail. White tables and low ivory flowers create a calmer horizontal line beneath them. Tall candelabras repeat the room’s vertical rhythm. The useful question is not how much more decoration to add, but which parts of the room deserve a quieter neighbor."),
      h("Make a stage feel intentional"),
      image(photos.magentaStage),
      p("Magenta draping, gold steps, and a gold-trimmed loveseat form a very different focal point. Floral accents mark the edges and upper line of the stage, while candleholders add silhouettes in the foreground. Lighting affects every surface here, so share both daylight venue photos and any planned lighting information when discussing saturated colors."),
      h("Choose the emphasis before the objects"),
      p("Explore the Color, Candlelight & Celebration collection and note where you want attention to land: at each table, across the room, or on a central stage. Bring that intention to your design inquiry with a venue plan and guest count. Candle permissions, stage access, structural requirements, installation timing, and rental availability all need a separate review; a portfolio image is a starting point, not a booking.")
    ),
  }),
];
