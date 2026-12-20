import type { JSONContent } from "@tiptap/core";
import { orchidPhotos as photos, orchidPhotoList } from "./portfolio-orchid-photos";
import type { GalleryMoment } from "./gallery-portfolio";
import { postSnapshot, type JournalMedia, type JournalPost, type PostContent } from "./journal-types";

export const orchidJournalRelease = "gardenia-portfolio-journal-09";
const p = (text: string): JSONContent => ({ type: "paragraph", content: [{ type: "text", text }] });
const h = (text: string): JSONContent => ({ type: "heading", attrs: { level: 2 }, content: [{ type: "text", text }] });
const image = (photo: GalleryMoment): JSONContent => ({ type: "image", attrs: { src: photo.image, alt: photo.alt, caption: photo.note } });
const doc = (...content: JSONContent[]): JSONContent => ({ type: "doc", content });

function story(id: string, cover: GalleryMoment, content: Omit<PostContent, "cover" | "coverAlt" | "author" | "seoTitle" | "seoDescription">): JournalPost {
  // Publication metadata follows the portfolio series, not the pictured event dates.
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

export const orchidJournalMedia: JournalMedia[] = orchidPhotoList.map((photo, index) => ({
  id: `journal-${photo.id}`, src: photo.image, alt: photo.alt, name: photo.title,
}));

export const orchidJournalPosts: JournalPost[] = [
  story("portfolio-orchids-gold-and-contrast", photos.orchidDining, {
    title: "White orchids, dark linen, a little reflection.",
    slug: "white-orchids-dark-linen-mirrored-gold-tables",
    category: "The art of gathering",
    excerpt: "Cascading orchids, black table linen and mirrored gold surfaces: three portfolio views offer different ways to balance floral softness with a room’s stronger lines.",
    tags: ["Orchids", "White flowers", "Tablescapes", "Black linen", "Gold", "Mirrored tables", "Centerpieces", "Fuchsia", "Reception"],
    content: doc(
      p("White flowers do not need a pale room to feel at home. In this intimate dining setting, cascading orchids are outlined by dark linen, black chairs and patterned walls. The contrast makes each stem legible; low flowers on the tables repeat the lightness without filling every sightline. The photographs collected here are separate portfolio scenes, brought together as design references rather than one event story."),
      h("Let the room supply the contrast"),
      p("The patterned walls already bring movement to the dining room. Keeping the main floral palette white gives the tables a calmer rhythm, while gold chargers add a warm edge. When you save a reference like this, note whether you are responding to the orchids, the dark linen or the intimacy of the room. Those are three different starting points for a conversation."),
      image(photos.goldOrchid),
      h("Give height a grounded companion"),
      p("In another setting, white orchids fall from a tall, fluted gold stand. Small white arrangements, amber votives and glass cylinders bring interest down to the guests’ level. A tall centerpiece needs more than the right silhouette: ask about its footprint, stability, table dimensions and views across the table before settling on a design."),
      image(photos.mirroredTables),
      h("Use reflection with intention"),
      p("Curving mirrored tables offer a different approach. Gold legs and glass candle holders catch the room’s light, while fuchsia orchids interrupt the pale floral palette. The reflective surface is already a strong visual detail; leaving room between vessels helps the arrangement read clearly rather than turning every inch into another focal point."),
      h("Translate the reference into your own room"),
      p("Bring photographs of your venue, table shapes and an approximate guest count to the design conversation. Confirm candle rules, service space and installation requirements with the venue. These photographs show inspiration, not confirmed rental stock, pricing or availability; the studio can discuss which elements suit your setting."),
    ),
  }),
  story("portfolio-flowers-frame-the-moment", photos.industrialAisle, {
    title: "Flowers that frame the moment.",
    slug: "ceremony-aisles-greenery-walls-sweetheart-backdrops",
    category: "Design notes",
    excerpt: "From a suspended ceremony installation to a rose-framed greenery wall and candlelit portrait setting, five photographs explore where a celebration’s focal point can begin.",
    tags: ["Ceremony", "Aisle", "Suspended florals", "Greenery wall", "Backdrops", "Sweetheart table", "Eucalyptus", "Blue roses", "Candlelight", "Wedding portraits"],
    content: doc(
      p("A floral focal point can guide a whole room without covering it. In the opening photograph, a suspended arrangement draws the eye toward the end of a white aisle, while repeated floral stands mark the approach. Exposed structure and broad windows remain part of the composition. This selection brings together separate portfolio scenes, not a single wedding or a package of included pieces."),
      h("Start with the architecture"),
      p("An overhead arrangement belongs in a conversation about the building as much as the flowers. Before pursuing a suspended design, confirm approved attachment points, rigging requirements, installation access and clearances with the venue and qualified installers. A floor-based focal point may be a better fit when overhead installation is not possible."),
      image(photos.greeneryWall),
      h("Leave room for the personal detail"),
      p("The greenery wall uses flowers as a border rather than a solid field. White, blush and brighter pink blooms frame a gold script sign, leaving the center readable. For a personalized backdrop, agree the exact wording, scale and placement before production, and leave enough clear space for photographs and guest circulation."),
      image(photos.brickSweetheart),
      h("Let texture do some of the work"),
      p("A brick wall and warm hanging bulbs give this sweetheart table an atmosphere of its own. Blush flowers and eucalyptus soften the white-draped table without hiding the backdrop. Share the venue’s existing textures and lighting with the studio before deciding what needs to be added."),
      image(photos.blueSweetheart),
      h("Repeat color above and below"),
      p("In a different sweetheart setting, white orchids, blue roses and burgundy blooms appear both along the table and in a canopy above the seat. The repetition connects the two levels. Treat the picture as a palette and composition reference; furniture, flower choices, quantities and installation need individual confirmation."),
      image(photos.candlelitPortrait),
      h("Keep the people at the center"),
      p("The wedding portrait shows white florals, geometric frames and candle cylinders surrounding the couple rather than competing with them. Discuss photo angles, dress clearance, safe movement and venue candle requirements when planning a backdrop. Save the reference that feels closest to your priorities, then describe the feeling or detail you want to carry into your own celebration."),
    ),
  }),
  story("portfolio-burgundy-bouquets-bridal-details", photos.weddingPartyBouquets, {
    title: "Burgundy bouquets, from portrait to detail.",
    slug: "burgundy-white-wedding-bouquets-bridal-details",
    category: "Flowers & foliage",
    excerpt: "Deep red blooms, bright whites and loose greenery connect wedding-party bouquets with a quieter bridal detail photograph, offering a practical way to describe a floral direction.",
    tags: ["Bouquets", "Burgundy", "White flowers", "Bridal details", "Wedding party", "Greenery", "Wedding photography"],
    content: doc(
      p("Burgundy and white create contrast before any other detail is added. In the wedding-party photograph, deep red flowers sit among white blooms and open sprays of greenery. Burgundy dresses repeat the darker tone, while the bride’s white dress picks up the lighter flowers. The palette connects the group, with foliage keeping the bouquet outlines loose."),
      h("Describe the balance, not just the colors"),
      p("Two burgundy-and-white bouquets can feel very different. One might be compact and mostly pale; another might be darker and more open. When saving this reference, note the proportion of dark blooms, the reach of the greenery and how the bouquets look against the clothing. Those details tell the studio more than a color name alone."),
      image(photos.bridalDetails),
      h("Look at the bouquet outside the portrait"),
      p("Beside the bridal shoes, a burgundy-and-white bouquet becomes a study of shape and texture. Green branches extend beyond the flowers, and the stone ledge gives the arrangement a neutral background. A detail photograph can help you explain the movement you like without assuming the whole setting needs to be recreated."),
      h("Plan for the moments in between"),
      p("Ask the studio how the bouquets should be held, transported and kept fresh between photographs and the ceremony. Coordinate delivery and portrait timing with your photographer, and consider the bouquet’s weight and scale as well as its appearance. Flower varieties, seasonal alternatives and any substitutions should be confirmed with the studio rather than inferred from a photograph."),
      h("Bring a clear starting point"),
      p("Save a favorite image and add one sentence about what matters most: the burgundy depth, the white contrast or the loose green outline. Share the number of bouquets and other personal flowers you need. These portfolio views are design inspiration, not a promise of specific varieties, prices or availability."),
    ),
  }),
];
