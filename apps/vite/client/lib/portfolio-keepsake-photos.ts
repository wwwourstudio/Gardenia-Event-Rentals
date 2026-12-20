import { assetPath } from "./assetPath";
import type { GalleryMoment } from "./gallery-portfolio";
import type { GalleryAlbum, GalleryEntry, GalleryLibrary } from "./gallery-store";

export const keepsakePhotoRelease = "gardenia-owner-photos-15";
// Owner-supplied photographs; visual themes do not imply a shared event.
export const keepsakePhotos = {
  ivy: {
    id: "owner-ivy-sweetheart-couple",
    image: assetPath("mercury-attachments/gardenia-ivy-sweetheart-couple.jpg"),
    title: "A Quiet Moment Beneath the Greenery",
    category: "Weddings",
    alt: "A newlywed couple seated at a wooden sweetheart table with gold chargers, candles and white flowers beneath a gold grid covered in trailing greenery",
    note: "Trailing leaves soften a gold grid behind the couple. White flowers, glass candle cylinders and gold place settings bring the same natural warmth to the wooden sweetheart table.",
    layout: "gallery-placement-newlyweds",
  },
  chapel: {
    id: "owner-timber-chapel-poinsettias",
    image: assetPath("mercury-attachments/gardenia-timber-chapel-poinsettias.jpg"),
    title: "Poinsettias Along the Aisle",
    category: "Celebrations",
    alt: "A timber-framed ceremony interior with chandeliers, string lights, wooden chairs, red poinsettias along the aisle and two decorated trees beside the staircase",
    note: "Red poinsettias trace the aisle through a warm timber interior. Chandeliers, string lights and decorated trees give this ceremony setting a distinctly winter character.",
    layout: "gallery-placement-ceremony",
  },
  portrait: {
    id: "owner-purple-bouquet-couple",
    image: assetPath("mercury-attachments/gardenia-purple-bouquet-couple.jpg"),
    title: "Purple Petals, Close Together",
    category: "Weddings",
    alt: "A bride and groom holding hands outdoors beside a white balustrade, with a vivid purple and white bridal bouquet in the foreground",
    note: "A bouquet of saturated purple and pale flowers anchors this close portrait. White lace, a dark suit and a light architectural backdrop keep the color in focus.",
    layout: "gallery-placement-portrait",
  },
  ballroom: {
    // This photograph already appears in the original portfolio. Reuse its ID.
    id: "ballroom",
    image: assetPath("mercury-attachments/gardenia-holiday-chandelier-banquet.jpg"),
    title: "Beneath the Chandeliers",
    category: "Celebrations",
    alt: "A candlelit banquet room with ornate arched ceilings, crystal chandeliers, long white floral runners, alternating upholstered chairs and decorated holiday trees",
    note: "Crystal chandeliers echo the room’s ornate arches above low white floral runners. Tall candles, evergreen garlands and decorated trees layer a seasonal mood into the banquet setting.",
    layout: "gallery-placement-opening",
  },
  cake: {
    id: "owner-white-floral-cake-cutting",
    image: assetPath("mercury-attachments/gardenia-white-floral-cake-cutting.jpg"),
    title: "The Sweetest Part of the Evening",
    category: "Florals & details",
    alt: "A smiling newlywed couple cutting a white tiered wedding cake on a black pedestal beside an ornate staircase covered in abundant white flowers",
    note: "A clean white cake on a dark pedestal sits beside a staircase layered with pale flowers. The couple’s shared laughter becomes the focal point within the floral frame.",
    layout: "gallery-placement-detail",
  },
  getaway: {
    id: "owner-vintage-car-newlyweds",
    image: assetPath("mercury-attachments/gardenia-vintage-car-newlyweds.jpg"),
    title: "Just Married, Just the Two of You",
    category: "Weddings",
    alt: "A bride in a birdcage veil and textured wrap smiling toward her groom in a blue suit inside a turquoise vintage car",
    note: "A turquoise car frames a candid smile between the newlyweds. A birdcage veil, textured wrap and vivid boutonniere add small, personal details to the portrait.",
    layout: "gallery-placement-wedding",
  },
  runner: {
    id: "owner-amber-floral-table-runner",
    image: assetPath("mercury-attachments/gardenia-amber-floral-table-runner.jpg"),
    title: "Amber Flowers, Flowing Linen",
    category: "Florals & details",
    alt: "A long wooden reception table with flowing white fabric, gold candle stands in clear glass, orange and pale rose arrangements, green napkins and wooden cross-back chairs",
    note: "Orange flowers and pale roses repeat between gold candle stands along a loosely draped white runner. Warm wood and green napkins keep the rich palette grounded.",
    layout: "gallery-placement-table",
  },
  mirror: {
    id: "owner-antique-mirror-sweetheart",
    image: assetPath("mercury-attachments/gardenia-antique-mirror-sweetheart.jpg"),
    title: "A Table for Two, Reflected in Gold",
    category: "Celebrations",
    alt: "A wooden sweetheart table with orange and cream flowers, gold taper candleholders and two round-backed gold chairs in front of an antique mirror and distressed white shutters",
    note: "An antique mirror and weathered shutters frame two sculptural gold chairs. Low flowers in orange, cream and deep red repeat across the tabletop and around the mirror.",
    layout: "gallery-placement-stage",
  },
} satisfies Record<string, GalleryMoment>;

