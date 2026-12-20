import type { JSONContent } from "@tiptap/core";
import { expressionPhotos as photos, expressionPhotoList } from "./portfolio-expression-photos";
import type { GalleryMoment } from "./gallery-portfolio";
import { postSnapshot, type JournalMedia, type JournalPost, type PostContent } from "./journal-types";

export const expressionJournalRelease = "gardenia-portfolio-journal-11";
// Publication time only; these photographs do not establish an event date.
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

export const expressionJournalMedia: JournalMedia[] = expressionPhotoList.map((photo, index) => ({
  id: `journal-${photo.id}`, src: photo.image, alt: photo.alt, name: photo.title,
}));

export const expressionJournalPosts: JournalPost[] = [
  story("portfolio-flowers-and-written-words", photos.soulSign, {
    title: "Flowers with something to say.",
    slug: "flowers-written-words-ranunculus-and-rose-details",
    category: "Flowers & foliage",
    excerpt: "A wooden love-note sign, layered ranunculus and richly colored roses: a closer look at the flowers and personal details that give a setting its voice.",
    tags: ["Floral details", "Signage", "Ranunculus", "Red roses", "Pink", "Ivory", "Greenery", "Wedding inspiration"],
    content: doc(
      p("A few words can become a focal point when flowers give them a setting. In the wooden-sign photograph, white script remains prominent against a dark surface, while pink, coral and white flowers gather around the edges. The appeal lies in the balance: the message stays legible, and the flowers make the object feel part of the celebration rather than an afterthought."),
      h("Give the words a little breathing room"),
      p("When choosing inspiration for a welcome sign or personal quotation, begin with where people will stand to read it. Keep the most important lettering clear, then consider how an arrangement might guide the eye toward it. Here, the flowers are concentrated along the left and lower edges. Their uneven outline softens the rectangular sign without covering its central message."),
      image(photos.ranunculus),
      h("Look closer at the texture"),
      p("The close view reveals what the wider photograph cannot: tightly layered ranunculus petals, rounded white flowers, airy coral stems and the long curve of a pink tulip. Large and small blooms contribute different rhythms. If this direction appeals to you, save both the full sign and the close-up; one describes the overall composition, while the other records the texture you want to discuss."),
      image(photos.redIvory),
      h("Let a darker color hold the center"),
      p("A separate floral detail pairs crimson roses with ivory flowers and green leaves. Small white blossoms break up the larger shapes, while droplets catch the light on petals and foliage. The dark red brings depth without requiring every flower to share the same shade. It is a useful reference for discussing contrast, not a fixed recipe for varieties or quantities."),
      image(photos.roseBouquet),
      h("Choose movement as well as color"),
      p("The vivid rose bouquet takes a looser approach. Fine greenery reaches beyond red and pink roses, changing the outline from a compact mass into something more open. Before adding another reference to your plan, name what you want to keep: the crimson center, the pink accents, the airy greenery or the flower-framed words. That distinction makes an inquiry more useful than a folder of unrelated images."),
      p("These are portfolio references, not a promise of specific flowers or rental pieces. Bring your preferred photographs, intended sign wording and display location to Gardenia so the practical details and available options can be discussed together."),
    ),
  }),
  story("portfolio-white-sweetheart-settings", photos.whiteSweetheart, {
    title: "A place for two, framed in white.",
    slug: "white-floral-sweetheart-table-and-ivory-settee",
    category: "Design notes",
    excerpt: "A mirrored-front sweetheart platform and an ivory settee beneath a floral canopy offer two different ways to make a place for two feel distinct from the room around it.",
    tags: ["Sweetheart table", "White flowers", "Mirrors", "Backdrop", "Settee", "Drapery", "Floral canopy", "Wedding"],
    content: doc(
      p("A sweetheart setting can be defined by clean lines or by layers of ornament. These two separate portfolio photographs share white flowers and a central place for two, but they use very different visual structures. One outlines the scene with dark-framed panels and a mirrored platform; the other builds around a carved ivory seat, gathered drapery and flowers overhead."),
      h("Let the outline do some of the work"),
      p("In the table setting, dark borders make three pale backdrop panels easy to read. White flowers trace the top edges, continue along the table and gather at the front of the platform. Transparent chairs and glass candle cylinders introduce another kind of lightness. The result comes from the relationship between solid surfaces, clear objects and soft flowers—not simply from using more blooms."),
      h("Follow the flowers from high to low"),
      p("Notice that the floral line does not stop at the tabletop. Flowers return near the base, connecting the elevated setting to the floor in front of it. Mirrored panels add reflections below. If you like this composition, discuss the complete footprint rather than only the backdrop width: chairs, table legs, glassware and floor-level flowers all need room."),
      image(photos.ivorySettee),
      h("Change the seat, change the feeling"),
      p("The ivory settee offers a more sculptural center. Its carved frame and tufting already carry detail, so the surrounding scene works at a larger scale: a canopy of white flowers, hanging bead strands and a broad curtain backdrop. Teal light enters from the sides, showing how the same pale palette can feel very different under event lighting."),
      h("Bring the practical questions into the picture"),
      p("Before choosing between a table and a lounge-style seat, consider how you expect to use the area. Will a meal be served there? How will people approach for photographs? Ask about access, seat dimensions, backdrop support, safe clearances and venue permissions. A photograph cannot confirm any of those conditions for your room."),
      p("Save the image that best expresses your direction, then add your venue dimensions and intended use to a design inquiry. The pictured furniture, platform, flowers and lighting are inspiration rather than confirmation of stock, pricing or a reserved setup."),
    ),
  }),
  story("portfolio-table-texture-celebration-color", photos.turquoiseBanquet, {
    title: "Color across the room. Texture at the table.",
    slug: "turquoise-tables-rustic-greenery-and-lavender-flowers",
    category: "The art of gathering",
    excerpt: "Turquoise banquet linen, a timber-room table, pastel flowers on glass and lavender blooms on gold: four separate settings explore color, texture and floral height.",
    tags: ["Reception", "Turquoise", "Tablescapes", "Greenery", "Pastels", "Glass vases", "Lavender", "Gold stands", "Balloons"],
    content: doc(
      p("Color reads differently from across a room than it does from a seat at the table. In the turquoise reception photograph, long bands of blue linen establish the palette immediately. Burgundy and gold napkins repeat down the tables, while white chairs and raised flowers create a second rhythm above them. The room feels connected because the details recur, not because every object is identical."),
      h("Start with the largest surface"),
      p("For a strong palette, look first at the linen, flooring, walls and daylight. A tablecloth covers much more space than a napkin or a bloom. Here, turquoise becomes the foundation, leaving the flowers and smaller textiles to provide contrast. Save the room view if you like the overall effect, and note which colors you would keep rather than assuming the complete combination is necessary."),
      image(photos.rusticTable),
      h("Bring the focus closer to the guests"),
      p("The timber-room photograph shifts the emphasis to texture. Pale linen, bronze-toned chargers and folded white napkins sit around a low ring of greenery and glass candle cylinders. Warm beams and string lights already supply atmosphere overhead. This is a separate setting, useful for comparing a quieter tabletop approach with the bolder linen in the opening image."),
      image(photos.glassVases),
      h("Repeat a palette at different heights"),
      p("At a wooden head table, tall clear vases and lower arrangements carry yellow, blush and lavender flowers. Gold chairs and candlesticks add a repeated metallic note. The variation in height gives the arrangement a layered outline, but actual guest sightlines, vase stability and service space still need to be checked against the table and venue."),
      image(photos.lavenderStands),
      h("Carry the idea beyond the table"),
      p("Lavender orchids, blush roses and blue flowers on open gold stands move the same discussion of height into a freestanding display. Purple and silver balloons provide a different kind of volume alongside the flowers. Rather than treating it as an extension of the other photographed events, use it as another reference for how color and scale might frame a focal area."),
      p("Choose one room-level image and one detail image for your plan, then add the venue layout, guest count and table sizes. Gardenia can discuss how those ideas might translate to your celebration; portfolio photos do not confirm rental availability, rates, flower varieties or a completed venue safety check."),
    ),
  }),
];
