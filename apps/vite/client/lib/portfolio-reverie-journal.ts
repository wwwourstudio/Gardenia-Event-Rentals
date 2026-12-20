import type { JSONContent } from "@tiptap/core";
import { reveriePhotos as photos, reveriePhotoList } from "./portfolio-reverie-photos";
import type { GalleryMoment } from "./gallery-portfolio";
import { postSnapshot, type JournalMedia, type JournalPost, type PostContent } from "./journal-types";

export const reverieJournalRelease = "gardenia-portfolio-journal-12";
// Publication metadata only; no event date, venue or client story is inferred.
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

export const reverieJournalMedia: JournalMedia[] = reveriePhotoList.map((photo, index) => ({
  id: `journal-${photo.id}`, src: photo.image, alt: photo.alt, name: photo.title,
}));

export const reverieJournalPosts: JournalPost[] = [
  story("portfolio-petal-aisles-drapery-bridal-bouquet", photos.aisle, {
    title: "From the aisle to the flowers you carry.",
    slug: "petal-aisles-sheer-drapery-and-bridal-bouquets",
    category: "Design notes",
    excerpt: "Low flowers along a wooden aisle, roses around sheer draping and a loose crimson-and-blush bouquet: three separate references for making a ceremony feel personal.",
    tags: ["Ceremony", "Aisle flowers", "Drapery", "Bridal bouquet", "Purple", "Blush", "Crimson", "Ferns"],
    content: doc(
      p("Ceremony inspiration becomes more useful when you separate the journey from the destination. An aisle arrangement guides the eye, a frame defines the place for the vows, and a bouquet brings the flowers close. These photographs show three different settings and details, not a single event or a ready-made package."),
      h("Let the flowers follow the aisle"),
      p("In the window-lined room, low arrangements trace both sides of a wooden aisle. Purple flowers introduce contrast among white and blush petals, while transparent chairs leave the floral edges visible. The tall windows remain part of the composition. Rather than covering the architecture, the flowers lead toward it."),
      p("If this is the reference you save, note what attracts you: the low placement, the uninterrupted line of flowers or the touches of purple. A practical plan still needs aisle measurements, a clear walking route and the venue’s access requirements."),
      image(photos.drapedFrame),
      h("Use draping to soften a frame"),
      p("The sheer-draped ceremony frame takes another approach. White fabric gathers at the sides, roses and trailing greenery concentrate at the upper corners, and the center stays open. The tiled wall remains visible through the setting. It is an example of defining a focal point without filling every part of it with flowers."),
      image(photos.bridalBouquet),
      h("Carry a little movement"),
      p("The bridal bouquet brings the scale back to a person. Crimson flowers and pale roses form a contrasting center, with eucalyptus and long fern fronds reaching beyond the petals. Its silhouette is part of its character: open and leafy, rather than tightly rounded."),
      p("Bring your preferred image and the reason you chose it to a design inquiry. The aisle, frame and bouquet can be discussed separately before deciding what belongs together. Flower varieties, proportions, installation details and availability need confirmation; these photographs are inspiration, not inventory listings."),
    ),
  }),
  story("portfolio-winter-greenery-and-guests", photos.winterTable, {
    title: "Gold at the table. Warmth in the room.",
    slug: "gold-chargers-winter-greenery-and-candlelit-guests",
    category: "The art of gathering",
    excerpt: "Evergreen textures and gold chargers at a round table, then clear candelabras down a room filled with guests: two perspectives on a welcoming celebration.",
    tags: ["Reception", "Winter greenery", "Gold chargers", "Candlelight", "Holiday tables", "Banquet", "Guests"],
    content: doc(
      p("A table setting needs to work at two distances: up close, where a guest places a glass, and across the room, where repeated shapes create a shared atmosphere. These two photographs offer separate references for both views, connected by pale linen, greenery and warm light."),
      h("Begin with the place setting"),
      p("At the round table, gold chargers create a clear rhythm around white linen. Glass candle cylinders gather in a low ring of evergreen foliage and red berries, with small gold votives nearby. The centerpiece has plenty of texture without relying on a tall floral arrangement."),
      p("When saving this image, distinguish the parts you want to discuss. You might prefer the warm metal, the low greenery or the grouped glass cylinders. Table diameter, guest count and space for dining service will determine how those ideas can translate to your setting."),
      image(photos.banquet),
      h("See the table with people around it"),
      p("The banquet photograph shows guests gathered along a long table, with white flowers and tall clear candelabras repeating into the distance. A decorated Christmas tree and the cream-and-gold room add another layer of warmth. The people give the design its purpose: this is a place for company, not only a still life."),
      h("Make the practical notes part of the inspiration"),
      p("Low flowers and taller candle silhouettes suggest different ways to organize the center of a table, but photographs alone cannot confirm sightlines or safe clearances. Discuss the venue’s candle policy, the width of the table, service space and installation requirements before choosing a layout."),
      p("Save the close table view alongside the room view, and describe what matters in each. Gardenia can discuss a direction from those references; the pictured pieces, flower varieties and exact arrangements are not a promise of rental stock or an available package."),
    ),
  }),
  story("portfolio-white-flowers-texture-height", photos.mirroredOrchids, {
    title: "White flowers, four different silhouettes.",
    slug: "white-flowers-orchids-foliage-and-floral-crowns",
    category: "Flowers & foliage",
    excerpt: "Magenta orchids above mirrored tables, ruffled white petals, falling clear strands and an elevated floral crown reveal how texture and height change a pale palette.",
    tags: ["White flowers", "Orchids", "Peonies", "Eucalyptus", "Magenta", "Mirrored tables", "Floral crown", "Hanging details"],
    content: doc(
      p("A pale floral palette is never only about color. Petal shape, leaf texture, supporting structure and the space between arrangements all change how it reads. These four portfolio photographs are separate studies, from a close view of white flowers and foliage to a floral crown lifted above a table."),
      h("Let one strong color interrupt the pale flowers"),
      p("At the curving mirrored tables, vivid magenta orchids stand out among white, blush and lavender flowers. Tall clear vases lift some of the arrangements while smaller clusters and glass candleholders repeat below. The mirrors and gold edges become part of the composition, reflecting its shapes rather than adding another flower color."),
      image(photos.peonies),
      h("Look closely at the leaves"),
      p("In the close-up, a ruffled white peony and pale roses meet rounded eucalyptus leaves, silver-green foliage and upright flowering stems. The foliage is not simply background: its flatter surfaces and branching outline contrast with the layered petals. For an inquiry, a close image like this can explain texture more clearly than a wide room photograph."),
      image(photos.crystalFlowers),
      h("Follow the falling lines"),
      p("White orchids and ruffled flowers gather around hanging clear strands in the next detail. The strands introduce long vertical lines among the petals and leaves. If that falling movement is what appeals to you, name it explicitly; a photograph cannot establish the material, dimensions or installation method by itself."),
      image(photos.crown),
      h("Give height a structure"),
      p("The wider floral-crown view reveals slender gold supports beneath a ring of ivory flowers. Clear strands fall from its perimeter, with the table and draped room visible below. It is useful to save both a detail and a wider view: one records the texture, the other shows how the structure relates to the space around it."),
      p("Choose the quality you want to carry forward—magenta contrast, silver-green foliage, falling lines or elevated flowers—rather than treating the photographs as a fixed shopping list. Any proposed structure, flower selection and placement needs a separate conversation about the venue, safe installation and available options."),
    ),
  }),
];