export const keepsakePhotoList: GalleryMoment[] = Object.values(keepsakePhotos);
const photos = keepsakePhotos;
const collections: Array<GalleryAlbum & { photoIds: string[] }> = [
  {
    id: "moments-made-personal", title: "Moments, Made Personal",
    description: "A greenery-framed sweetheart table, a purple bouquet portrait and a vintage-car smile. Separate wedding moments connected by personal details, not a single event story.",
    category: "Weddings", coverId: photos.ivy.id, published: true,
    className: "owner-keepsake-weddings-collection",
    photoIds: [photos.ivy.id, photos.portrait.id, photos.getaway.id],
  },
  {
    id: "candlelight-wood-and-winter", title: "Candlelight, Wood & Winter",
    description: "Poinsettias in a timber ceremony setting and an antique-mirrored sweetheart table: warm materials, candlelight and expressive floral frames. The photographs are separate design references.",
    category: "Celebrations", coverId: photos.mirror.id, published: true,
    className: "owner-keepsake-settings-collection",
    photoIds: [photos.chapel.id, photos.ballroom.id, photos.mirror.id],
  },
  {
    id: "petals-around-the-moment", title: "Petals Around the Moment",
    description: "A white-flower cake setting and an amber-colored table runner explore two ways to frame a celebration with flowers. Separate studies in scale, contrast and texture.",
    category: "Florals & details", coverId: photos.cake.id, published: true,
    className: "owner-keepsake-details-collection",
    photoIds: [photos.cake.id, photos.runner.id],
  },
];

export function includeKeepsakePhotos(library: GalleryLibrary): GalleryLibrary {
  if (library.appliedPhotoBatches?.includes(keepsakePhotoRelease)) return library;
  // Replace only the original remote rendition, retaining its album and all owner copy.
  const existingEntries = library.entries.map(entry => entry.id === "ballroom"
    && entry.image === "https://static.wixstatic.com/media/ee1cab_fb66d55585664cd3855ad214c0b8eb4e~mv2.jpeg"
    ? { ...entry, image: photos.ballroom.image } : entry);
  const entries: GalleryEntry[] = [];
  const albums: GalleryAlbum[] = [];
  for (const { photoIds, ...album } of collections) {
    const missing = keepsakePhotoList.filter(photo => photoIds.includes(photo.id)
      && !existingEntries.some(entry => entry.id === photo.id || entry.image === photo.image));
    if (!missing.length) continue;
    if (!library.albums.some(existing => existing.id === album.id)) albums.push(album);
    entries.push(...missing.map(photo => ({ ...photo, published: true, galleryId: album.id, className: `portfolio-photo-${photo.id}` })));
  }
  // Apply once so later edits, unpublishing and deletions remain authoritative.
  return {
    ...library, albums: [...albums, ...library.albums], entries: [...entries, ...existingEntries],
    appliedPhotoBatches: [...(library.appliedPhotoBatches || []), keepsakePhotoRelease],
  };
}
