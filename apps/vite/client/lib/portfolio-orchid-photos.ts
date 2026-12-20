import { assetPath } from "./assetPath";
import type { GalleryMoment } from "./gallery-portfolio";
import type { GalleryAlbum, GalleryEntry, GalleryLibrary } from "./gallery-store";

// Owner-uploaded photographs grouped by design theme, not by a presumed event.
export const orchidPhotoRelease = "gardenia-owner-photos-09";
export const orchidPhotos = {
  greeneryWall: {
    id: "owner-rose-framed-greenery-wall",
    image: assetPath("mercury-attachments/floral-greenery-wall.jpg"),
    title: "A Garden Wall, Framed in Roses",
    category: "Celebrations",
    alt: "A green foliage backdrop framed with white, blush and pink flowers and a gold script wedding sign",
    note: "A border of pale roses and bright pink accents softens a green foliage wall, leaving room for a personal gold script sign.",
    layout: "gallery-placement-panorama",
  },
  goldOrchid: {
    id: "owner-cascading-orchid-gold-centerpiece",
    image: assetPath("mercury-attachments/cascading-orchid-gold-centerpiece.jpg"),
    title: "White Orchids, a Golden Line",
    category: "Florals & details",
    alt: "Cascading white orchids on a tall fluted gold stand above a reception table with gold chargers, low white flowers and candle cylinders",
    note: "White orchids fall around a slender gold stand, while low white arrangements and amber votives bring the composition back to the table.",
    layout: "gallery-placement-detail",
  },
  industrialAisle: {
    id: "owner-industrial-ceremony-suspended-florals",
    image: assetPath("mercury-attachments/industrial-ceremony-suspended-florals.jpg"),
    title: "Flowers Above the Aisle",
    category: "Weddings",
    alt: "A white ceremony aisle bordered by floral arrangements on tall stands beneath a suspended installation of roses and greenery in an industrial interior",
    note: "An overhead floral installation and repeated aisle arrangements frame the ceremony within exposed beams, broad windows and an industrial room.",
    layout: "gallery-placement-ceremony",
  },
  orchidDining: {
    id: "owner-intimate-dining-white-orchids",
    image: assetPath("mercury-attachments/intimate-dining-white-orchids.jpg"),
    title: "White Orchids, Dark Linen",
    category: "Celebrations",
    alt: "An intimate dining room with patterned walls, black table linens, gold chargers and tall cascading white orchid arrangements",
    note: "Cascading white orchids stand out against dark linen and patterned walls, with low floral arrangements echoing their pale palette.",
    layout: "gallery-placement-dinner",
  },
  brickSweetheart: {
    id: "owner-brick-backdrop-sweetheart-garland",
    image: assetPath("mercury-attachments/brick-backdrop-sweetheart-garland.jpg"),
    title: "Soft Flowers Against Warm Brick",
    category: "Weddings",
    alt: "A white-draped sweetheart table with blush flowers, trailing eucalyptus and taper candles against a brick wall hung with warm bulbs",
    note: "Blush flowers and long eucalyptus branches soften a white-draped table, with exposed brick and hanging bulbs adding warmth behind it.",
    layout: "gallery-placement-table",
  },
  weddingPartyBouquets: {
    id: "owner-burgundy-white-wedding-party-bouquets",
    image: assetPath("mercury-attachments/burgundy-white-wedding-party-bouquets.jpg"),
    title: "Burgundy Blooms, Gathered Together",
    category: "Weddings",
    alt: "A bride in white and attendants in burgundy holding loose bouquets of deep red and white flowers with fern-like greenery",
    note: "Deep burgundy flowers, white blooms and branching greenery repeat across the bouquets, connecting the wedding party without a rigid outline.",
    layout: "gallery-placement-wedding",
  },
  blueSweetheart: {
    // This photograph already belongs to the preceding upload release. Reuse
    // its identity so an existing gallery entry and owner edits are preserved.
    id: "owner-blue-burgundy-orchid-sweetheart",
    image: assetPath("mercury-attachments/blue-burgundy-sweetheart-stage.jpg"),
    title: "Blue Roses, Cascading Orchids",
    category: "Weddings",
    alt: "A white curved sweetheart table and ornate loveseat beneath a canopy of white orchids, blue roses and burgundy flowers against sheer white draping",
    note: "Blue roses and burgundy blooms punctuate the white orchids above and below a sweetheart seat, with turquoise linen at either side.",
    layout: "gallery-placement-stage",
  },
  mirroredTables: {
    id: "owner-mirrored-gold-tables-orchid-florals",
    image: assetPath("mercury-attachments/mirrored-gold-tables-orchid-florals.jpg"),
    title: "Reflections in Gold & Petals",
    category: "Celebrations",
    alt: "Curving mirrored gold tables with tall white and pale pink floral arrangements, vivid fuchsia orchids and glass floating candle holders in a ballroom",
    note: "Mirrored gold tables reflect glass candle holders and layered pale flowers, while vivid fuchsia orchids introduce a sharper note of color.",
    layout: "gallery-placement-opening",
  },
  bridalDetails: {
    id: "owner-burgundy-bridal-bouquet-shoes",
    image: assetPath("mercury-attachments/burgundy-bridal-bouquet-shoes.jpg"),
    title: "The Bouquet Before the Aisle",
    category: "Florals & details",
    alt: "A burgundy and white bridal bouquet with loose greenery beside white pointed-toe bridal shoes on a stone ledge, with a wedding dress in the background",
    note: "A burgundy-and-white bouquet rests beside white bridal shoes, its loose green branches extending across the textured stone ledge.",
    layout: "gallery-placement-finale",
  },
  candlelitPortrait: {
    id: "owner-wedding-portrait-candlelit-floral-stage",
    image: assetPath("mercury-attachments/wedding-portrait-candlelit-floral-stage.jpg"),
    title: "An Embrace Among the Candlelight",
    category: "Weddings",
    alt: "A wedding couple kissing in front of white floral installations with red accents, geometric frames and candles in glass cylinders on gold stands",
    note: "White flowers, a few deep red accents and candle cylinders surround a wedding portrait, with geometric frames giving the backdrop definition.",
    layout: "gallery-placement-portrait",
  },
} satisfies Record<string, GalleryMoment>;

