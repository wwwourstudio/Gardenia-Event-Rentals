import type { JSONContent } from "@tiptap/core";
import { keepsakePhotos as photos, keepsakePhotoList } from "./portfolio-keepsake-photos";
import type { GalleryMoment } from "./gallery-portfolio";
import { postSnapshot, type JournalMedia, type JournalPost, type PostContent } from "./journal-types";

export const keepsakeJournalRelease = "gardenia-portfolio-journal-15";
// Publication metadata, not a claim about when any photographed event occurred.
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

export const keepsakeJournalMedia: JournalMedia[] = keepsakePhotoList.map((photo, index) => ({
  id: `journal-${photo.id}`, src: photo.image, alt: photo.alt, name: photo.title,
}));

export const keepsakeJournalPosts: JournalPost[] = [
  story("portfolio-gold-greenery-sweetheart-tables", photos.mirror, {
    title: "A table for two, with a point of view.",
    slug: "sweetheart-tables-gold-greenery-and-antique-mirrors",
    category: "The art of gathering",
    excerpt: "Trailing greenery, antique mirrors and amber flowers: three table references for balancing a personal focal point with a welcoming setting.",
    tags: ["Sweetheart table", "Antique mirror", "Greenery", "Gold", "Orange flowers", "Rustic", "Tablescape", "Candlelight"],
    content: doc(
      p("A sweetheart table needs a sense of place, not necessarily more decoration. These separate portfolio photographs explore how a backdrop, a pair of chairs or a low floral line can make a table feel intentional. They are visual references, not a record of one event or a list of available rentals."),
      image(photos.mirror),
      h("Give the backdrop a clear role"),
      p("An antique mirror and distressed white shutters provide most of the architecture here. Round-backed gold chairs sit in front, while flowers connect the mirror’s upper edge to the tabletop. The warm orange and cream palette complements the wood rather than concealing it. When considering a mirror, check what will be reflected from the guests’ and photographer’s viewpoints."),
      image(photos.ivy),
      h("Let greenery leave some breathing room"),
      p("In this separate sweetheart setting, trailing leaves soften a gold grid without filling every opening. The wooden table carries white flowers, glass candle cylinders and gold place settings. The open backdrop allows the couple to remain the focus; the table and frame speak the same visual language without becoming identical."),
      image(photos.runner),
      h("Carry a detail along the longer tables"),
      p("A long reception table uses a different rhythm: flowing white fabric, small warm-colored arrangements and raised gold candle stands repeat along the wood. Instead of copying every element of a sweetheart table, carry one or two details into guest dining, such as a flower color, linen texture or metal finish."),
      p("Bring your preferred references together with the venue’s table dimensions and seating plan. Keep place settings, conversation sightlines and accessible routes clear, and confirm candle rules and any backdrop anchoring with the venue. Flowers and furniture in these photographs do not confirm stock, pricing or availability."),
    ),
  }),
  story("portfolio-winter-timber-chandeliers", photos.ballroom, {
    title: "Two ways to warm a winter room.",
    slug: "winter-wedding-rooms-timber-poinsettias-and-chandeliers",
    category: "Design notes",
    excerpt: "A poinsettia-lined timber aisle and a white-flower chandelier banquet show how seasonal styling can respond to the room around it.",
    tags: ["Winter wedding", "Poinsettias", "Timber chapel", "Chandeliers", "Holiday", "White flowers", "Ceremony aisle", "Reception"],
    content: doc(
      p("Winter atmosphere can look very different from room to room. A timber ceremony interior brings its own amber tones, while an ornate banquet room offers arches, crystal and reflected light. These are two separate portfolio settings, linked here by a design question: what does the room already give you?"),
      image(photos.chapel),
      h("Let warm timber carry the background"),
      p("In the timber interior, red poinsettias create a repeated line beside the aisle. Chandeliers and suspended bulbs draw attention upward, and decorated trees mark the space around the staircase. The strong red accent works because much of the surrounding room stays in the same warm material family."),
      image(photos.ballroom),
      h("Keep the flowers low beneath the chandeliers"),
      p("The banquet room has a different hierarchy. Ornate ceiling arches and crystal chandeliers establish height, while white floral runners keep the tabletop visually connected. Tall candles add a finer vertical line. Evergreen garlands and trees introduce the seasonal note without requiring every flower to be a holiday color."),
      h("Plan for the real conditions"),
      p("Visit your venue at a similar time of day if possible. Ask which lights can be adjusted, whether decorations are already installed and what rules apply to candles, plant placement and attachment points. Keep aisles and exits clear. Any overhead work needs venue approval and qualified installation planning."),
      p("Save the particular details you like rather than treating either room as a package. These photographs are inspiration; the venue, décor, flowers and rental pieces shown are not a promise of availability for your date."),
    ),
  }),
  story("portfolio-flowers-personal-wedding-moments", photos.cake, {
    title: "Flowers around the moments that matter.",
    slug: "wedding-moments-purple-bouquets-white-flowers-vintage-getaway",
    category: "Flowers & foliage",
    excerpt: "A purple bridal bouquet, a white-flower cake setting and a vintage-car portrait offer three personal perspectives on wedding-day details.",
    tags: ["Wedding portraits", "Bridal bouquet", "Purple flowers", "Cake cutting", "White flowers", "Floral staircase", "Vintage car", "Personal details"],
    content: doc(
      p("A useful inspiration photograph tells you what you are drawn to, not just what to buy. It might be a saturated bouquet against white lace, flowers framing a shared laugh or a tiny boutonniere in a candid portrait. The photographs in this study show different couples and settings; no shared wedding story is implied."),
      image(photos.cake),
      h("Frame the moment without competing with it"),
      p("At the cake table, a white tiered cake sits on a dark pedestal beside an ornate staircase covered in white flowers. The cake’s restrained surface and the flowers’ softer texture give the setting contrast without introducing another strong color. Leave working room around the cake for the couple, serving team and photographer."),
      image(photos.portrait),
      h("Let the bouquet be the color"),
      p("In the outdoor portrait, deep purple flowers sit among white blooms and loose greenery. White lace, a dark suit and pale architecture allow the bouquet to hold the most saturated part of the image. If this is the quality you love, describe both the color and its relationship to the rest of the scene, rather than requesting a flower from a photograph alone."),
      image(photos.getaway),
      h("Notice the smaller personal details"),
      p("The vintage-car portrait is led by a smile and a bright turquoise frame. A birdcage veil, textured wrap and small boutonniere provide detail at a much closer scale. It is a reminder that a personal image does not need a large floral installation to feel expressive."),
      p("When sharing references, add a sentence about the feature that matters to you: the bouquet’s depth of color, the pale floral background or the relaxed feeling. Confirm flower substitutions, installation needs and any rental selections separately; inspiration photographs do not establish inventory or availability."),
    ),
  }),
];
