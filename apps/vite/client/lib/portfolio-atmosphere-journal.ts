import type { JSONContent } from "@tiptap/core";
import { atmospherePhotos as photos, atmospherePhotoList } from "./portfolio-atmosphere-photos";
import type { GalleryMoment } from "./gallery-portfolio";
import { postSnapshot, type JournalMedia, type JournalPost, type PostContent } from "./journal-types";

export const atmosphereJournalRelease = "gardenia-portfolio-journal-10";
const releasedAt = new Date().toISOString();
const p = (text: string): JSONContent => ({ type: "paragraph", content: [{ type: "text", text }] });
const h = (text: string): JSONContent => ({ type: "heading", attrs: { level: 2 }, content: [{ type: "text", text }] });
const image = (photo: GalleryMoment): JSONContent => ({ type: "image", attrs: { src: photo.image, alt: photo.alt, caption: photo.note } });
const doc = (...content: JSONContent[]): JSONContent => ({ type: "doc", content });

function story(id: string, cover: GalleryMoment, content: Omit<PostContent, "cover" | "coverAlt" | "author" | "seoTitle" | "seoDescription">): JournalPost {
  // This is the publication time, never a claim about when an event occurred.
  const post: JournalPost = {
    ...content, id, cover: cover.image, coverAlt: cover.alt,
    author: "Gardenia Studio", seoTitle: content.title, seoDescription: content.excerpt,
    status: "published", createdAt: releasedAt, updatedAt: releasedAt,
    publishedAt: releasedAt, scheduledAt: "", published: null, revisions: [],
  };
  post.published = postSnapshot(post);
  return post;
}

export const atmosphereJournalMedia: JournalMedia[] = atmospherePhotoList.map((photo, index) => ({
  id: `journal-${photo.id}`, src: photo.image, alt: photo.alt, name: photo.title,
}));