export const orchidPhotoList: GalleryMoment[] = Object.values(orchidPhotos);
const photos = orchidPhotos;
const collections: Array<GalleryAlbum & { photoIds: string[] }> = [
  {
    id: "orchids-gold-and-gathering",
    title: "Orchids, Gold & Gathering",
    description: "Cascading white orchids, intimate dark-linen dining and mirrored gold tables with fuchsia accents. Three separate portfolio scenes exploring height, light and contrast.",
    category: "Celebrations", coverId: photos.orchidDining.id, published: true,
    className: "owner-orchid-gathering-collection",
    photoIds: [photos.orchidDining.id, photos.goldOrchid.id, photos.mirroredTables.id],
  },
  {
    id: "aisles-garden-walls-and-sweetheart-settings",
    title: "Aisles & Personal Backdrops",
    description: "A suspended ceremony installation, a rose-framed greenery wall, a brick-backed sweetheart table and a candlelit wedding portrait. Distinct settings united by flowers that frame a personal moment.",
    category: "Weddings", coverId: photos.industrialAisle.id, published: true,
    className: "owner-personal-backdrops-collection",
    photoIds: [photos.industrialAisle.id, photos.greeneryWall.id, photos.brickSweetheart.id, photos.candlelitPortrait.id, photos.blueSweetheart.id],
  },
  {
    id: "burgundy-bouquets-and-bridal-details",
    title: "Burgundy Bouquets & Bridal Details",
    description: "Deep red and white blooms with loose greenery, held together by a wedding party and studied beside bridal shoes. Two views of a richly contrasting floral direction.",
    category: "Florals & details", coverId: photos.weddingPartyBouquets.id, published: true,
    className: "owner-burgundy-bridal-collection",
    photoIds: [photos.weddingPartyBouquets.id, photos.bridalDetails.id],
  },
];

export function includeOrchidPhotos(library: GalleryLibrary): GalleryLibrary {
  if (library.appliedPhotoBatches?.includes(orchidPhotoRelease)) return library;
  const additions: GalleryEntry[] = [];
  const albums: GalleryAlbum[] = [];
  for (const { photoIds, ...album } of collections) {
    const missing = orchidPhotoList.filter(photo => photoIds.includes(photo.id)
      && !library.entries.some(entry => entry.id === photo.id || entry.image === photo.image));
    if (!missing.length) continue;
    if (!library.albums.some(existing => existing.id === album.id)) albums.push(album);
    additions.push(...missing.map(photo => ({ ...photo, published: true, galleryId: album.id, className: `portfolio-photo-${photo.id}` })));
  }
  return {
    ...library,
    albums: [...albums, ...library.albums],
    entries: [...additions, ...library.entries],
    appliedPhotoBatches: [...(library.appliedPhotoBatches || []), orchidPhotoRelease],
  };
}
