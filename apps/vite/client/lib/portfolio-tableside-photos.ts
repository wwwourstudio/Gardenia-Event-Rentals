import { assetPath } from "./assetPath";
import type { GalleryMoment } from "./gallery-portfolio";
import type { GalleryAlbum, GalleryEntry, GalleryLibrary } from "./gallery-store";

// Original uploaded photographs; collections describe design themes, not a shared event.
export const tablesidePhotoRelease = "gardenia-owner-photos-08";
export const tablesidePhotos = {
  woodland: {
    id: "owner-woodland-driftwood-table",
    image: assetPath("mercury-attachments/gardenia-woodland-driftwood-table.jpg"),
    title: "A Table Among the Trees",
    category: "Celebrations",
    alt: "An outdoor table beneath trees with sculptural pale driftwood, a gold candelabra, amber goblets, green pears and layered white plates",
    note: "Pale driftwood and gold candlelight rise above amber glass and green fruit, bringing woodland texture to a long outdoor table.",
    layout: "gallery-placement-table",
  },
  lanternTable: {
    id: "owner-sage-gold-lantern-table",
    image: assetPath("mercury-attachments/gardenia-sage-gold-lantern-table.jpg"),
    title: "Sage Linen, Golden Light",
    category: "Celebrations",
    alt: "A round white reception table with gold chargers, folded sage napkins, a gold lantern with greenery and amber votives, surrounded by wooden cross-back chairs",
    note: "Sage napkins soften gold chargers, while a lantern and small amber votives create a compact center for the round table.",
    layout: "gallery-placement-dinner",
  },
  headTable: {
    id: "owner-purple-greenery-head-table",
    image: assetPath("mercury-attachments/gardenia-purple-greenery-head-table.jpg"),
    title: "Purple Flowers, Trailing Greenery",
    category: "Weddings",
    alt: "A pale-draped wedding head table with a cascading garland of purple flowers and eucalyptus, tall glass candle cylinders and silver chairs against a whitewashed brick wall",
    note: "Purple blooms and eucalyptus follow the table edge and spill toward the floor, with tall glass candle cylinders adding height against whitewashed brick.",
    layout: "gallery-placement-wedding",
  },
  centerpiece: {
    id: "owner-red-rose-hydrangea-centerpiece",
    image: assetPath("mercury-attachments/gardenia-red-rose-hydrangea-centerpiece.jpg"),
    title: "One Red Rose, a Softer Surround",
    category: "Florals & details",
    alt: "A low centerpiece of a red rose, a pale blush rose, white hydrangeas and long green leaves in a square textured silver-toned vase beside wine glasses",
    note: "A vivid red rose anchors pale hydrangeas and blush petals, with loose green leaves extending beyond a textured square vase.",
    layout: "gallery-placement-detail",
  },
  blushSeat: {
    id: "owner-blush-floral-scalloped-loveseat",
    image: assetPath("mercury-attachments/gardenia-blush-floral-scalloped-loveseat.jpg"),
    title: "Blush Flowers, a Scalloped Seat",
    category: "Celebrations",
    alt: "An ivory scalloped loveseat behind abundant white and pink flowers, flanked by tall floral arrangements against blue-lit draping",
    note: "Soft pink and ivory flowers surround a scalloped loveseat, with cool blue-lit draping setting off the warm floral palette.",
    layout: "gallery-placement-stage",
  },
  bouquet: {
    id: "owner-couple-white-rose-bouquet",
    image: assetPath("mercury-attachments/gardenia-couple-white-rose-bouquet.jpg"),
    title: "An Embrace in White Roses",
    category: "Weddings",
    alt: "A wedding couple leaning close together as the bride holds a rounded bouquet of white roses and hydrangeas with exposed green stems",
    note: "White roses and hydrangeas gather into a rounded bouquet, held close in a quiet moment between the couple.",
    layout: "gallery-placement-portrait",
  },
  placeSetting: {
    id: "owner-gold-charger-sage-place-setting",
    image: assetPath("mercury-attachments/gardenia-gold-charger-sage-place-setting.jpg"),
    title: "Sage at the Wooden Table",
    category: "Florals & details",
    alt: "An overhead view of a gold rope-edged charger, a folded sage napkin and a small green place marker on a wooden table with cut-glass stemware and greenery",
    note: "A sage napkin and small green place marker sit against a rope-edged gold charger, with warm wood and cut glass completing the setting.",
    layout: "gallery-placement-candlelight",
  },
  cake: {
    id: "owner-white-cake-greenery-wood-table",
    image: assetPath("mercury-attachments/gardenia-white-cake-greenery-wood-table.jpg"),
    title: "White Icing, a Trace of Green",
    category: "Florals & details",
    alt: "A white tiered cake with leafy greenery on a round wooden stand, displayed on a wood table against white paneling with monogrammed napkins nearby",
    note: "A leafy line circles a white tiered cake, echoing the greenery beneath its wooden stand without covering the simple icing texture.",
    layout: "gallery-placement-finale",
  },
  blueSweetheart: {
    id: "owner-blue-burgundy-orchid-sweetheart",
    image: assetPath("mercury-attachments/gardenia-blue-burgundy-orchid-sweetheart.jpg"),
    title: "Blue Roses, Cascading Orchids",
    category: "Weddings",
    alt: "A white sweetheart table and ornate loveseat framed by white orchids, blue roses and burgundy flowers, with a matching floral canopy against sheer white draping",
    note: "Blue roses and deep burgundy flowers punctuate white orchids, connecting the table flowers with the canopy above the sweetheart seat.",
    layout: "gallery-placement-ceremony",
  },
  ivoryCanopy: {
    id: "owner-ivory-crystal-canopy-loveseat",
    image: assetPath("mercury-attachments/gardenia-ivory-crystal-canopy-loveseat.jpg"),
    title: "Ivory Blooms Above an Ornate Seat",
    category: "Celebrations",
    alt: "An ornate ivory tufted loveseat beneath a canopy of pale flowers and hanging crystal-like bead strands, set against gold-toned drapes with blue accent lighting",
    note: "Pale flowers and hanging bead strands form a canopy above an ornate ivory seat, with gold-toned draping and cool light adding contrast.",
    layout: "gallery-placement-panorama",
  },
} satisfies Record<string, GalleryMoment>;

