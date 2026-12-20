import type { JSONContent } from "@tiptap/core";
import { ceremonyPhotos as photos, ceremonyPhotoList } from "./portfolio-ceremony-photos";
import type { GalleryMoment } from "./gallery-portfolio";
import { postSnapshot, type JournalMedia, type JournalPost, type PostContent } from "./journal-types";

export const ceremonyJournalRelease = "gardenia-portfolio-journal-06";
const p = (text: string): JSONContent => ({ type: "paragraph", content: [{ type: "text", text }] });
const h = (text: string): JSONContent => ({ type: "heading", attrs: { level: 2 }, content: [{ type: "text", text }] });
const image = (photo: GalleryMoment): JSONContent => ({ type: "image", attrs: { src: photo.image, alt: photo.alt, caption: photo.note } });
const doc = (...content: JSONContent[]): JSONContent => ({ type: "doc", content });

// Source publication metadata follows the existing portfolio release; these
// are design notes, not claims about the dates or identities of pictured events.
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

export const ceremonyJournalMedia: JournalMedia[] = ceremonyPhotoList.map((photo, index) => ({
  id: `journal-${photo.id}`, src: photo.image, alt: photo.alt, name: photo.title,
}));

export const ceremonyJournalPosts: JournalPost[] = [
  story("portfolio-ceremony-arrivals", photos.whiteAisle, {
    title: "The aisle begins with a welcome.",
    slug: "ceremony-aisles-pampas-white-flowers-and-welcome-signs",
    category: "Planning beautifully",
    excerpt: "White flowers and crystal, a pampas-lined approach, and a floral welcome sign offer three different starting points for a ceremony entrance.",
    tags: ["Weddings", "Ceremony", "Aisle flowers", "White flowers", "Pampas", "Welcome sign", "Chandeliers"],
    content: doc(
      p("A ceremony entrance is more than a backdrop at the far end of the aisle. It is the sequence guests encounter: the welcome, the route to their seats, and the place where attention finally settles. These portfolio photographs show separate settings, connected by a useful design question: how can flowers make that sequence feel clear and personal?"),
      h("Give white flowers a clear outline"),
      p("In the opening garden view, white flowers sit on dark plinths beneath hanging crystal chandeliers. Clear chairs allow the green lawn to remain visible. The contrast gives the arrangements definition, while the repeated heights establish a rhythm along the aisle. Borrow the relationship between dark supports, pale flowers, and open space rather than assuming the whole installation will suit every venue."),
      image(photos.pampasAisle),
      h("Let texture change the approach"),
      p("The pampas setting tells a softer story. Cream and pink plumes rise beside a patterned rug, with rows of white folding chairs beyond. The rug marks a threshold; the plumes bring movement without needing a continuous line of flowers. When sharing this photograph, specify whether you love the feathery texture, the warm color, or the layered entrance. Those are different requests, and each can lead to a different design."),
      image(photos.welcome),
      h("Carry one detail back to the welcome"),
      p("A dark welcome sign wrapped with white flowers repeats the strongest contrast of the garden aisle at a smaller scale. It is a useful reminder that an entrance can feel connected without repeating every arrangement. Keep sign lettering readable and confirm the position with the venue so it helps guests find their way rather than narrowing an accessible route."),
      h("Bring the practical questions into your brief"),
      p("Save your preferred image in Inspiration, then add venue photographs, ceremony timing, and guest access needs to your inquiry. Chandeliers require approved rigging; rugs, plinths, and tall arrangements need suitable surfaces and secure placement. Outdoor settings also need a weather plan. These photographs are inspiration, not inventory or a promise of availability; the studio must confirm the design, installation, and quote."),
    ),
  }),
  story("portfolio-canopy-sweetheart-frames", photos.sweetheartStage, {
    title: "A place for two, beautifully framed.",
    slug: "coral-gold-sweetheart-settings-and-floral-canopies",
    category: "Design notes",
    excerpt: "Coral fabric, white roses, golden geometry, and an ivory floral canopy reveal two different approaches to a celebration’s focal point.",
    tags: ["Celebrations", "Sweetheart table", "Coral", "Gold", "White roses", "Floral canopy", "Draping", "Backdrops"],
    content: doc(
      p("A sweetheart setting works at two distances. From across the room, it needs a clear silhouette. Up close, it should still feel like a comfortable place for people, not simply a display. The coral-and-gold setting shown here balances both: white roses outline the backdrop, geometric frames break up the fabric, and a curved loveseat gives the composition a human scale."),
      h("Start with the wide view"),
      p("The wider photograph shows why repetition matters. Gold frames create a measured pattern across the coral draping, while white rose columns soften their edges. The seat stays at the center of that rhythm. Before choosing individual decorative pieces, consider the full width of your setting and how much of the room it will occupy. A reference image is most useful alongside a photograph of the actual wall or stage."),
      image(photos.sweetheartDetail),
      h("Then look at what sits close"),
      p("The closer view brings the curved gold seat, white upholstery, and candle silhouettes into focus. These details add texture without introducing a second palette. It is also the view that prompts practical questions: will the table height feel comfortable, can people enter and leave easily, and do foreground arrangements leave faces visible? Candle placement and any open flame must follow the venue’s rules."),
      image(photos.canopy),
      h("A canopy offers a different kind of frame"),
      p("The separate canopy photograph takes the eye upward. Pale floral strands hang from a rounded top, and long ivory drapes frame a small seat below. Where the coral setting reads as a layered wall, this one creates an overhead enclosure. Neither approach is automatically right for every room. Ceiling height, floor space, support requirements, and installation access should guide the decision."),
      h("Choose the feeling, then refine the structure"),
      p("Save the wide and close views together and note what matters most: coral color, white rose abundance, geometric lines, or an overhead floral frame. Take those notes into Compass or a design inquiry. The studio can discuss a venue-appropriate interpretation and confirm materials, permissions, availability, and pricing; the photographed seats, frames, and flowers are not an inventory guarantee."),
    ),
  }),
  story("portfolio-reception-greenery-loft", photos.farmhouse, {
    title: "One room, one rhythm, a warmer table.",
    slug: "greenery-farmhouse-tables-and-loft-reception-flowers",
    category: "The art of gathering",
    excerpt: "Low greenery on a wooden table and tall flowers in an industrial loft show how a reception can take its cues from the room around it.",
    tags: ["Celebrations", "Reception", "Farmhouse table", "Greenery", "Loft", "Centerpieces", "Tablescapes"],
    content: doc(
      p("A reception table does not need to hide the room it belongs to. Wood, white walls, exposed beams, and hanging lights already offer a visual language. These two separate portfolio settings show how flowers can answer that language: one with a low, continuous green line, the other with tall arrangements repeated across round tables."),
      h("Follow the length of the table"),
      p("On the farmhouse table, a leafy garland traces the wood from end to end. Gold candleholders provide small vertical accents, while cross-back chairs repeat the natural material below. Behind the table, greenery climbs an open grid rather than covering it completely. The result depends as much on the visible wood and empty spaces as it does on the foliage."),
      p("For a similar direction, bring your table dimensions and place-setting requirements into the conversation early. A garland that looks spare in a photograph may still need careful adjustment around glassware, serving dishes, and candles. Ask what can remain low and where a little height would help the whole composition."),
      image(photos.loft),
      h("Let taller flowers answer a taller room"),
      p("In the loft photograph, tall arrangements rise above ivory-covered rounds beneath string lights and exposed services. White, peach, and pink flowers soften the industrial architecture, while dark wooden chairs hold the room together at floor level. This is a different scale of composition, not a reason to make every centerpiece tall."),
      h("Think about the seated experience"),
      p("Look at the room from a guest’s chair as well as from the doorway. Centerpiece height, the width of the base, and the position of the flowers all affect conversation and sightlines. Venue-approved candlelight, service access, and clear walking routes belong in the same plan as color and texture."),
      h("Make your references useful"),
      p("Choose the low garland, the repeated tall flowers, or the relationship with the room as your starting point. Add your guest count, table plan, and venue images to a design inquiry. Browse Rentals separately for listed pieces; neither photograph confirms stock, quantities, dimensions, delivery eligibility, or a final price."),
    ),
  }),
  story("portfolio-bouquet-color-personal", photos.jewelBouquet, {
    title: "Flowers held close, color made personal.",
    slug: "jewel-tone-roses-and-peach-bridal-bouquet-inspiration",
    category: "Flowers & foliage",
    excerpt: "A jewel-toned rose bouquet and a peach-and-yellow portrait study show how color and outline change the feeling of flowers held close.",
    tags: ["Florals & details", "Weddings", "Bridal bouquet", "Roses", "Jewel tones", "Peach", "Foliage", "Wedding portraits"],
    content: doc(
      p("Bouquet references are often saved for a single flower, but the feeling usually comes from a combination: color contrast, the balance of petals and leaves, and the way the outline moves. These two separate portfolio photographs offer different directions without requiring you to choose an exact flower list before speaking with the studio."),
      h("Find the contrast you love"),
      p("In the close-up bouquet, red roses sit among deep purple and fuchsia flowers. Rounded green leaves interrupt the saturated petals, while fine foliage and golden stems extend the texture. The color has depth because it is not uniform: dark blooms, bright accents, and green spaces each have a role. When saving this image, name the contrast that draws you in rather than simply asking for a colorful bouquet."),
      image(photos.couple),
      h("Look at the bouquet in someone’s arms"),
      p("The portrait offers a different perspective. Peach roses, pale flowers, yellow textured blooms, and long green stems fill the foreground of an embrace. Here the bouquet is part of a larger composition with clothing, faces, and the outdoor setting. Its loose outline matters just as much as the individual petals. A close-up and a portrait make a more useful pair of references than several nearly identical flower details."),
      h("Describe shape as well as palette"),
      p("Try a few plain-language notes: gathered rather than tightly rounded, greenery extending past the flowers, warm accents against pale petals, or deeper color concentrated near the center. Those observations help explain your preferences even if the exact varieties in a photograph are not available for your date."),
      h("Leave room for the real flowers"),
      p("Season, scale, handling, and the rest of the celebration all affect a bouquet. Bring your preferred colors and reference images into Inspiration or Compass, then use a design inquiry to discuss what is possible. Photographs communicate a direction; specific flower varieties, substitutions, size, availability, and pricing require confirmation. The most personal result need not be an exact copy of either picture."),
    ),
  }),
];
