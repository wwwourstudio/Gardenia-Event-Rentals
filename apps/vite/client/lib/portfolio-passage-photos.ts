import { assetPath } from "./assetPath";
import type { GalleryMoment } from "./gallery-portfolio";
import type { GalleryAlbum, GalleryEntry, GalleryLibrary } from "./gallery-store";

// Owner-uploaded photography. Collections describe visual themes, not event identities.
export const passagePhotoRelease = "gardenia-owner-photos-14";
export const passagePhotos = {
  cake: {
    id: "owner-cake-burgundy-floral-cascade",
    image: assetPath("mercury-attachments/portfolio-cake-burgundy-floral-cascade.jpg"),
    title: "A Cascade Around the Cake",
    category: "Florals & details",
    alt: "A tiered white wedding cake with textured frosting and a cascading arrangement of deep red roses, white flowers, blush petals and eucalyptus",
    note: "Burgundy roses, pale flowers and long eucalyptus leaves trace a diagonal line across textured white cake tiers. A close study of color, scale and movement.",
    layout: "gallery-placement-detail",
  },
  bouquet: {
    id: "owner-bride-burgundy-blush-bouquet",
    image: assetPath("mercury-attachments/portfolio-bride-burgundy-blush-bouquet.jpg"),
    title: "Blush, Burgundy & Reaching Greenery",
    category: "Florals & details",
    alt: "A bride in a white gown and veil holding a loose bouquet of blush roses, deep burgundy flowers, eucalyptus and long fern fronds",
    note: "Pale pink roses and deep burgundy flowers sit inside a loose outline of eucalyptus and ferns, with stems gathered visibly below the bride’s hands.",
    layout: "gallery-placement-portrait",
  },
  sageTable: {
    id: "owner-wood-table-sage-gold-garland",
    image: assetPath("mercury-attachments/portfolio-wood-table-sage-gold-garland.jpg"),
    title: "Sage Linen, Warm Wood",
    category: "Celebrations",
    alt: "A wooden reception table with a leafy green garland, sage napkins on gold chargers, glass pillar candles and wooden cross-back chairs",
    note: "A low greenery runner leaves the wood grain visible between gold chargers, pale sage napkins and glass candle cylinders. Rustic reception styling with a quiet palette.",
    layout: "gallery-placement-table",
  },
  orchidTable: {
    id: "owner-purple-orchid-sweetheart-runner",
    image: assetPath("mercury-attachments/portfolio-purple-orchid-sweetheart-runner.jpg"),
    title: "Orchids Along the Head Table",
    category: "Celebrations",
    alt: "A head table under purple event lighting with a dense runner of white flowers and purple orchids, tall clear candle cylinders and ornate gold chairs",
    note: "Purple orchids and pale flowers spill across the front of the table beneath tall clear cylinders. Gold statement chairs and violet lighting frame the sweetheart setting.",
    layout: "gallery-placement-candlelight",
  },
  chapel: {
    id: "owner-chapel-couple-greenery-frame",
    image: assetPath("mercury-attachments/portfolio-chapel-couple-greenery-frame.jpg"),
    title: "Through the Chapel Light",
    category: "Weddings",
    alt: "A bride and groom walking hand in hand down the aisle of a bright white chapel, with guests in white pews and a rectangular greenery frame behind them",
    note: "White pews give the aisle a clear rhythm, while a light greenery frame marks the ceremony’s focal point in a bright, window-lined chapel.",
    layout: "gallery-placement-wedding",
  },
  blushTable: {
    id: "owner-blush-table-geometric-purple-flowers",
    image: assetPath("mercury-attachments/portfolio-blush-table-geometric-purple-flowers.jpg"),
    title: "A Little Geometry in Blush",
    category: "Celebrations",
    alt: "Long blush-covered reception tables with white Chiavari chairs, low purple floral arrangements in geometric frames and small metallic votive holders beside large windows",
    note: "Blush linen and white chairs make a soft foundation for compact purple flowers, geometric frames and small votive holders in a sunlit reception room.",
    layout: "gallery-placement-dinner",
  },
  industrial: {
    id: "owner-industrial-aisle-suspended-flowers",
    image: assetPath("mercury-attachments/portfolio-industrial-aisle-suspended-flowers.jpg"),
    title: "An Aisle Beneath Suspended Flowers",
    category: "Weddings",
    alt: "An industrial ceremony room with exposed beams, hanging bulbs, a pale aisle runner, raised pink and white floral arrangements and a colorful suspended floral installation",
    note: "Exposed beams and warm bulbs sit above a pale aisle lined with raised flowers. A suspended arrangement draws the eye toward the ceremony’s far end.",
    layout: "gallery-placement-ceremony",
  },
  gardenVows: {
    id: "owner-garden-vows-white-floral-frame",
    image: assetPath("mercury-attachments/portfolio-garden-vows-white-floral-frame.jpg"),
    title: "Vows Within a Frame of White",
    category: "Weddings",
    alt: "A couple exchanging vows beneath a rectangular white floral arch set within a curved garden colonnade, with abundant white flowers along the aisle",
    note: "A rectangular floral frame sits inside the garden’s curved architecture. White aisle arrangements carry the eye toward the couple without introducing another color.",
    layout: "gallery-placement-newlyweds",
  },
  gardenAisle: {
    id: "owner-garden-ceremony-white-aisle-wide",
    image: assetPath("mercury-attachments/portfolio-garden-ceremony-white-aisle-wide.jpg"),
    title: "The Garden, Before the Vows",
    category: "Weddings",
    alt: "Wide view of an outdoor ceremony lawn with clear chairs, white floral aisle arrangements and a white floral arch beneath a pale curved colonnade surrounded by trees",
    note: "White flowers repeat along the central path, with clear seating keeping the lawn and garden architecture visible. A wide-angle study in aisle spacing and proportion.",
    layout: "gallery-placement-panorama",
  },
  gardenTable: {
    id: "owner-outdoor-pink-tapers-jewel-flowers",
    image: assetPath("mercury-attachments/portfolio-outdoor-pink-tapers-jewel-flowers.jpg"),
    title: "A Table in Full Garden Color",
    category: "Celebrations",
    alt: "A long wooden dining table on a lawn with bright red and pink flowers, pink taper candles, draped pink fabric, patterned plates and transparent sculpted chairs",
    note: "Pink tapers and loosely draped fabric connect vivid flowers along an outdoor table. Patterned plates and tinted glass add detail against warm wood and a green lawn.",
    layout: "gallery-placement-finale",
  },
} satisfies Record<string, GalleryMoment>;

