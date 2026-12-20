import { assetPath } from "./assetPath";
import type { GalleryMoment } from "./gallery-portfolio";
import type { GalleryAlbum, GalleryEntry, GalleryLibrary } from "./gallery-store";

// Owner-supplied photographs. Collections describe visible design details;
// they do not imply that separately photographed settings are the same event.
export const ceremonyPhotoRelease = "gardenia-owner-photos-06";
export const ceremonyPhotos = {
  pampasAisle: {
    id: "owner-pampas-ceremony-aisle",
    image: assetPath("mercury-attachments/gardenia-pampas-ceremony-aisle.jpg"),
    title: "An Aisle in Feathered Texture",
    category: "Weddings",
    alt: "Cream and pink pampas beside a patterned rug, with white folding chairs, green turf and ivory ceremony draping beyond",
    note: "Feathery pampas, a patterned rug, and rows of white chairs give the ceremony approach warmth and texture.",
    layout: "gallery-placement-ceremony",
  },
  canopy: {
    id: "owner-draped-floral-canopy",
    image: assetPath("mercury-attachments/gardenia-draped-floral-canopy.jpg"),
    title: "Beneath a Ceiling of Petals",
    category: "Celebrations",
    alt: "A circular canopy covered in pale flowers and hanging floral strands, with ivory fabric columns framing a small seat and flower-filled table",
    note: "Trailing flowers and long ivory drapes surround a softly framed seat beneath a rounded floral canopy.",
    layout: "gallery-placement-portrait",
  },
  sweetheartDetail: {
    id: "owner-coral-gold-sweetheart-detail",
    image: assetPath("mercury-attachments/gardenia-coral-gold-sweetheart-detail.jpg"),
    title: "Coral Velvet, Golden Lines",
    category: "Celebrations",
    alt: "A white and gold tufted sweetheart loveseat against coral draping, geometric gold frames and columns of white roses, with candles in the foreground",
    note: "Coral draping sets off white roses, golden geometric frames, and the curved outline of a sweetheart loveseat.",
    layout: "gallery-placement-stage",
  },
  farmhouse: {
    id: "owner-greenery-farmhouse-table",
    image: assetPath("mercury-attachments/gardenia-greenery-farmhouse-table.jpg"),
    title: "Greenery at the Long Table",
    category: "Celebrations",
    alt: "A long wooden reception table with a leafy garland, gold candleholders and cross-back chairs in front of a foliage-trimmed gold grid backdrop",
    note: "Fresh green lines connect a wooden table, slender candleholders, and an open grid backdrop.",
    layout: "gallery-placement-table",
  },
  loft: {
    id: "owner-loft-reception-centerpieces",
    image: assetPath("mercury-attachments/gardenia-loft-reception-centerpieces.jpg"),
    title: "Flowers Beneath the Loft Lights",
    category: "Celebrations",
    alt: "Round ivory-covered reception tables with tall colorful floral centerpieces and dark wooden chairs beneath string lights in an industrial loft",
    note: "Tall arrangements bring white, peach, and pink flowers into an industrial room of dark beams and warm hanging lights.",
    layout: "gallery-placement-dinner",
  },
  sweetheartStage: {
    id: "owner-coral-rose-sweetheart-stage",
    image: assetPath("mercury-attachments/gardenia-coral-rose-sweetheart-stage.jpg"),
    title: "A Rose-Framed Place for Two",
    category: "Celebrations",
    alt: "A wide view of a coral sweetheart backdrop edged with white roses, geometric gold frames, a white and gold loveseat, and a glass table with candelabras",
    note: "A wider view reveals the rhythm of white rose columns, coral fabric, gold frames, and candlelight around a seat for two.",
    layout: "gallery-placement-panorama",
  },
  jewelBouquet: {
    id: "owner-jewel-tone-rose-bouquet",
    image: assetPath("mercury-attachments/gardenia-jewel-tone-rose-bouquet.jpg"),
    title: "Roses in Jewel Tones",
    category: "Florals & details",
    alt: "A close-up bouquet of red roses, deep purple and fuchsia flowers, eucalyptus leaves, fine greenery and golden wheat accents",
    note: "Red and purple petals meet rounded green leaves, fine foliage, and small golden stems in a richly textured bouquet.",
    layout: "gallery-placement-detail",
  },
  whiteAisle: {
    id: "owner-white-flowers-chandelier-aisle",
    image: assetPath("mercury-attachments/gardenia-white-flowers-chandelier-aisle.jpg"),
    title: "White Flowers, Crystal Light",
    category: "Weddings",
    alt: "An outdoor ceremony aisle lined with black plinths and abundant white flowers, hanging crystal chandeliers and clear chairs on a green lawn",
    note: "Black plinths anchor abundant white aisle flowers beneath crystal chandeliers in an open garden setting.",
    layout: "gallery-placement-wedding",
  },
  welcome: {
    id: "owner-white-floral-welcome-sign",
    image: assetPath("mercury-attachments/gardenia-white-floral-welcome-sign.jpg"),
    title: "A Welcome Wrapped in White",
    category: "Weddings",
    alt: "A tall dark wedding welcome sign reading Becoming The Alvarezs, wrapped across the lower half in abundant white flowers outdoors",
    note: "White flowers cross a dark welcome sign, repeating the ceremony palette at the first point of arrival.",
    layout: "gallery-placement-portrait",
  },
  couple: {
    id: "owner-couple-peach-bouquet-portrait",
    image: assetPath("mercury-attachments/gardenia-couple-peach-bouquet-portrait.jpg"),
    title: "An Embrace, Held in Flowers",
    category: "Weddings",
    alt: "A couple embracing outdoors with a large bouquet of peach roses, pale flowers, yellow textured blooms and trailing greenery in the foreground",
    note: "Peach petals, yellow accents, and loose green stems frame a quiet embrace without taking the focus away from the couple.",
    layout: "gallery-placement-newlyweds",
  },
} satisfies Record<string, GalleryMoment>;