export const tablesidePhotoList: GalleryMoment[] = Object.values(tablesidePhotos);
const photos = tablesidePhotos;
const collections: Array<GalleryAlbum & { photoIds: string[] }> = [
  {
    id: "woodland-tables-and-sage-details",
    title: "Woodland Tables & Sage Details",
    description: "Driftwood beneath the trees, a lantern-centered round table, a sage place setting and a greenery-trimmed cake. Separate portfolio views exploring natural texture, warm gold and quiet green details.",
    category: "Celebrations", coverId: photos.woodland.id, published: true,
    className: "owner-woodland-sage-collection",
    photoIds: [photos.woodland.id, photos.lanternTable.id, photos.placeSetting.id, photos.cake.id],
  },
  {
    id: "flowers-close-to-the-moment",
    title: "Flowers Close to the Moment",
    description: "A purple floral head table, a red-rose centerpiece and a white bridal bouquet. Three different scenes considering flowers at the table and in the moments held close.",
    category: "Weddings", coverId: photos.bouquet.id, published: true,
    className: "owner-flowers-close-collection",
    photoIds: [photos.bouquet.id, photos.headTable.id, photos.centerpiece.id],
  },
  {
    id: "sweetheart-seats-and-floral-canopies",
    title: "Sweetheart Seats & Floral Canopies",
    description: "A scalloped loveseat surrounded by blush flowers, blue roses with cascading orchids, and an ivory floral canopy above an ornate seat. Three distinct focal points, not one event.",
    category: "Celebrations", coverId: photos.blushSeat.id, published: true,
    className: "owner-sweetheart-canopies-collection",
    photoIds: [photos.blushSeat.id, photos.blueSweetheart.id, photos.ivoryCanopy.id],
  },
];

export function includeTablesidePhotos(library: GalleryLibrary): GalleryLibrary {
  if (library.appliedPhotoBatches?.includes(tablesidePhotoRelease)) return library;
  const additions: GalleryEntry[] = [];
  const albums: GalleryAlbum[] = [];
  for (const { photoIds, ...album } of collections) {
    const missing = tablesidePhotoList.filter(photo => photoIds.includes(photo.id)
      && !library.entries.some(entry => entry.id === photo.id || entry.image === photo.image));
    if (!missing.length) continue;
    // Keep owner-edited collections, including hidden collections, unchanged.
    if (!library.albums.some(existing => existing.id === album.id)) albums.push(album);
    additions.push(...missing.map(photo => ({ ...photo, published: true, galleryId: album.id, className: `portfolio-photo-${photo.id}` })));
  }
  return {
    ...library,
    albums: [...albums, ...library.albums],
    entries: [...additions, ...library.entries],
    appliedPhotoBatches: [...(library.appliedPhotoBatches || []), tablesidePhotoRelease],
  };
}
