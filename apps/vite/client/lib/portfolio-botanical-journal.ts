import type { JSONContent } from "@tiptap/core";
import { botanicalPhotos as photos, botanicalPhotoList } from "./portfolio-botanical-photos";
import type { GalleryMoment } from "./gallery-portfolio";
import { postSnapshot, type JournalMedia, type JournalPost, type PostContent } from "./journal-types";

export const botanicalJournalRelease = "gardenia-portfolio-journal-05";
const p = (text: string): JSONContent => ({ type: "paragraph", content: [{ type: "text", text }] });
const h = (text: string): JSONContent => ({ type: "heading", attrs: { level: 2 }, content: [{ type: "text", text }] });
const image = (photo: GalleryMoment): JSONContent => ({ type: "image", attrs: { src: photo.image, alt: photo.alt, caption: photo.note } });
const doc = (...content: JSONContent[]): JSONContent => ({ type: "doc", content });

// Match the portfolio's source publication metadata, not the dates of pictured events.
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

export const botanicalJournalMedia: JournalMedia[] = botanicalPhotoList.map((photo, index) => ({
  id: `journal-${photo.id}`, src: photo.image, alt: photo.alt, name: photo.title,
}));

export const botanicalJournalPosts: JournalPost[] = [
  story("portfolio-garden-vows-bridal-flowers", photos.whiteCeremony, {
    title: "White flowers, an open-air kind of romance.",
    slug: "white-flowers-garden-vows-and-bridal-bouquets",
    category: "Planning beautifully",
    excerpt: "An abundant white ceremony arch, a garland-trimmed pergola, and a fern-filled bouquet: three starting points for a garden celebration.",
    tags: ["Weddings", "Garden ceremony", "White flowers", "Ceremony arches", "Pergola", "Bridal bouquet", "Ferns", "Anemones"],
    content: doc(
      p("A garden already has its own lines: the curve of a wall, the shade of a tree, the opening beneath a pergola. Floral design can follow those lines rather than compete with them. These three portfolio photographs are separate inspiration studies, brought together by the relationship between white flowers, fresh foliage, and open space."),
      h("Let the aisle lead the eye"),
      p("In the opening ceremony photograph, abundant white flowers trace the aisle toward a rectangular floral arch. The pale garden architecture becomes a quiet backdrop, while the couple remains clearly visible at the center. The useful idea is the sequence, not simply the quantity of flowers: low arrangements guide the approach, and the taller frame marks the place where the vows happen."),
      image(photos.pergola),
      h("Work with the structure you have"),
      p("The pergola offers a different approach. A purple floral garland and trailing greenery follow its white beams, leaving much of the architecture open to the sky. A hanging chandelier adds a fine silhouette beneath the roof. When collecting ideas for an outdoor setting, photograph the existing structure as well as the flowers you love. Fixing points, wind exposure, venue permissions, and the weather plan all belong in the design conversation before an installation is agreed."),
      image(photos.bouquet),
      h("Bring the garden close"),
      p("The bouquet takes the same conversation to a hand-held scale. Dark-centered white flowers create definition among pale roses and softly layered petals. Long fern fronds and eucalyptus give the outline movement. Save both a close detail and a wider view when describing a bouquet: one shows the flowers and contrasts, while the other explains the shape you are drawn to."),
      h("Turn a photograph into a useful brief"),
      p("Choose the element you want to borrow from each image: an aisle with a clear destination, a light touch on existing architecture, or greenery that extends beyond the bouquet. Add your venue, ceremony timing, and access needs to your inquiry. Portfolio images communicate a direction; flower choices, installation details, availability, and pricing still need confirmation with the studio."),
    ),
  }),
  story("portfolio-roses-three-textures", photos.crimsonRoses, {
    title: "Roses in three different moods.",
    slug: "roses-leaves-and-pampas-three-floral-moods",
    category: "Flowers & foliage",
    excerpt: "Deep crimson petals, blush roses around a lantern, and feathery pampas beside ivory draping show how texture changes the feeling of flowers.",
    tags: ["Roses", "Crimson", "Ivory", "Blush", "Lantern centerpieces", "Eucalyptus", "Pampas", "Floral backdrops"],
    content: doc(
      p("A rose does not set the whole mood by itself. Its color, the leaves beside it, and the surface behind it all change how it reads. These three separate floral studies move from a rich close-up to a softer tabletop and then to a larger, more sculptural frame. The common thread is contrast: rounded petals against something with a different line."),
      h("Crimson and ivory: give color some depth"),
      p("In the opening detail, deep red roses sit among ivory blooms, green leaves, and tiny white flowers. Water droplets reveal the texture of the petals, while the darker leaves give the pale flowers definition. If this is the image you save, describe the balance as well as the colors. A mostly ivory arrangement with a few crimson accents would read differently from a bouquet led by dark red roses."),
      image(photos.lanternRoses),
      h("Blush and foliage: soften a strong silhouette"),
      p("The lantern study places blush and peach roses around dark metalwork. Eucalyptus leaves repeat a rounded shape, and small pink flowers introduce a finer texture near the tabletop. The black lantern gives the arrangement a clear outline without asking the flowers to become taller. For a table brief, consider the view from a seated guest's position, room for place settings, and the visibility of table numbers alongside the decorative composition."),
      image(photos.pampas),
      h("Pampas and roses: leave the middle open"),
      p("The final photograph changes the scale. Tall cream plumes and red floral accents rise on either side of ivory draping, leaving a generous center. The open space is part of the design: the arrangements frame a place rather than filling the whole backdrop. The contrast between feathery plumes and compact rose heads is useful to note, even if a different material is eventually better suited to your venue."),
      h("Save the relationship, not just the recipe"),
      p("A helpful inspiration note might say deep petals against pale blooms, soft flowers around a dark lantern, or airy texture around an open center. Those observations give the studio room to consider the right flowers and materials for your occasion. These photographs are design references, not a confirmed list of rental stock or a promise of particular seasonal stems."),
    ),
  }),
  story("portfolio-candlelit-holiday-tables", photos.holidayTable, {
    title: "A table that follows the candlelight.",
    slug: "ivory-flowers-and-candlelit-holiday-tables",
    category: "The art of gathering",
    excerpt: "Low ivory flowers, tall clear candelabras, and a festive room: a closer look at how repetition brings a long table together.",
    tags: ["Candlelight", "Holiday tables", "Christmas", "Ivory flowers", "Candelabras", "Banquet tables", "Reception styling"],
    content: doc(
      p("A long table can hold many individual settings and still read as one composition. In this wider room view, repeated white flowers and slender candle silhouettes create a line through the space. The decorated trees and garlands give the room its festive character; the tabletop stays comparatively quiet, built from ivory, clear surfaces, and warm light."),
      h("Think in a rhythm, not a row of objects"),
      p("The floral arrangements and candelabras repeat without making every inch equally busy. Low flowers keep the center of the table connected, while taller clear forms draw the eye upward. When gathering inspiration for a long table, save one room-wide photograph as well as the close details. The wider view shows the spacing and overall rhythm that a single centerpiece photograph cannot explain."),
      image(photos.candelabra),
      h("Keep a place for the guest"),
      p("The closer photograph reveals a white place setting in front of ivory flowers, with floating candles and a tall clear candelabra above. The layers sit at different heights, giving the setting depth. In your own brief, include how the table will be used: plated service, shared dishes, or a mixture. Glassware, serving space, and comfortable conversation should be considered before the decorative layout is finalized."),
      h("Let the room carry some of the atmosphere"),
      p("Cream walls, warm architectural details, and seasonal greenery already give this room a strong identity. Repeating a restrained floral palette allows those surroundings to remain part of the picture. A useful planning exercise is to list what the venue provides visually before adding new elements. It may be the wall color, a chandelier, or the shape of the chairs that connects the whole setting."),
      h("Confirm the practical details"),
      p("Ask the venue about open-flame rules, approved candle vessels, clearances, and setup access before choosing a candle-led design. Any alternative lighting should be considered with the studio rather than assumed from a photograph. Share your guest count and table layout in your inquiry so spacing can be discussed in context. The photographed pieces are inspiration; current rental options and quantities are confirmed separately."),
    ),
  }),
  story("portfolio-milestones-framed-in-flowers", photos.proposal, {
    title: "A floral frame for the moments that matter.",
    slug: "floral-frames-proposals-and-cake-table-details",
    category: "Design notes",
    excerpt: "A proposal beneath pale flowers and a white rose cake table explore the same idea: give a meaningful moment a clear place in the room.",
    tags: ["Proposals", "Floral arches", "Blue lighting", "Cake tables", "White roses", "Celebrations", "Focal points"],
    content: doc(
      p("Not every part of a celebration needs the same level of decoration. Sometimes one carefully framed place is enough to make the intention clear. These two photographs show separate occasions and very different scales: a proposal set against a blue-lit wall, and a cake table layered with white flowers. Each concentrates the attention rather than spreading it evenly."),
      h("Give the people the clearest space"),
      p("In the proposal photograph, a pale floral arch curves around the couple, with arrangements and candle cylinders placed to the sides. The blue lighting gives the background its atmosphere, while the flowers remain a softer frame. The open center matters as much as the decorated edges. When discussing a similar direction, start with where people will stand and how they will approach, then consider what belongs around that space."),
      h("Consider the setting in its actual light"),
      p("This image is a reminder that light changes the way flowers and surfaces appear. A location seen in daylight may feel very different after dark. Share the intended time, access route, and venue restrictions with the studio. Steps, weather exposure, lighting permissions, and safe clearances all need a practical plan; a photograph alone cannot confirm that the same arrangement will work elsewhere."),
      image(photos.cake),
      h("Let one detail connect the layers"),
      p("The cake table uses a smaller frame. Pale floral decorations on the tiered cake connect visually to the white roses gathered at the front of the table, while little gold accents warm the ivory linen. The cake remains readable as the focal point. Cake placement, food-safe floral handling, cutting access, and the surrounding arrangement should be coordinated with the cake maker and venue rather than inferred from the image."),
      h("Choose a moment before choosing the pieces"),
      p("An effective starting note is simple: this is the moment we want guests to notice. Save the image that expresses the feeling, then describe whether you are drawn to the pale flowers, the open frame, the light, or the restrained palette. Bring that note into your design inquiry. Portfolio styling does not confirm the availability of an arch, pedestal, table, or individual arrangement; those details belong in a separate conversation with the studio."),
    ),
  }),
];
