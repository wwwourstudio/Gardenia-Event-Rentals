import type { JSONContent } from "@tiptap/core";
import { contrastPhotos as photos, contrastPhotoList } from "./portfolio-contrast-photos";
import type { GalleryMoment } from "./gallery-portfolio";
import { postSnapshot, type JournalMedia, type JournalPost, type PostContent } from "./journal-types";

export const contrastJournalRelease = "gardenia-portfolio-journal-13";
// Publication metadata only. No client names, venue or event date is inferred.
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

export const contrastJournalMedia: JournalMedia[] = contrastPhotoList.map((photo, index) => ({
  id: `journal-${photo.id}`, src: photo.image, alt: photo.alt, name: photo.title,
}));

export const contrastJournalPosts: JournalPost[] = [
  story("portfolio-personal-flowers-in-motion", photos.lakeside, {
    title: "Flowers that move with you.",
    slug: "lakeside-portraits-garden-chairs-and-cascading-bouquets",
    category: "Flowers & foliage",
    excerpt: "Dark-centered white flowers by the lake, a garden bouquet against woven texture and a cascade of burgundy roses: three personal approaches to bridal flowers.",
    tags: ["Bridal bouquet", "Wedding portraits", "Anemones", "Ferns", "Lakeside", "Peacock chair", "Burgundy", "Cascading bouquet"],
    content: doc(
      p("A bridal bouquet is seen in motion as much as it is seen close up. It travels with its wearer, rests against a dress and changes shape in a photograph. These three separate portraits offer different ways to think about that relationship, without treating any one image as a complete wedding plan."),
      h("A clear contrast beside the water"),
      p("In the lakeside portrait, dark-centered white flowers sit among eucalyptus and reaching fern fronds. The teal suit gives the pale petals a contrasting background, while the long veil carries a different kind of movement across the frame. The bouquet has an open outline rather than a tightly contained edge."),
      image(photos.peacockBride),
      h("Let the setting share the texture"),
      p("The seated bridal portrait pairs a rounded woven peacock chair with pale flowers and long greenery. Bright pink accents punctuate the bouquet, and foliage beside the chair extends the garden feeling beyond the bride’s hands. Notice how the woven texture stays visible; the flowers complement the setting instead of concealing it."),
      image(photos.burgundyBouquet),
      h("Follow the line of a cascade"),
      p("A third portrait brings a deeper palette: burgundy roses and pink flowers beside a blue suit and white gown. Eucalyptus leaves and trailing ribbons draw the eye downward. If you save this reference, distinguish the color from the shape. You might love the dark flowers, the loose greenery or the long silhouette for different reasons."),
      p("Bring those observations to a design inquiry. Bouquet size, weight, flower choices, ribbon length and how it will be carried deserve their own conversation. These photographs are visual references; flower availability and any furniture or styling requirements need confirmation."),
    ),
  }),
  story("portfolio-white-orchids-room-contrast", photos.whiteReception, {
    title: "White orchids. Three ways to shape a room.",
    slug: "white-orchids-open-floors-dark-linen-and-floral-canopies",
    category: "The art of gathering",
    excerpt: "An open circle of reception tables, orchids above dark linen and a white floral canopy: separate settings that show how the same pale palette can feel entirely different.",
    tags: ["Reception", "White orchids", "Black linen", "Curved tables", "Dance floor", "Head table", "Floral canopy"],
    content: doc(
      p("White flowers do not create just one atmosphere. Their effect changes with the space around them, the table beneath them and the structure supporting them. These three portfolio views are separate design references, connected by abundant white flowers rather than a shared event story."),
      h("Give the center room to breathe"),
      p("Seen from above, curved white tables and raised flowers surround a circular dance floor. Transparent chairs keep the edges visually light, while chandeliers add another layer overhead. The open floor is an active part of the composition: not every surface needs decoration to make the flowers feel generous."),
      image(photos.darkDining),
      h("Let dark linen reveal the petals"),
      p("The dining-room photograph reverses the balance. Black linens, tall black vases and dark leather chairs give cascading white orchids a strong outline. Low white arrangements repeat the flowers near the place settings. Height and intimacy appear together, with the tall stems defining the room and the lower flowers keeping detail close to guests."),
      image(photos.orchidCanopy),
      h("Connect the flowers across a table"),
      p("Above the curved head tables, slender black rectangular supports hold a broad sweep of white orchids. Draped white linen softens the base and clear chairs leave the table shape visible. This reference is particularly useful for discussing the relationship between the floral canopy, seated guests and the room’s architecture."),
      p("Start with a floor plan before translating any of these photographs into an event. Guest circulation, sightlines, table dimensions, support stability and installation access need review. The pictured structures and flowers are inspiration, not a statement of current rental stock or availability."),
    ),
  }),
  story("portfolio-purple-orchids-vivid-color-study", photos.purpleOrchids, {
    title: "A little purple. Or color everywhere.",
    slug: "purple-orchids-pink-napkins-and-vivid-floral-palettes",
    category: "Design notes",
    excerpt: "Purple orchids above a pink-and-gold table, then red roses and blue hydrangeas in a vivid close-up. Two useful starting points for choosing how much color to bring to the table.",
    tags: ["Purple orchids", "Pink napkins", "Gold chargers", "Candlelight", "Red roses", "Blue hydrangeas", "Color palette", "Centerpieces"],
    content: doc(
      p("Choosing a floral palette is not only about choosing colors. It is also about deciding how widely those colors appear. A concentrated accent can change a pale arrangement; a mixture of saturated flowers can make color itself the subject. These two photographs show different approaches."),
      h("Use one strong accent as a thread"),
      p("Purple orchids stand forward from white and pale pink flowers in a tall clear vase. At the table, pink napkins pick up the softer petals, while gold chargers, chairs and candleholders repeat a warmer line. The purple remains distinct because the rest of the palette gives it room."),
      p("When saving this image, note whether it is the orchid color, the elevated silhouette or the relationship between the napkins and flowers that appeals to you. Those are separate decisions, even when they look seamless in the photograph."),
      image(photos.vividFlowers),
      h("Let several colors share the foreground"),
      p("The close-up takes a more saturated route. Red and pink roses, yellow flowers and blue hydrangeas gather around a gold support with loose greenery between them. The flowers offer contrast both in color and in shape: rounded rose petals meet clusters of small hydrangea flowers and finer green stems."),
      p("Use these references to describe a preference, not to lock in a recipe. A design inquiry can explore whether you prefer a pale base with one bold note or a fuller mix of color. Flower selections, table proportions, candle requirements and material availability still need to be confirmed for your setting."),
    ),
  }),
  story("portfolio-motifs-and-floral-backdrops", photos.blackGold, {
    title: "Give the room a focal point.",
    slug: "black-gold-motifs-and-pink-floral-backdrops",
    category: "Planning beautifully",
    excerpt: "A gold motif across a black dance floor and a pink-and-gold backdrop around a wedding embrace: two distinct studies in giving a celebration a visual center.",
    tags: ["Black and gold", "Fleur-de-lis", "Dance floor", "Pink backdrop", "Gold frames", "White flowers", "Sweetheart table", "Wedding portraits"],
    content: doc(
      p("A strong focal point gives the eye somewhere to arrive. It might be a large graphic shape across a floor or a layered backdrop behind a table. These two photographs show separate settings, each using white flowers and repeated metallic details to connect the focal point with the space around it."),
      h("Repeat a motif without filling every surface"),
      p("In the black-and-gold reception, a large gold fleur-de-lis anchors the dance floor. A diamond-shaped backdrop repeats the graphic emphasis above the tables, while gold candleholders and white flowers carry the palette around the room. Dark surfaces leave the motif legible and give the white arrangements a clear edge."),
      image(photos.backdropCouple),
      h("Frame the people, not just the photograph"),
      p("The wedding portrait places an embrace before deep pink panels, gold geometric frames and a white floral table. The backdrop has several layers, but the people remain the center of the image. It is a useful reminder to consider how a setting will look when it is occupied, not only when it is empty."),
      p("Before choosing a backdrop or floor treatment, identify the moment it should support: entering the room, gathering at a table or taking portraits. Then review the width, sightlines and surrounding space. Custom graphics, installation methods, venue permissions and any pictured pieces require a separate discussion; these references do not establish an available package or rental price."),
    ),
  }),
];