export const ceremonyPhotoList: GalleryMoment[] = Object.values(ceremonyPhotos);
const photos = ceremonyPhotos;
const collections: Array<GalleryAlbum & { photoIds: string[] }> = [
  {
    id: "aisles-and-first-impressions", title: "Aisles & First Impressions",
    description: "Pampas beside a patterned rug, white flowers beneath chandeliers, and a floral welcome sign. Separate studies in making an entrance feel considered.",
    category: "Weddings", coverId: photos.whiteAisle.id, published: true,
    className: "owner-ceremony-arrivals-collection",
    photoIds: [photos.whiteAisle.id, photos.pampasAisle.id, photos.welcome.id],
  },
  {
    id: "floral-canopies-and-sweetheart-settings", title: "Floral Canopies & Sweetheart Settings",
    description: "A coral-and-gold sweetheart setting in wide and close views, alongside a separate ivory-draped floral canopy. Three perspectives on framing a meaningful seat.",
    category: "Celebrations", coverId: photos.sweetheartStage.id, published: true,
    className: "owner-canopy-sweetheart-collection",
    photoIds: [photos.sweetheartStage.id, photos.sweetheartDetail.id, photos.canopy.id],
  },
  {
    id: "greenery-tables-and-loft-receptions", title: "Greenery Tables & Loft Receptions",
    description: "A foliage-lined farmhouse table and flower-topped rounds in a loft. Two different ways to bring warmth and rhythm into a reception room.",
    category: "Celebrations", coverId: photos.farmhouse.id, published: true,
    className: "owner-greenery-loft-collection",
    photoIds: [photos.farmhouse.id, photos.loft.id],
  },
  {
    id: "bouquets-and-personal-moments", title: "Bouquets & Personal Moments",
    description: "A jewel-toned floral close-up and a peach-bouquet portrait. Separate inspiration studies in color, movement, and flowers held close.",
    category: "Florals & details", coverId: photos.jewelBouquet.id, published: true,
    className: "owner-bouquet-moments-collection",
    photoIds: [photos.jewelBouquet.id, photos.couple.id],
  },
];

export function includeCeremonyPhotos(library: GalleryLibrary): GalleryLibrary {
  if (library.appliedPhotoBatches?.includes(ceremonyPhotoRelease)) return library;
  const additions: GalleryEntry[] = [];
  const albums: GalleryAlbum[] = [];
  for (const { photoIds, ...album } of collections) {
    const missing = ceremonyPhotoList.filter(photo => photoIds.includes(photo.id)
      && !library.entries.some(entry => entry.id === photo.id || entry.image === photo.image));
    if (!missing.length) continue;
    if (!library.albums.some(existing => existing.id === album.id)) albums.push(album);
    additions.push(...missing.map(photo => ({ ...photo, published: true, galleryId: album.id, className: `portfolio-photo-${photo.id}` })));
  }
  return {
    ...library,
    albums: [...albums, ...library.albums],
    entries: [...additions, ...library.entries],
    appliedPhotoBatches: [...(library.appliedPhotoBatches || []), ceremonyPhotoRelease],
  };
}
