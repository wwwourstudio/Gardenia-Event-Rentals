import type { JSONContent } from "@tiptap/core";
import { framesPhotos as photos, framesPhotoList } from "./portfolio-frames-photos";
import type { GalleryMoment } from "./gallery-portfolio";
import { postSnapshot, type JournalMedia, type JournalPost, type PostContent } from "./journal-types";

export const framesJournalRelease = "gardenia-portfolio-journal-07";
const p = (text: string): JSONContent => ({ type: "paragraph", content: [{ type: "text", text }] });
const h = (text: string): JSONContent => ({ type: "heading", attrs: { level: 2 }, content: [{ type: "text", text }] });
const image = (photo: GalleryMoment): JSONContent => ({ type: "image", attrs: { src: photo.image, alt: photo.alt, caption: photo.note } });
const doc = (...content: JSONContent[]): JSONContent => ({ type: "doc", content });

function story(id: string, cover: GalleryMoment, content: Omit<PostContent, "cover" | "coverAlt" | "author" | "seoTitle" | "seoDescription">): JournalPost {
  // Continue the portfolio's source-publication metadata, not an event date.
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

export const framesJournalMedia: JournalMedia[] = framesPhotoList.map((photo, index) => ({
  id: `journal-${photo.id}`, src: photo.image, alt: photo.alt, name: photo.title,
}));

export const framesJournalPosts: JournalPost[] = [
  story("portfolio-arches-open-skies", photos.gardenArch, {
    title: "An arch, a pergola, a place for vows.",
    slug: "ceremony-arches-white-flowers-purple-pergola-blush-vows",
    category: "Planning beautifully",
    excerpt: "Abundant white flowers, a purple-trimmed pergola, and a blush ceremony arch offer three different ways to frame the moment without losing sight of the setting.",
    tags: ["Weddings", "Ceremony", "White flowers", "Floral arch", "Purple", "Blush", "Pergola", "Greenery"],
    content: doc(
      p("A ceremony frame gives guests somewhere to look, but it also has to belong to the space around it. These three separate portfolio settings explore that balance: a dense white floral arch, purple flowers following an existing pergola, and a rounded blush arch photographed during a ceremony. They are design references, not views of a single event."),
      h("Give abundant flowers some contrast"),
      p("In the opening photograph, the white arch stands against glossy green magnolia foliage. Its full outline is easy to read, while the black-draped table beneath it creates a second, quieter shape. If you love this image, decide whether the attraction is the abundance, the white-and-green palette, or the strong silhouette. A clear preference is more useful than a request to copy every detail."),
      image(photos.pergola),
      h("Let the architecture do some of the work"),
      p("Purple flowers and trailing greenery follow the horizontal beam of a white pergola, then fall down its sides. The structure stays visible instead of disappearing behind flowers. This is a different kind of frame: the venue provides the shape, and the flowers make its lines feel softer. Before planning anything similar, ask the venue which attachment points and installation methods it permits."),
      image(photos.vows),
      h("Look at the frame with people in it"),
      p("The blush ceremony photograph shows why a floral arch should be considered at human scale. The couple stands at its center, with the wedding party extending to either side. Pale flowers connect visually with the blush dresses, while the open middle keeps attention on the vows. When reviewing an arch, consider the view from guest seats and space for the officiant as well as the photograph from the aisle."),
      h("Turn the reference into a useful inquiry"),
      p("Bring your venue photographs, ceremony location, approximate guest count, and favorite feature from each image into your design inquiry. Outdoor structures need a weather plan and venue-approved installation. Flowers, frames, delivery, and setup must all be confirmed with the studio; these portfolio photographs do not establish rental stock or availability."),
    ),
  }),
  story("portfolio-people-among-flowers", photos.newlyweds, {
    title: "Leave room for the people.",
    slug: "wedding-aisles-pavilion-greenery-and-people-first-design",
    category: "The art of gathering",
    excerpt: "A white floral aisle and a greenery-trimmed pavilion show how a setting can frame a celebration while keeping its people at the center.",
    tags: ["Weddings", "Wedding party", "White flowers", "Aisle", "Greenery", "Pavilion", "Pale blue"],
    content: doc(
      p("A beautifully arranged room is only part of a wedding story. The setting also needs room for walking, standing together, exchanging a glance, and moving into the next moment. These photographs show two different celebrations, connected by an idea worth keeping: flowers should support the people in the picture, not compete with them."),
      h("Read the aisle as a route, not just a photograph"),
      p("In the overhead aisle view, white arrangements and scattered petals sit around a couple walking hand in hand. Clear chairs make the surrounding space feel light. The flowers create a rhythm without visually closing in on the couple. When planning your own aisle, share its dimensions and discuss comfortable passage, accessible guest seating, and any restrictions on petals with your venue."),
      image(photos.weddingParty),
      h("Keep the middle open"),
      p("In the pavilion photograph, loose green branches follow the upper beams and sides. The center remains open around the wedding party. Pale blue dresses, green suits, and white bouquets supply much of the color; the overhead foliage connects those details to the architecture rather than adding another competing focal point."),
      h("Describe what should feel effortless"),
      p("A useful brief might ask for a clearly defined ceremony space, an uncluttered center, and room for a group photograph. Those requests leave space for a design suited to your venue rather than a literal reconstruction of someone else’s celebration. Tell the studio about the size of your wedding party and how the space will be used before and after the ceremony."),
      h("Keep the plan practical"),
      p("Collect your favorite references in Inspiration and bring the parts you love into Compass or a design inquiry. Confirm the layout with your venue and photographer, including sightlines, access, and any overhead attachment restrictions. These images are inspiration; arrangements and installation details need an individual design conversation."),
    ),
  }),
  story("portfolio-golden-tables-candlelight", photos.banquet, {
    title: "Gold is a thread, not the whole story.",
    slug: "golden-tables-lantern-flowers-and-black-gold-ballrooms",
    category: "Design notes",
    excerpt: "From blush banquet flowers to a rose-filled lantern table and a black-and-gold ballroom, warm metal connects three very different reception looks.",
    tags: ["Celebrations", "Reception", "Tablescapes", "Gold", "Blush", "Lantern", "Candlelight", "Black", "Ballroom"],
    content: doc(
      p("Gold can be a quiet connecting line rather than the main subject of a reception. In these separate portfolio photographs, it appears in tall vases, lantern frames, chargers, candleholders, and room-scale accents. What changes from table to table is the company it keeps: pale flowers, saturated roses, or black linen."),
      h("Repeat the metal, vary the shapes"),
      p("The banquet photograph brings together gold candelabras, slim vases, chargers, and Chiavari chairs. White and blush flowers soften the repeated metal, while clear cylinders introduce another kind of vertical line near the tabletop. When using this as a reference, notice both the elevated arrangements and the lower flowers. The relationship between heights is as important as the color."),
      image(photos.lantern),
      h("Let color gather around a simple frame"),
      p("The lantern table is much more saturated. Red and orange roses gather near pale hydrangeas beneath a gold lantern, with glowing dark votives nearby. A tall table-number holder adds a separate vertical line. This photograph is useful for describing warm color and layered texture, but it is also a reminder to consider the practical table plan: guests still need readable numbers, room for glassware, and clear sightlines."),
      image(photos.ballroom),
      h("Step back to the room"),
      p("The elevated ballroom view shows a stronger contrast. Black linens anchor the tables while white flowers, gold details, and crystal chandeliers carry the eye around the room. The table arrangements and larger floral installations are visible together. Before finalizing a centerpiece, ask how it relates to the dance floor, the main focal point, and the lighting already in the venue."),
      h("Bring three choices into the conversation"),
      p("Choose the palette, the detail you want repeated, and the height relationship you prefer. Share those choices alongside your table layout and venue photographs. Candle policies, installation access, and any floral or rental selections must be confirmed separately. A portfolio photograph is not a product list, price, or availability check."),
    ),
  }),
  story("portfolio-statement-flowers-stages", photos.crystalCanopy, {
    title: "A focal point, near and far.",
    slug: "white-rose-crystal-details-and-magenta-draped-stages",
    category: "Flowers & foliage",
    excerpt: "A white rose crown with falling bead strands and a magenta-draped stage reveal two scales of statement design: the detail and the room.",
    tags: ["Florals & details", "Celebrations", "White roses", "Crystal", "Beads", "Draping", "Magenta", "Stage", "Sweetheart seating"],
    content: doc(
      p("Some design ideas begin with a close-up: a petal edge, a fine gold line, a strand catching the light. Others begin with the whole room. These two separate portfolio images offer both perspectives, from a white floral crown with cascading clear beads to a celebration stage framed by magenta-lit draping."),
      h("Read texture before scale"),
      p("The floral close-up layers white roses and pale blossoms around a rounded gold frame. Long clear bead strands fall from the flowers, adding a finer texture beneath the full floral shape. Because the photograph is close, it is best used to describe materials, softness, and movement rather than to estimate the installation’s dimensions."),
      image(photos.magentaStage),
      h("Let the wide view establish the hierarchy"),
      p("The stage photograph has a different starting point. Sweeping fabric and vivid magenta lighting frame an ornate silver-toned loveseat, while white steps lead toward it. Flowers trace the upper edge and foreground. The large fabric shape establishes the composition; the smaller flowers and candleholders add layers once the overall view is understood."),
      h("Separate lighting from the material palette"),
      p("Colored lighting can change how fabric, metal, and white flowers look in photographs. If it is the magenta atmosphere you love, say so explicitly rather than assuming a fabric swatch will create the same effect. Share your venue’s lighting information and discuss the appearance in daylight and evening conditions before choosing materials."),
      h("Make the statement fit the setting"),
      p("A focal point still needs room for access, seating, and safe installation. Bring venue dimensions and reference images to the studio, and ask which parts of the idea can be adapted to the space. Any frame, draping, lighting, flowers, or installation shown here is inspiration only until the studio and venue confirm the proposed design and quote."),
    ),
  }),
];