export const atmosphereJournalPosts: JournalPost[] = [
  story("portfolio-floral-height-and-candlelight", photos.candlelitBanquet, {
    title: "Flowers above. Candlelight between.",
    slug: "floral-height-pastel-centerpieces-and-candlelight",
    category: "The art of gathering",
    excerpt: "A candlelit banquet, pastel flowers on tall glass and pale blooms beside gold candelabras: three separate settings explore the balance between a striking centerpiece and a welcoming table.",
    tags: ["Candlelight", "Banquet", "Tablescapes", "Pastels", "Centerpieces", "Gold", "Orchids", "Reception"],
    content: doc(
      p("At a long banquet table, low white flowers trace a line between the guests while crystal candelabras carry the light above their heads. It is a useful distinction: some details belong close to the conversation, others shape the room from a distance. These photographs are separate portfolio settings, gathered here to explore that balance rather than describe one celebration."),
      h("Let a long table find its rhythm"),
      p("In the banquet photograph, white flowers repeat beneath the taller glass silhouettes. The room’s ornate walls already supply pattern and warmth; the restrained floral palette gives the table a more continuous line. When looking at a reference like this, notice the intervals between arrangements as well as their size. Those pauses leave space for place settings, service and conversation."),
      image(photos.pastelCenterpiece),
      h("Lift the color, keep the table legible"),
      p("A round table offers a different study. Yellow, blush and lavender blooms sit on a tall clear vase, with green napkins repeating the foliage below. Marquee letters add a separate source of warm light behind the arrangement. The narrow support makes the flowers appear to float, but a photograph cannot confirm sightlines or stability. Both deserve a practical check against your actual table dimensions."),
      image(photos.blushGold),
      h("Give sculptural pieces room to breathe"),
      p("Gold candelabras and tall vases make a stronger outline in the next setting. Pale roses, white blooms and trailing orchids soften those lines, while small floral arrangements bring the palette back to the table. Rather than repeating every object from a reference, identify the relationship you like: soft flowers beside metal, a tall centerpiece above low arrangements, or white blooms against a darker room."),
      h("Bring the room into the conversation"),
      p("Save your preferred photograph alongside the venue layout, table sizes and approximate guest count. Ask about candle permissions, safe clearances, setup access and the space needed for food service. Portfolio pieces are inspiration, not confirmation of rental stock or pricing; Gardenia can discuss how the direction might translate to your setting."),
    ),
  }),
  story("portfolio-floral-frames-personal-details", photos.cakeArch, {
    title: "A frame for the moments that matter.",
    slug: "white-floral-cake-arch-and-personal-wedding-details",
    category: "Design notes",
    excerpt: "A flower-covered cake arch, a quiet bridal photograph, a greenery-lined guestbook and a bouquet portrait reveal how large gestures and small details can share a wedding’s visual language.",
    tags: ["Wedding", "Floral arch", "Cake display", "Chandelier", "Bridal portrait", "Guestbook", "Greenery", "White bouquet"],
    content: doc(
      p("Not every detail needs to be the largest thing in the room. A flower-covered arch can give a cake its own setting; a few trailing stems can make a guestbook table feel considered. These separate wedding photographs move between those scales, from a floral frame to the flowers someone carries."),
      h("Choose what the frame is for"),
      p("A white floral arch surrounds a tiered cake on a black pedestal, with a crystal chandelier hanging above and gold candle stands at either side. The contrast helps separate the cake from the busy room behind it. Before choosing a similar display, consider where guests will stand, how the cake will be accessed and which views the frame should leave open. Confirm dimensions, stability and any suspended fittings with the venue and the people installing them."),
      image(photos.bridalMoment),
      h("Leave room for the person"),
      p("In the bridal photograph, pale flowers fill the foreground but remain softly out of focus. The bride, rather than the installation, holds the picture. It is a useful reminder when planning a photo setting: flowers can provide depth and texture without enclosing every part of the frame. Talk with your photographer about natural light, backgrounds and space to move."),
      image(photos.guestbook),
      h("Make a small welcome easy to use"),
      p("The guestbook table uses greenery and a script name sign to connect a practical task with the surrounding décor. The book and pens still need an obvious place. Leave enough clear surface for writing, check that a guest can approach comfortably and make any instructions easy to read. The most helpful detail may be the one that removes a moment of uncertainty."),
      image(photos.coupleBouquet),
      h("Carry a little contrast"),
      p("Dark-centered white blooms, fern fronds and rounded leaves give the bouquet in this portrait a clear outline against a teal suit and wooden doors. A personal floral detail can connect to a wider palette without becoming a miniature copy of a large installation. Bring the photographs that matter to you, and explain the specific colors, shapes or feelings you want to explore. The pictured designs are references, not guaranteed products or available stock."),
    ),
  }),
  story("portfolio-expressive-rooms-and-color", photos.blueReception, {
    title: "Three rooms. Three ways to set the mood.",
    slug: "blue-linen-industrial-florals-black-gold-gala-inspiration",
    category: "The art of gathering",
    excerpt: "Blue linen and jewel-toned flowers, loose florals beneath industrial beams, and a black-and-gold gala offer distinct starting points for a room with character.",
    tags: ["Blue linen", "Jewel tones", "Reception", "Industrial venue", "Suspended florals", "Black and gold", "Gala", "Feather centerpieces"],
    content: doc(
      p("A reception’s atmosphere starts well beyond the centerpiece. Linen, chairs, architecture and light all influence how flowers read. The three rooms in this portfolio study are separate settings, not a single event story, and each offers a different way to begin a design conversation."),
      h("Let the linen carry the color"),
      p("In a bright room with timber beams, blue tablecloths form the largest field of color. Burgundy and gold napkins create repeated accents, and white chairs keep the long table edges distinct. Raised arrangements and low flowers share the same rich palette. If this is the reference you save, ask whether it is the blue surface, the flower colors or the repetition along the tables that you want to bring into your own plan."),
      image(photos.industrialFlorals),
      h("Work with the room’s structure"),
      p("Exposed beams and metalwork provide a different backdrop for red, coral, pink and white flowers. Loose greenery extends beyond the tall stands, while suspended florals bring the composition overhead. The stems soften the industrial lines without hiding the architecture. Overhead ideas need early discussion about approved attachment points, loads, access and installation time; none of those practical conditions can be confirmed from a photograph."),
      image(photos.blackGoldGala),
      h("Build contrast after dark"),
      p("Black table linen allows gold-framed chairs and white feather centerpieces to stand out in the gala room. Warm light draws attention toward the stage, giving the space a direction beyond the nearest table. A dark setting also changes what guests can comfortably see, so review table lighting, signage, circulation and accessibility alongside the decorative plan."),
      h("Save the relationship, not just the object"),
      p("Use each photograph to name a relationship you like: saturated linen with light chairs, loose flowers against metalwork, or white centerpieces above dark tables. Share that observation with venue photographs, a layout and the practical limits of your event. These images are design inspiration rather than a rental catalogue; request a quote to discuss suitable pieces, pricing and availability."),
    ),
  }),
];
