import { assetPath } from "./assetPath";
import type { GalleryMoment } from "./gallery-portfolio";
import type { GalleryAlbum, GalleryEntry, GalleryLibrary } from "./gallery-store";

// Owner-uploaded photography, grouped by visible design rather than assumed event.
export const framesPhotoRelease = "gardenia-owner-photos-07";
export const framesPhotos = {
  lantern: {
    id: "owner-gold-lantern-colorful-roses",
    image: assetPath("mercury-attachments/gardenia-gold-lantern-colorful-roses.jpg"),
    title: "Color Around the Lantern",
    category: "Florals & details",
    alt: "A gold lantern surrounded by red and orange roses, pale hydrangeas and glowing dark votives beside a decorative table number",
    note: "Red and orange roses gather at the base of a gold lantern, with pale hydrangeas and dark votives adding texture to the table.",
    layout: "gallery-placement-detail",
  },
  pergola: {
    id: "owner-purple-floral-pergola",
    image: assetPath("mercury-attachments/gardenia-purple-floral-pergola.jpg"),
    title: "Purple Flowers, Open Sky",
    category: "Weddings",
    alt: "Purple flowers and trailing green foliage arranged across the beam and down the sides of a white outdoor pergola beneath a blue sky",
    note: "Purple flowers and loose greenery trace a white pergola, leaving the surrounding architecture and open sky in view.",
    layout: "gallery-placement-ceremony",
  },
  newlyweds: {
    id: "owner-newlyweds-white-floral-aisle",
    image: assetPath("mercury-attachments/gardenia-newlyweds-white-floral-aisle.jpg"),
    title: "Hand in Hand, Among White Flowers",
    category: "Weddings",
    alt: "An overhead view of a smiling wedding couple walking hand in hand through an aisle of white floral arrangements, clear chairs and scattered petals",
    note: "Clear chairs, white flowers, and a petal-lined aisle keep the setting light around a couple walking together.",
    layout: "gallery-placement-newlyweds",
  },
  banquet: {
    id: "owner-blush-gold-floral-banquet",
    image: assetPath("mercury-attachments/gardenia-blush-gold-floral-banquet.jpg"),
    title: "Blush Blooms at the Golden Table",
    category: "Celebrations",
    alt: "A long reception table with tall gold vases of white and blush flowers, gold candelabras, floating candles, gold chargers and gold Chiavari chairs",
    note: "Blush and ivory flowers rise above gold chargers and floating candles, repeating warm metallic lines along the banquet table.",
    layout: "gallery-placement-table",
  },
  vows: {
    id: "owner-blush-wedding-floral-arch",
    image: assetPath("mercury-attachments/gardenia-blush-wedding-floral-arch.jpg"),
    title: "Vows Beneath a Blush Arch",
    category: "Weddings",
    alt: "A wedding ceremony beneath a rounded white and blush floral arch, with bridesmaids in pink dresses and groomsmen in dark suits",
    note: "A rounded arch of pale flowers frames the ceremony while blush dresses echo its soft color. Original photographic credit remains visible.",
    layout: "gallery-placement-wedding",
  },
  gardenArch: {
    id: "owner-white-floral-garden-arch",
    image: assetPath("mercury-attachments/gardenia-white-floral-garden-arch.jpg"),
    title: "An Arch in Abundant White",
    category: "Weddings",
    alt: "A dense white floral ceremony arch in an outdoor stone pavilion, framing a black-draped table with magnolia foliage behind it",
    note: "Abundant white flowers form a strong arch against green magnolia leaves, with a dark ceremony table beneath.",
    layout: "gallery-placement-portrait",
  },
  weddingParty: {
    id: "owner-greenery-pergola-wedding-party",
    image: assetPath("mercury-attachments/gardenia-greenery-pergola-wedding-party.jpg"),
    title: "Together Beneath the Greenery",
    category: "Weddings",
    alt: "A wedding couple and their wedding party in pale blue dresses and green suits beneath a white pavilion draped with leafy greenery",
    note: "Trailing green branches soften the pavilion around a wedding party, with white bouquets and pale blue dresses completing the picture.",
    layout: "gallery-placement-panorama",
  },
  ballroom: {
    id: "owner-black-gold-chandelier-ballroom",
    image: assetPath("mercury-attachments/gardenia-black-gold-chandelier-ballroom.jpg"),
    title: "Black, Gold & Chandelier Light",
    category: "Celebrations",
    alt: "An elevated view of a ballroom with crystal chandeliers, black tablecloths, gold place settings, white floral installations and a dark dance floor",
    note: "Black linens and gold accents give a chandelier-lit ballroom definition, while white flowers connect the tables and room-spanning installations.",
    layout: "gallery-placement-opening",
  },
  crystalCanopy: {
    id: "owner-white-rose-crystal-canopy",
    image: assetPath("mercury-attachments/gardenia-white-rose-crystal-canopy.jpg"),
    title: "White Roses, Falling Crystal",
    category: "Florals & details",
    alt: "A close-up of a circular arrangement of white roses on a gold frame with long strands of clear hanging beads",
    note: "A rounded crown of white roses meets slender gold supports and cascading clear bead strands in a study of texture and light.",
    layout: "gallery-placement-candlelight",
  },
  magentaStage: {
    id: "owner-magenta-draped-celebration-stage",
    image: assetPath("mercury-attachments/gardenia-magenta-draped-celebration-stage.jpg"),
    title: "A Stage in Magenta Light",
    category: "Celebrations",
    alt: "A celebration stage with sweeping magenta drapes, floral trim, an ornate silver-toned loveseat and white steps, viewed past flowers and candleholders",
    note: "Magenta-lit draping frames an ornate loveseat and white steps, with pale flowers and candleholders layering the foreground.",
    layout: "gallery-placement-stage",
  },
} satisfies Record<string, GalleryMoment>;

