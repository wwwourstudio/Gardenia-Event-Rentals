import { assetPath } from "./assetPath";
import type { GalleryMoment } from "./gallery-portfolio";
import type { GalleryAlbum, GalleryEntry, GalleryLibrary } from "./gallery-store";

// Authorized owner photography, grouped by visible design details, not presumed events.
export const botanicalPhotoRelease = "gardenia-owner-photos-05";
export const botanicalPhotos = {
  crimsonRoses: {
    id: "owner-crimson-ivory-rose-detail",
    image: assetPath("mercury-attachments/gardenia-crimson-ivory-rose-detail.jpg"),
    title: "Crimson, Ivory & Morning Dew",
    category: "Florals & details",
    alt: "Close-up of deep red and ivory roses with water droplets, eucalyptus leaves and tiny white filler flowers",
    note: "Crimson roses bring depth to ivory petals, fresh green leaves, and delicate white flowers.",
    layout: "gallery-placement-detail",
  },
  lanternRoses: {
    id: "owner-blush-rose-lantern-table",
    image: assetPath("mercury-attachments/gardenia-blush-rose-lantern-table.jpg"),
    title: "Blush Around the Lantern",
    category: "Florals & details",
    alt: "Blush and peach roses, small pink flowers and eucalyptus gathered around a black metal lantern beside a wooden table-five sign",
    note: "Soft roses and rounded eucalyptus leaves gather at the base of a dark, openwork lantern.",
    layout: "gallery-placement-portrait",
  },
  whiteCeremony: {
    id: "owner-white-floral-ceremony-arch",
    image: assetPath("mercury-attachments/gardenia-white-floral-ceremony-arch.jpg"),
    title: "Vows in a Garden of White",
    category: "Weddings",
    alt: "A couple exchanging vows beneath a rectangular white floral arch, with abundant white aisle flowers and curved garden architecture behind them",
    note: "White aisle flowers lead toward a flower-covered arch, leaving the couple at the center.",
    layout: "gallery-placement-ceremony",
  },
  proposal: {
    id: "owner-blue-hour-floral-proposal",
    image: assetPath("mercury-attachments/gardenia-blue-hour-floral-proposal.jpg"),
    title: "A Question Beneath the Flowers",
    category: "Celebrations",
    alt: "A person kneeling to propose beneath a pale floral arch, surrounded by flowers and glass candle cylinders against a blue-lit outdoor wall",
    note: "Pale flowers, candlelight, and a blue-lit backdrop frame a proposal on garden steps.",
    layout: "gallery-placement-wedding",
  },
  candelabra: {
    id: "owner-glass-candelabra-ivory-flowers",
    image: assetPath("mercury-attachments/gardenia-glass-candelabra-ivory-flowers.jpg"),
    title: "The Clear Line of Candlelight",
    category: "Celebrations",
    alt: "A tall clear candelabra above low ivory roses and hydrangeas, floating candles and a white place setting in a warmly lit holiday ballroom",
    note: "Fine candle silhouettes rise above low ivory flowers, with a place setting kept clear below.",
    layout: "gallery-placement-candlelight",
  },
  pampas: {
    id: "owner-pampas-crimson-floral-backdrop",
    image: assetPath("mercury-attachments/gardenia-pampas-crimson-floral-backdrop.jpg"),
    title: "Pampas, Petals & Open Space",
    category: "Florals & details",
    alt: "Two asymmetrical arrangements of cream pampas plumes, red roses and pink flowers on green turf in front of ivory draping",
    note: "Feathery pampas and bright roses frame an open center against soft ivory draping.",
    layout: "gallery-placement-stage",
  },
  holidayTable: {
    id: "owner-holiday-candlelit-banquet",
    image: assetPath("mercury-attachments/gardenia-holiday-candlelit-banquet.jpg"),
    title: "A Long Table, a Warm Welcome",
    category: "Celebrations",
    alt: "A long ivory reception table lined with white flowers and tall clear candelabras, with decorated Christmas trees and garlands in a cream and gold room",
    note: "Repeating flowers and candlelight follow a long banquet table through a festive room.",
    layout: "gallery-placement-opening",
  },
  cake: {
    id: "owner-white-rose-cake-table",
    image: assetPath("mercury-attachments/gardenia-white-rose-cake-table.jpg"),
    title: "The Sweetest Floral Detail",
    category: "Celebrations",
    alt: "A tiered white cake with pale floral decorations on a round ivory-covered table, with a cascading white rose arrangement and small gold votive holders",
    note: "A white cake, a cascade of roses, and small golden accents make a softly layered focal point.",
    layout: "gallery-placement-table",
  },
  pergola: {
    id: "owner-garden-pergola-floral-garland",
    image: assetPath("mercury-attachments/gardenia-garden-pergola-floral-garland.jpg"),
    title: "A Garland in the Garden",
    category: "Weddings",
    alt: "A white open-air pergola decorated with a purple floral and greenery garland and a hanging chandelier beneath a bright blue sky",
    note: "Purple flowers and trailing greenery follow the clean lines of a white garden pergola.",
    layout: "gallery-placement-panorama",
  },
  bouquet: {
    id: "owner-white-anemone-fern-bouquet",
    image: assetPath("mercury-attachments/gardenia-white-anemone-fern-bouquet.jpg"),
    title: "White Petals, Wild Green Lines",
    category: "Weddings",
    alt: "A hand-held bridal bouquet of white anemones with dark centers, pale roses, white dahlias, eucalyptus and long green fern fronds",
    note: "Dark-centered white flowers and pale roses nestle among eucalyptus and sweeping fern fronds.",
    layout: "gallery-placement-finale",
  },
} satisfies Record<string, GalleryMoment>;

