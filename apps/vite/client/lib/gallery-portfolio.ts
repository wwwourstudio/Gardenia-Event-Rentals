import { gardeniaBrand } from "./gardenia-brand";
import { editorial } from "./gardenia-editorial";

export type GalleryCategory = string;
export type GalleryMoment = {
  id: string;
  image: string;
  title: string;
  category: Exclude<GalleryCategory, "All moments">;
  alt: string;
  note: string;
  layout: string;
};

// Original Gardenia photography. These are inspiration images, not inventory listings.
export const galleryMoments: GalleryMoment[] = [
  { id: "ballroom", image: editorial.ballroom, title: "Beneath the Chandeliers", category: "Celebrations", alt: "A sweeping ballroom reception with chandeliers, floral centerpieces and dressed tables", note: "Chandelier light and generous flowers lend a grand room the warmth of an invitation.", layout: "gallery-placement-opening" },
  { id: "bouquet", image: editorial.bouquet, title: "A Study in Crimson", category: "Florals & details", alt: "A richly colored bridal bouquet of red roses, fuchsia flowers and green foliage", note: "Red roses, vivid fuchsia, and green foliage: a bouquet with depth, movement, and a little daring.", layout: "gallery-placement-detail" },
  { id: "couple", image: editorial.couple, title: "Held in Bloom", category: "Weddings", alt: "A newly married couple embracing with a romantic bridal bouquet", note: "A bouquet held between an embrace and a new beginning. The most personal detail in the frame.", layout: "gallery-placement-portrait" },
  { id: "ceremony", image: editorial.ceremony, title: "Where the Vows Begin", category: "Weddings", alt: "A wedding ceremony setting arranged with Gardenia floral décor", note: "Flowers give the ceremony its rhythm, drawing the eye toward the place where two stories become one.", layout: "gallery-placement-ceremony" },
  { id: "floral-wall", image: editorial.floralWall, title: "Romance in Relief", category: "Celebrations", alt: "A romantic backdrop with white flowers, blush panels and a sweetheart loveseat", note: "White blooms and blush panels layer softness around a sweetheart seat, turning a backdrop into an intimate setting.", layout: "gallery-placement-panorama" },
  { id: "candlelight", image: gardeniaBrand.candelabra, title: "The Shape of Candlelight", category: "Florals & details", alt: "An ornate candelabra styled as part of a Gardenia event setting", note: "An ornate silhouette brings height and character to the table, a counterpoint to the softness of flowers.", layout: "gallery-placement-candlelight" },
  { id: "table", image: gardeniaBrand.tablescape, title: "A Place at the Table", category: "Florals & details", alt: "An intimate event tablescape styled with flowers, candles and carefully arranged place settings", note: "Flowers, candlelight, and carefully placed glass turn a table into a welcome, long before the first course.", layout: "gallery-placement-table" },
  { id: "dinner", image: editorial.dinner, title: "An Evening, Unhurried", category: "Celebrations", alt: "An elegantly styled dinner reception with floral arrangements and ambient lighting", note: "Flowers soften the room as the light settles low. A dinner setting that invites the conversation to linger.", layout: "gallery-placement-dinner" },
  { id: "wedding", image: gardeniaBrand.wedding, title: "Romance, in Full Flower", category: "Weddings", alt: "A romantic wedding moment surrounded by Gardenia flowers and event décor", note: "Abundant flowers surround a moment that needs no embellishment. The setting holds the story without overtaking it.", layout: "gallery-placement-wedding" },
  { id: "stage", image: editorial.stage, title: "A Scene Worth Setting", category: "Celebrations", alt: "A custom celebration stage with coordinated decorative panels and floral accents", note: "Coordinated panels and floral accents give the celebration a focal point, balancing architectural form with botanical softness.", layout: "gallery-placement-stage" },
  { id: "newlyweds", image: gardeniaBrand.celebration, title: "A Pause for Two", category: "Weddings", alt: "A couple sharing a moment at their beautifully styled wedding reception", note: "Amid the reception’s flowers and anticipation, a shared pause brings the whole celebration back to the two of you.", layout: "gallery-placement-newlyweds" },
  { id: "flowers", image: gardeniaBrand.florals, title: "The Botanical Gesture", category: "Florals & details", alt: "An abundant Gardenia floral arrangement with layered blooms and foliage", note: "Layered blooms and foliage follow their own natural lines, lending the arrangement a generous, unforced sense of movement.", layout: "gallery-placement-finale" },
];

const previousMomentCopy: Record<string, { title: string; note: string }> = {
  ballroom: { title: "An evening in candlelight", note: "A room made for gathering. A night made for remembering." },
  bouquet: { title: "Color, beautifully composed", note: "Expressive flowers, gathered into one beautiful gesture." },
  couple: { title: "A love in full bloom", note: "The flowers frame the moment. The feeling is all yours." },
  ceremony: { title: "A beautiful beginning", note: "A thoughtfully composed setting for your next chapter." },
  "floral-wall": { title: "A world of romance", note: "Soft textures. Abundant blooms. A statement that feels personal." },
  candlelight: { title: "A little afterglow", note: "Sculptural details bring warmth and character to the table." },
  table: { title: "An invitation to gather", note: "Layer upon layer, a table becomes an invitation." },
  dinner: { title: "Stay a little longer", note: "A setting for good company and conversations that linger." },
  wedding: { title: "Wildly, wonderfully yours", note: "Personal details, woven into a celebration of your own." },
  stage: { title: "The art of the entrance", note: "A focal point that sets the mood for everything to follow." },
  newlyweds: { title: "Just the two of you", note: "Amid all the beauty, the moments that matter most." },
  flowers: { title: "Naturally extraordinary", note: "Organic shapes and thoughtful color, in full expression." },
};

export function refreshGalleryMomentCopy<T extends GalleryMoment>(item: T): T {
  const original = galleryMoments.find(moment => moment.id === item.id && moment.image === item.image);
  const previous = previousMomentCopy[item.id];
  if (!original || !previous) return item;
  const title = item.title === previous.title ? original.title : item.title;
  const note = item.note === previous.note ? original.note : item.note;
  return title === item.title && note === item.note ? item : { ...item, title, note };
}
