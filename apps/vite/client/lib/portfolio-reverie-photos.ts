import { assetPath } from "./assetPath";
import type { GalleryMoment } from "./gallery-portfolio";
import type { GalleryAlbum, GalleryEntry, GalleryLibrary } from "./gallery-store";

// Authorized owner photography. Portfolio scenes do not establish inventory or event dates.
export const reveriePhotoRelease = "gardenia-owner-photos-12";
export const reveriePhotos = {
  aisle: {
    id: "owner-purple-ivory-window-aisle",
    image: assetPath("mercury-attachments/portfolio-purple-ivory-ceremony-aisle.jpg"),
    title: "An Aisle Edged in Petals",
    category: "Weddings",
    alt: "A wooden ceremony aisle lined with low white, blush and purple flowers between transparent chairs, leading to tall arched windows",
    note: "Low flowers follow both sides of a wooden aisle, with purple accents among white and blush petals and tall windows beyond.",
    layout: "gallery-placement-ceremony",
  },
  drapedFrame: {
    id: "owner-white-draped-rose-ceremony-frame",
    image: assetPath("mercury-attachments/portfolio-draped-rose-ceremony-frame.jpg"),
    title: "Soft Drapes, an Open Center",
    category: "Weddings",
    alt: "A rectangular ceremony frame with sheer white draping, blush roses and trailing greenery against a tiled wall, with black chairs on either side",
    note: "Sheer white fabric gathers at the sides of a ceremony frame, while roses and trailing foliage soften its upper corners.",
    layout: "gallery-placement-wedding",
  },
  winterTable: {
    id: "owner-gold-chargers-winter-greenery",
    image: assetPath("mercury-attachments/portfolio-gold-chargers-winter-greenery.jpg"),
    title: "Gold Around the Greenery",
    category: "Celebrations",
    alt: "Round white-linen tables with gold chargers, gold votives and glass candle cylinders surrounded by evergreen foliage and red berries",
    note: "Gold chargers repeat around pale linen, with glass candle cylinders, evergreen textures and red berries at the center.",
    layout: "gallery-placement-table",
  },
  banquet: {
    id: "owner-guests-holiday-candlelit-banquet",
    image: assetPath("mercury-attachments/portfolio-guests-candlelit-holiday-banquet.jpg"),
    title: "The Table Comes to Life",
    category: "Celebrations",
    alt: "Guests seated along a long ivory banquet table with white flowers, tall clear candelabras and a decorated Christmas tree in a cream and gold room",
    note: "Guests gather around white flowers and tall clear candelabras, with a decorated tree and warm architectural details behind them.",
    layout: "gallery-placement-opening",
  },
  mirroredOrchids: {
    // A newly supplied rendition of an existing portfolio image: keep its identity.
    id: "owner-mirrored-gold-tables-orchid-florals",
    image: assetPath("mercury-attachments/portfolio-magenta-orchids-mirrored-tables.jpg"),
    title: "Magenta Among the Mirrors",
    category: "Celebrations",
    alt: "Curving mirrored gold tables with tall clear vases of white, blush and lavender flowers, vivid magenta orchids and glass floating candleholders",
    note: "Magenta orchids punctuate pale floral arrangements above mirrored gold tables, while low flowers and glass candleholders repeat below.",
    layout: "gallery-placement-dinner",
  },
  peonies: {
    id: "owner-white-peony-eucalyptus-closeup",
    image: assetPath("mercury-attachments/portfolio-white-peony-eucalyptus-detail.jpg"),
    title: "White Petals, Silver-Green Leaves",
    category: "Florals & details",
    alt: "Close-up of a white floral arrangement with a ruffled peony, white roses, pale upright flowers, eucalyptus and silver-green foliage",
    note: "Ruffled white petals sit among rounded eucalyptus leaves, silver-green foliage and upright flowering stems.",
    layout: "gallery-placement-detail",
  },
  crystalFlowers: {
    id: "owner-white-orchids-crystal-strand-detail",
    image: assetPath("mercury-attachments/portfolio-white-orchids-crystal-strands.jpg"),
    title: "Orchids & Falling Light",
    category: "Florals & details",
    alt: "White orchids, roses and ruffled flowers among green leaves with long hanging clear bead strands against pale draping",
    note: "White orchids and layered petals mingle with green leaves and cascading clear strands, bringing movement to an abundant floral detail.",
    layout: "gallery-placement-candlelight",
  },
  crown: {
    id: "owner-ivory-floral-crown-gold-supports",
    image: assetPath("mercury-attachments/portfolio-suspended-ivory-floral-crown.jpg"),
    title: "A Crown of Ivory Flowers",
    category: "Florals & details",
    alt: "A circular crown of white roses and orchids with hanging clear bead strands on slender gold supports above a reception table",
    note: "Slender gold supports lift a ring of ivory flowers and cascading clear strands above the table, with pale draping and candlelight beyond.",
    layout: "gallery-placement-portrait",
  },
  bridalBouquet: {
    id: "owner-bride-crimson-blush-fern-bouquet",
    image: assetPath("mercury-attachments/portfolio-bride-crimson-blush-bouquet.jpg"),
    title: "A Bouquet with Room to Wander",
    category: "Weddings",
    alt: "A bride in a white gown holding a loose bouquet of crimson flowers, blush and ivory roses, eucalyptus and long fern fronds",
    note: "Crimson flowers and blush roses form the center of a bridal bouquet, with eucalyptus and long fern fronds extending beyond its edges.",
    layout: "gallery-placement-finale",
  },
} satisfies Record<string, GalleryMoment>;

