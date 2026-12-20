import type { JSONContent } from "@tiptap/core";
import { gatheringPhotos as photos, gatheringPhotoList } from "./portfolio-gathering-photos";
import type { GalleryMoment } from "./gallery-portfolio";
import { postSnapshot, type JournalMedia, type JournalPost, type PostContent } from "./journal-types";

export const gatheringJournalRelease = "gardenia-portfolio-journal-04";
const p = (text: string): JSONContent => ({ type: "paragraph", content: [{ type: "text", text }] });
const h = (text: string): JSONContent => ({ type: "heading", attrs: { level: 2 }, content: [{ type: "text", text }] });
const image = (photo: GalleryMoment): JSONContent => ({ type: "image", attrs: { src: photo.image, alt: photo.alt, caption: photo.note } });
const doc = (...content: JSONContent[]): JSONContent => ({ type: "doc", content });

// Publication metadata follows the existing portfolio release convention;
// it is not an event date. These are image-led design notes, not client reports.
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

export const gatheringJournalMedia: JournalMedia[] = gatheringPhotoList.map((photo, index) => ({
  id: `journal-${photo.id}`, src: photo.image, alt: photo.alt, name: photo.title,
}));

export const gatheringJournalPosts: JournalPost[] = [
  story("portfolio-sweetheart-moments", photos.newlyweds, {
    title: "A little room for the two of you.",
    slug: "a-little-room-for-two-sweetheart-table-notes",
    category: "The art of gathering",
    excerpt: "From a quiet toast at a wooden table to a flower-framed stage, sweetheart styling begins with space for the people it celebrates.",
    tags: ["Weddings", "Sweetheart tables", "Amber glass", "Floral backdrops", "Gold", "Reception inspiration"],
    content: doc(
      p("A sweetheart setting has a simple job: give two people somewhere to be together within a larger celebration. The opening photograph gives that moment a generous frame of flowers and gold arches. The separate table study below takes a quieter approach. In both, the clearest part of the composition belongs to the couple."),
      image(photos.sweetheartToast),
      h("Leave the center open"),
      p("In this table study, warm wood, dark plates, and amber goblets make a foreground for a shared toast. Before thinking about the tallest arrangement, imagine using the table. There should be somewhere comfortable to set a glass, share a plate, and lean toward one another. A low floral accent or flowers placed to either side can bring the palette close without filling every inch. When saving an inspiration image, note the open space as carefully as the decorative details."),
      h("Let a few materials do the work"),
      p("Here, the grain of the wood and the color of the glass provide much of the atmosphere. The dark plates add definition without introducing another strong color. This is a useful starting point for a design conversation: choose the surface, one metal or glass accent, and the kind of flowers you love, rather than treating each element as a separate decision."),
      h("A larger frame can still feel personal"),
      p("Return to the opening wedding photograph for a more expansive approach. Gold arches, pale flowers, and blush-lit draping form a backdrop behind the newlyweds. The repeated curves provide structure, while the open floor leaves the couple visually distinct. It is another way to give a personal moment a clear place within the room, without needing the table itself to carry every decorative element."),
      h("Bring the feeling into your brief"),
      p("Save the photograph that feels closest to your celebration and add one sentence explaining why: the warm tabletop, the soft backdrop, or the space around the couple. Include your venue layout and any access requirements in your inquiry so the design can be considered in context. These images are inspiration; they do not confirm that a particular table, seat, or backdrop is available to rent."),
    ),
  }),
  story("portfolio-gold-bloom-color-studies", photos.orchids, {
    title: "One golden thread, four floral directions.",
    slug: "one-golden-thread-four-floral-directions",
    category: "Flowers & foliage",
    excerpt: "White orchids, amber and crimson blooms, a jewel-toned garden table, and vivid turquoise linen: four ways to build a floral palette around warm accents.",
    tags: ["Orchids", "Gold", "Color palettes", "Turquoise", "Jewel tones", "Centerpieces", "Floral details"],
    content: doc(
      p("Warm metallic accents can connect a design without dictating its mood. These four portfolio photographs are separate studies, not one event. Each balances flowers with a different surface, backdrop, or linen, showing how much the surrounding materials change the way a palette feels."),
      h("White orchids: follow the line"),
      p("In the opening image, white orchids cascade from a slender gold pedestal. Smaller white arrangements and glass candle vessels gather below. The contrast is about scale and movement rather than many competing colors. When collecting orchid inspiration, look at where the stems fall and how the arrangement relates to the people seated beneath it."),
      image(photos.autumnFlorals),
      h("Amber and crimson: let the backdrop help"),
      p("Orange, yellow, and deep red flowers rise from a sculptural gold vase against dark draping. Trailing greenery loosens the outline. The dark background gives the brighter blooms a clear edge, while the ivory table keeps the lower half of the setting quieter. A color reference becomes more useful when it includes the room around the flowers, not only a tightly cropped bloom."),
      image(photos.gardenTable),
      h("Jewel tones: bring the detail down to the table"),
      p("A low arrangement takes a different approach outdoors. Rich pink and red flowers sit near peach roses, patterned floral plates, textured pink glasses, and a pink runner. Here, the interest is close enough to discover while seated. The repeated pink tones connect otherwise varied patterns and textures, making this a helpful reference for anyone drawn to layered, colorful place settings."),
      image(photos.turquoiseReception),
      h("Turquoise: let the linen lead"),
      p("In this reception study, turquoise linens establish the strongest color. White flowers, red accents, and blue blooms sit above open gold stands, with matching low flowers along the tables. White chairs give the vivid palette a lighter edge. It is a reminder that the floral arrangement does not have to be the only source of color in a room."),
      h("Choose a direction, not a shopping list"),
      p("For your brief, name the relationship you like most: pale flowers with warm metal, saturated petals against a dark backdrop, or colorful linen with a lighter floral canopy. Share the photographs as references and ask which flowers, proportions, and rental options suit your setting. Exact stems, finishes, and quantities need a separate conversation and confirmation."),
    ),
  }),
  story("portfolio-ivory-two-table-stories", photos.ballroomTable, {
    title: "White flowers, two ways to gather.",
    slug: "white-flowers-two-ways-to-gather",
    category: "Design notes",
    excerpt: "A candlelit ballroom table and a greenery-filled reception show how height, linen, and seating can give white flowers two very different expressions.",
    tags: ["Receptions", "White flowers", "Candlelight", "Greenery", "Cross-back chairs", "Black linen", "Tablescapes"],
    content: doc(
      p("White flowers are a starting point, not a complete style. In these two separate reception photographs, a pale floral palette sits within very different surroundings. One follows the length of an ornate ballroom table; the other creates a canopy of greenery above black linens and wooden chairs. The difference comes from proportion, texture, and the spaces left between the flowers."),
      h("A long, low line of flowers"),
      p("The ballroom photograph opens with ivory flowers running along the center of a long table. Tall glass candelabras introduce a finer, more vertical rhythm above them. Upholstered oval-back chairs and the cream-and-gold architecture repeat the soft palette, so the table reads as part of the room rather than an object placed inside it."),
      p("If this direction appeals to you, collect a wider photograph of your venue as well as close-up flower references. The height of the room, the shape of the chairs, and the light from the walls all affect the composition. Candle arrangements also need to be discussed with the venue, including its rules for flames and protective vessels."),
      image(photos.foliageReception),
      h("An open frame with room to breathe"),
      p("The second setting places airy white flowers and trailing foliage on open gold stands. Black linens make the pale blooms more pronounced, while wooden cross-back chairs bring warmth below. The tall arrangements are balanced by smaller flowers closer to the table, creating more than one level of detail."),
      p("An elevated arrangement is not automatically the right choice for every table. Ask how its scale, support, and position would work with your table size, guests’ sightlines, and service needs. An inspiration photograph can establish a feeling, but those practical decisions belong to the plan for your actual room."),
      h("Describe the contrast you love"),
      p("You might prefer the continuous floral line of the ballroom, the trailing greenery of the second setting, or simply the contrast between dark linen and pale petals. Naming that preference is more useful than asking to recreate every object. Add your expected guest count and venue details to a design inquiry; furniture, flowers, and quantities can then be discussed without assuming that anything pictured is current inventory."),
    ),
  }),
  story("portfolio-sweetheart-floral-seats", photos.chandelierStage, {
    title: "A seat, a frame, a little floral theatre.",
    slug: "sweetheart-seats-and-floral-scenes",
    category: "Planning beautifully",
    excerpt: "A crystal-lit stage and a flower-framed settee offer two approaches to a sweetheart focal point, with useful questions to bring into your design brief.",
    tags: ["Sweetheart seating", "Floral stages", "Backdrops", "Draping", "Chandeliers", "Ivory", "Peach"],
    content: doc(
      p("A beautiful seat becomes a focal point through what surrounds it. These two separate portfolio settings use pale upholstery, generous flowers, and a soft backdrop, but their proportions create different moods. One feels architectural and expansive; the other gathers its detail close to the seat."),
      h("Build a frame before adding detail"),
      p("In the opening photograph, a crystal chandelier hangs above a gold-trimmed ivory loveseat. Repeated gold arches and blush draping form the larger structure. Flowers trace the upper frame and gather around the seat, while a lower floral arrangement softens the front edge. The eye has a clear center even though there are many layers."),
      p("If you love this approach, begin your conversation with the available wall, ceiling height, and floor area. Any overhead installation or stage needs venue approval and an appropriate professional plan. A photograph is useful for discussing the visual direction; it is not a specification for rigging, lighting, or construction."),
      image(photos.shellSettee),
      h("Or gather the garden close"),
      p("The shell-back settee offers a more intimate study. Ivory and peach flowers gather in front and to both sides, with foliage and pillar candles adding variation. Sheer curtains and window light provide a quieter background, letting the curved silhouette of the seat remain visible."),
      p("This is a useful reference if you are drawn to flowers that feel abundant without a strong architectural frame. Notice how the flower heights vary rather than forming a single straight border. The arrangement can be discussed as a balance of open space, low blooms, and taller side accents instead of a requirement to match each stem."),
      h("Plan for the way the space will be used"),
      p("Bring the seating location, nearby doors, access routes, and photography plans into the brief. Ask how people will reach the seat and where flowers or candles can sit without obstructing movement. If a specific silhouette or finish matters to you, point it out explicitly and request confirmation of suitable options. The photographs illustrate design ideas, not a promise of rental availability."),
    ),
  }),
];