export const passagePhotoList: GalleryMoment[] = Object.values(passagePhotos);
const photos = passagePhotos;
const collections: Array<GalleryAlbum & { photoIds: string[] }> = [
  {
    id: "aisles-architecture-and-floral-frames", title: "Aisles, Architecture & Floral Frames",
    description: "Chapel light, industrial beams and white garden flowers: ceremony references exploring the path to the vows and the frame around them. A thematic collection, not a single event story.",
    category: "Weddings", coverId: photos.gardenAisle.id, published: true,
    className: "owner-aisles-architecture-collection",
    photoIds: [photos.chapel.id, photos.industrial.id, photos.gardenVows.id, photos.gardenAisle.id],
  },
  {
    id: "sage-blush-and-garden-color", title: "Sage, Blush & Garden Color",
    description: "Wood and sage place settings, purple orchids, geometric floral details and a vivid outdoor table. Four separate table studies in palette, texture and floral height.",
    category: "Celebrations", coverId: photos.gardenTable.id, published: true,
    className: "owner-table-palette-collection",
    photoIds: [photos.sageTable.id, photos.orchidTable.id, photos.blushTable.id, photos.gardenTable.id],
  },
  {
    id: "burgundy-petals-bouquet-and-cake", title: "Burgundy Petals, Two Perspectives",
    description: "A loose bridal bouquet and a floral cake cascade explore deep red, blush and white flowers with reaching greenery. Two detail references connected by color and movement.",
    category: "Florals & details", coverId: photos.bouquet.id, published: true,
    className: "owner-burgundy-petals-collection",
    photoIds: [photos.cake.id, photos.bouquet.id],
  },
];

export function includePassagePhotos(library: GalleryLibrary): GalleryLibrary {
  if (library.appliedPhotoBatches?.includes(passagePhotoRelease)) return library;
  const entries: GalleryEntry[] = [];
  const albums: GalleryAlbum[] = [];
  for (const { photoIds, ...album } of collections) {
    const missing = passagePhotoList.filter(photo => photoIds.includes(photo.id)
      && !library.entries.some(entry => entry.id === photo.id || entry.image === photo.image));
    if (!missing.length) continue;
    if (!library.albums.some(existing => existing.id === album.id)) albums.push(album);
    entries.push(...missing.map(photo => ({ ...photo, published: true, galleryId: album.id, className: `portfolio-photo-${photo.id}` })));
  }
  // One-time merge leaves previous edits, hidden albums and later deletions intact.
  return {
    ...library, albums: [...albums, ...library.albums], entries: [...entries, ...library.entries],
    appliedPhotoBatches: [...(library.appliedPhotoBatches || []), passagePhotoRelease],
  };
}
