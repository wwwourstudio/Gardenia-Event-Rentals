import { assetPath } from "./assetPath";
import type { GalleryMoment } from "./gallery-portfolio";
import type { GalleryAlbum, GalleryEntry, GalleryLibrary } from "./gallery-store";

// Owner-supplied images. Collections connect visual ideas, not unverified events.
export const gatheringPhotoRelease = "gardenia-owner-photos-04";
export const gatheringPhotos = {
  sweetheartToast: {
    id: "owner-sweetheart-toast",
    image: assetPath("mercury-attachments/gardenia-sweetheart-toast.jpg"),
    title: "A Toast for Two",
    category: "Weddings",
    alt: "A newlywed couple kissing and holding wine glasses behind a wooden sweetheart table with dark plates and amber goblets",
    note: "Warm wood, amber glass, and a little space for a shared toast.",
    layout: "gallery-placement-newlyweds",
  },
  orchids: {
    id: "owner-cascading-orchid-centerpiece",
    image: assetPath("mercury-attachments/gardenia-cascading-orchid-centerpiece.jpg"),
    title: "Orchids, Falling Softly",
    category: "Florals & details",
    alt: "Cascading white orchids on a tall gold pedestal above a champagne-colored table with low white flowers, glass candle vessels and gold chairs",
    note: "White orchids soften a slender gold pedestal, with smaller blooms gathered at table level.",
    layout: "gallery-placement-detail",
  },
  autumnFlorals: {
    id: "owner-autumn-gold-florals",
    image: assetPath("mercury-attachments/gardenia-autumn-gold-florals.jpg"),
    title: "Amber, Crimson & Gold",
    category: "Florals & details",
    alt: "Yellow and orange flowers, deep red blooms and trailing greenery in a tall sculptural gold vase above an ivory reception table against dark draping",
    note: "Amber and crimson flowers carry the color; dark draping gives their natural shapes definition.",
    layout: "gallery-placement-candlelight",
  },
  ballroomTable: {
    id: "owner-candlelit-ballroom-table",
    image: assetPath("mercury-attachments/gardenia-candlelit-ballroom-table.jpg"),
    title: "An Ivory Evening",
    category: "Celebrations",
    alt: "A long reception table lined with low white flowers and tall glass candelabras, with upholstered oval-back chairs in an ornate cream and gold ballroom",
    note: "A low line of ivory flowers and fine candle silhouettes follow the length of an ornate room.",
    layout: "gallery-placement-opening",
  },
  newlyweds: {
    id: "owner-newlyweds-floral-stage",
    image: assetPath("mercury-attachments/gardenia-newlyweds-floral-stage.jpg"),
    title: "Their Moment in Bloom",
    category: "Weddings",
    alt: "Newlyweds standing on a white and gold patterned dance floor in front of a flower-covered stage with gold arches and blush-lit draping",
    note: "Blush light, gold arches, and abundant flowers frame a moment for the newlyweds.",
    layout: "gallery-placement-wedding",
  },
  foliageReception: {
    id: "owner-foliage-crossback-reception",
    image: assetPath("mercury-attachments/gardenia-foliage-crossback-reception.jpg"),
    title: "Greenery Above the Table",
    category: "Celebrations",
    alt: "Airy white flowers and trailing foliage on tall open gold stands above black reception tables with gold chargers, clear goblets and wooden cross-back chairs",
    note: "Open gold stands lift white flowers and trailing foliage above dark linens and warm wooden chairs.",
    layout: "gallery-placement-dinner",
  },
  gardenTable: {
    id: "owner-jewel-tone-garden-table",
    image: assetPath("mercury-attachments/gardenia-jewel-tone-garden-table.jpg"),
    title: "Color in the Garden",
    category: "Florals & details",
    alt: "An outdoor wooden table with deep pink and red flowers, peach roses, a pink runner, patterned floral china and textured pink drinking glasses",
    note: "Jewel-toned flowers, patterned china, and rose-colored glass bring a playful rhythm to the table.",
    layout: "gallery-placement-table",
  },
  turquoiseReception: {
    id: "owner-turquoise-floral-reception",
    image: assetPath("mercury-attachments/gardenia-turquoise-floral-reception.jpg"),
    title: "A Bright Note of Blue",
    category: "Florals & details",
    alt: "White, blue and red flowers on tall open gold stands above turquoise reception linens, gold runners and white chairs, with matching low floral arrangements",
    note: "Turquoise linen sets a vivid foundation for white flowers, red accents, and slender gold frames.",
    layout: "gallery-placement-portrait",
  },
  chandelierStage: {
    id: "owner-chandelier-sweetheart-stage",
    image: assetPath("mercury-attachments/gardenia-chandelier-sweetheart-stage.jpg"),
    title: "Beneath a Crystal Canopy",
    category: "Celebrations",
    alt: "A gold-trimmed ivory sweetheart loveseat beneath a crystal chandelier, surrounded by blush draping, gold arches and cascading white and pale pink flowers",
    note: "A crystal canopy and repeated gold arches frame a sweetheart seat in layers of pale flowers.",
    layout: "gallery-placement-stage",
  },
  shellSettee: {
    id: "owner-shell-settee-floral-setting",
    image: assetPath("mercury-attachments/gardenia-shell-settee-floral-setting.jpg"),
    title: "A Seat Among the Flowers",
    category: "Celebrations",
    alt: "A pale shell-back settee in front of sheer curtains, surrounded by abundant ivory and peach flowers, greenery and pillar candles",
    note: "A curved settee sits within a garden of ivory and peach blooms, with soft window light behind.",
    layout: "gallery-placement-finale",
  },
} satisfies Record<string, GalleryMoment>;