export const reveriePhotoList: GalleryMoment[] = Object.values(reveriePhotos);
const photos = reveriePhotos;
const collections: Array<GalleryAlbum & { photoIds: string[] }> = [
  {
    id: "petal-aisles-drapes-and-bridal-flowers", title: "Petal Aisles & Bridal Flowers",
    description: "A flower-lined aisle, a sheer-draped ceremony frame and a crimson-and-blush bridal bouquet. Separate references for the path, the focal point and the flowers you carry.",
    category: "Weddings", coverId: photos.aisle.id, published: true,
    className: "owner-petal-aisles-collection",
    photoIds: [photos.aisle.id, photos.drapedFrame.id, photos.bridalBouquet.id],
  },
  {
    id: "winter-greenery-and-gathered-guests", title: "Winter Greenery & Gathered Guests",
    description: "Gold place settings around evergreen textures and a candlelit banquet filled with guests. Two views of warmth, repetition and room to gather.",
    category: "Celebrations", coverId: photos.winterTable.id, published: true,
    className: "owner-winter-gathering-collection",
    photoIds: [photos.winterTable.id, photos.banquet.id],
  },
  {
    id: "ivory-petals-and-falling-light", title: "Ivory Petals & Falling Light",
    description: "White petals against silver-green foliage, orchids among clear strands and an elevated floral crown. Close-up texture and sculptural height in separate portfolio studies.",
    category: "Florals & details", coverId: photos.crystalFlowers.id, published: true,
    className: "owner-ivory-falling-light-collection",
    photoIds: [photos.peonies.id, photos.crystalFlowers.id, photos.crown.id],
  },
];

export function includeReveriePhotos(library: GalleryLibrary): GalleryLibrary {
  if (library.appliedPhotoBatches?.includes(reveriePhotoRelease)) return library;
  // Preserve all owner text, visibility and collection choices on the known image.
  const entries = library.entries.map(entry => entry.id === photos.mirroredOrchids.id
    && entry.image === assetPath("mercury-attachments/mirrored-gold-tables-orchid-florals.jpg")
    ? { ...entry, image: photos.mirroredOrchids.image } : entry);
  const additions: GalleryEntry[] = [];
  const albums: GalleryAlbum[] = [];
  for (const { photoIds, ...album } of collections) {
    const missing = reveriePhotoList.filter(photo => photoIds.includes(photo.id)
      && !entries.some(entry => entry.id === photo.id || entry.image === photo.image));
    if (!missing.length) continue;
    if (!library.albums.some(existing => existing.id === album.id)) albums.push(album);
    additions.push(...missing.map(photo => ({ ...photo, published: true, galleryId: album.id, className: `portfolio-photo-${photo.id}` })));
  }
  return {
    ...library, albums: [...albums, ...library.albums], entries: [...additions, ...entries],
    appliedPhotoBatches: [...(library.appliedPhotoBatches || []), reveriePhotoRelease],
  };
}