export const botanicalPhotoList: GalleryMoment[] = Object.values(botanicalPhotos);
const photos = botanicalPhotos;
const collections: Array<GalleryAlbum & { photoIds: string[] }> = [
  {
    id: "garden-vows-and-bridal-flowers",
    title: "Garden Vows & Bridal Flowers",
    description: "An all-white ceremony, a garland-trimmed pergola, and a fern-filled bridal bouquet. Three separate studies in bringing flowers into an open-air celebration.",
    category: "Weddings", coverId: photos.whiteCeremony.id, published: true,
    className: "owner-garden-vows-collection",
    photoIds: [photos.whiteCeremony.id, photos.pergola.id, photos.bouquet.id],
  },
  {
    id: "roses-leaves-and-pampas",
    title: "Roses, Leaves & Pampas",
    description: "Crimson rose details, a blush-flowered lantern, and sculptural pampas beside ivory draping. Color and texture explored at three different scales.",
    category: "Florals & details", coverId: photos.crimsonRoses.id, published: true,
    className: "owner-roses-texture-collection",
    photoIds: [photos.crimsonRoses.id, photos.lanternRoses.id, photos.pampas.id],
  },
  {
    id: "candlelit-holiday-tables",
    title: "Candlelit Holiday Tables",
    description: "Ivory flowers, slender clear candelabras, and the warmth of a festive room. A closer look at the table and a wider view of its rhythm.",
    category: "Celebrations", coverId: photos.holidayTable.id, published: true,
    className: "owner-holiday-candlelight-collection",
    photoIds: [photos.holidayTable.id, photos.candelabra.id],
  },
  {
    id: "milestones-framed-in-flowers",
    title: "Milestones Framed in Flowers",
    description: "A flower-framed proposal and a rose-adorned cake table. Separate celebrations, each with one meaningful focal point.",
    category: "Celebrations", coverId: photos.proposal.id, published: true,
    className: "owner-floral-milestones-collection",
    photoIds: [photos.proposal.id, photos.cake.id],
  },
];

export function includeBotanicalPhotos(library: GalleryLibrary): GalleryLibrary {
  if (library.appliedPhotoBatches?.includes(botanicalPhotoRelease)) return library;
  const additions: GalleryEntry[] = [];
  const albums: GalleryAlbum[] = [];
  for (const { photoIds, ...album } of collections) {
    const missing = botanicalPhotoList.filter(photo => photoIds.includes(photo.id)
      && !library.entries.some(entry => entry.id === photo.id || entry.image === photo.image));
    if (!missing.length) continue;
    // Keep existing owner edits, visibility and removals intact on subsequent loads.
    if (!library.albums.some(existing => existing.id === album.id)) albums.push(album);
    additions.push(...missing.map(photo => ({ ...photo, published: true, galleryId: album.id, className: `portfolio-photo-${photo.id}` })));
  }
  return {
    ...library,
    albums: [...albums, ...library.albums],
    entries: [...additions, ...library.entries],
    appliedPhotoBatches: [...(library.appliedPhotoBatches || []), botanicalPhotoRelease],
  };
}