export const gatheringPhotoList: GalleryMoment[] = Object.values(gatheringPhotos);
const photos = gatheringPhotos;
const collections: Array<GalleryAlbum & { photoIds: string[] }> = [
  {
    id: "sweetheart-moments-in-bloom",
    title: "A Moment for Two",
    description: "A quiet toast at a wooden sweetheart table and newlyweds framed by a floral stage. Two wedding moments, with the people at the center.",
    category: "Weddings", coverId: photos.sweetheartToast.id, published: true,
    className: "owner-sweetheart-moments-collection",
    photoIds: [photos.sweetheartToast.id, photos.newlyweds.id],
  },
  {
    id: "gold-and-bloom-color-studies",
    title: "Gold & Bloom: Color Studies",
    description: "Cascading white orchids, amber and crimson florals, a jewel-toned garden table, and turquoise reception linen. Four distinct directions for flowers and color.",
    category: "Florals & details", coverId: photos.gardenTable.id, published: true,
    className: "owner-gold-bloom-collection",
    photoIds: [photos.gardenTable.id, photos.orchids.id, photos.autumnFlorals.id, photos.turquoiseReception.id],
  },
  {
    id: "ivory-flowers-two-table-stories",
    title: "Ivory Flowers, Two Table Stories",
    description: "Low white flowers and glass candelabras in an ornate ballroom; airy foliage above black linen and wooden chairs. Contrasting reception inspiration, not a single event.",
    category: "Celebrations", coverId: photos.ballroomTable.id, published: true,
    className: "owner-ivory-table-stories-collection",
    photoIds: [photos.ballroomTable.id, photos.foliageReception.id],
  },
  {
    id: "sweetheart-seats-and-floral-scenes",
    title: "Sweetheart Seats & Floral Scenes",
    description: "A chandelier-lit stage and a flower-framed shell-back settee. Two studies in making a welcoming focal point with seating, light, and blooms.",
    category: "Celebrations", coverId: photos.chandelierStage.id, published: true,
    className: "owner-sweetheart-scenes-collection",
    photoIds: [photos.chandelierStage.id, photos.shellSettee.id],
  },
];

export function includeGatheringPhotos(library: GalleryLibrary): GalleryLibrary {
  if (library.appliedPhotoBatches?.includes(gatheringPhotoRelease)) return library;
  const additions: GalleryEntry[] = [];
  const newAlbums: GalleryAlbum[] = [];
  for (const { photoIds, ...album } of collections) {
    const missing = gatheringPhotoList.filter(photo => photoIds.includes(photo.id)
      && !library.entries.some(entry => entry.id === photo.id || entry.image === photo.image));
    if (!missing.length) continue;
    // Never republish or overwrite an existing owner-edited collection.
    if (!library.albums.some(existing => existing.id === album.id)) newAlbums.push(album);
    additions.push(...missing.map(photo => ({ ...photo, published: true, galleryId: album.id, className: `portfolio-photo-${photo.id}` })));
  }
  return {
    ...library,
    albums: [...newAlbums, ...library.albums],
    entries: [...additions, ...library.entries],
    appliedPhotoBatches: [...(library.appliedPhotoBatches || []), gatheringPhotoRelease],
  };
}