export const framesPhotoList: GalleryMoment[] = Object.values(framesPhotos);
const photos = framesPhotos;
const collections: Array<GalleryAlbum & { photoIds: string[] }> = [
  {
    id: "arches-and-open-skies", title: "Arches & Open Skies",
    description: "Purple flowers across a white pergola, a blush ceremony arch, and an abundant white garden arch. Separate settings exploring flowers, foliage, and the space around the vows.",
    category: "Weddings", coverId: photos.gardenArch.id, published: true,
    className: "owner-arches-open-skies-collection",
    photoIds: [photos.gardenArch.id, photos.pergola.id, photos.vows.id],
  },
  {
    id: "people-among-the-flowers", title: "People Among the Flowers",
    description: "A couple in a white floral aisle and a wedding party beneath trailing pavilion greenery. Two different celebrations, with people at the heart of the design.",
    category: "Weddings", coverId: photos.weddingParty.id, published: true,
    className: "owner-people-flowers-collection",
    photoIds: [photos.weddingParty.id, photos.newlyweds.id],
  },
  {
    id: "golden-tables-and-candlelight", title: "Golden Tables & Candlelight",
    description: "Blush banquet flowers, colorful roses around a gold lantern, and a black-and-gold chandelier ballroom. Three separate studies in warm metal, table details, and candlelight.",
    category: "Celebrations", coverId: photos.banquet.id, published: true,
    className: "owner-golden-tables-collection",
    photoIds: [photos.banquet.id, photos.lantern.id, photos.ballroom.id],
  },
  {
    id: "statement-flowers-and-draped-stages", title: "Statement Flowers & Draped Stages",
    description: "White roses with cascading crystal-like beads and a magenta-lit celebration stage with sweeping draping. Separate inspiration studies in floral texture, color, and focal points.",
    category: "Florals & details", coverId: photos.crystalCanopy.id, published: true,
    className: "owner-statement-flowers-collection",
    photoIds: [photos.crystalCanopy.id, photos.magentaStage.id],
  },
];

export function includeFramesPhotos(library: GalleryLibrary): GalleryLibrary {
  if (library.appliedPhotoBatches?.includes(framesPhotoRelease)) return library;
  const additions: GalleryEntry[] = [];
  const albums: GalleryAlbum[] = [];
  for (const { photoIds, ...album } of collections) {
    const missing = framesPhotoList.filter(photo => photoIds.includes(photo.id)
      && !library.entries.some(entry => entry.id === photo.id || entry.image === photo.image));
    if (!missing.length) continue;
    // Existing albums retain their titles, covers, ordering and visibility.
    if (!library.albums.some(existing => existing.id === album.id)) albums.push(album);
    additions.push(...missing.map(photo => ({ ...photo, published: true, galleryId: album.id, className: `portfolio-photo-${photo.id}` })));
  }
  return {
    ...library,
    albums: [...albums, ...library.albums],
    entries: [...additions, ...library.entries],
    appliedPhotoBatches: [...(library.appliedPhotoBatches || []), framesPhotoRelease],
  };
}
