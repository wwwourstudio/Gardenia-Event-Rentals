import { assetPath } from "./assetPath";
import type { GalleryMoment } from "./gallery-portfolio";
import type { GalleryAlbum, GalleryEntry, GalleryLibrary } from "./gallery-store";

// Owner-supplied portfolio additions, curated from the visible photographs.
// These collections group design ideas, not necessarily a single event.
export const additionalPortfolioRelease = "gardenia-owner-photos-03";
export const additionalPortfolioPhotos = {
  ranunculus: {
    id: "owner-pink-ranunculus-floral-detail",
    image: assetPath("mercury-attachments/gardenia-pink-ranunculus-floral-detail.jpg"),
    title: "Petals in Pink & Coral",
    category: "Florals & details",
    alt: "Layered blush and ivory ranunculus, pink tulips, coral flowers and green foliage beside a dark wooden sign",
    note: "Pale, finely layered petals meet vivid pink and coral accents against dark wood.",
    layout: "gallery-placement-detail",
  },
  festiveBanquet: {
    id: "owner-festive-candlelit-banquet",
    image: assetPath("mercury-attachments/gardenia-festive-candlelit-banquet.jpg"),
    title: "A Hall Aglow",
    category: "Celebrations",
    alt: "Ivory flowers and tall candelabras along white banquet tables in an ornate hall with chandeliers, festive garlands and decorated trees",
    note: "Low ivory flowers and tall candle silhouettes echo the warmth of a chandelier-lit hall.",
    layout: "gallery-placement-opening",
  },
  overheadReception: {
    id: "owner-white-floral-reception-overhead",
    image: assetPath("mercury-attachments/gardenia-white-floral-reception-overhead.jpg"),
    title: "White, Seen from Above",
    category: "Celebrations",
    alt: "Overhead view of curved reception tables topped with elevated white flowers around a circular white monogrammed dance floor",
    note: "Curved tables and elevated white flowers frame a generous circle of open floor.",
    layout: "gallery-placement-panorama",
  },
  brickTablescape: {
    id: "owner-pink-flowers-brick-tablescape",
    image: assetPath("mercury-attachments/gardenia-pink-flowers-brick-tablescape.jpg"),
    title: "Soft Flowers, Warm Brick",
    category: "Florals & details",
    alt: "A low arrangement of pink flowers and trailing eucalyptus on a white table, with taper candles, dark chairs and exposed brick lit by hanging bulbs",
    note: "Pink blooms and trailing greenery soften a brick backdrop and a pair of dark chairs.",
    layout: "gallery-placement-table",
  },
  ivoryBackdrop: {
    id: "owner-ivory-gold-floral-backdrop",
    image: assetPath("mercury-attachments/gardenia-ivory-gold-floral-backdrop.jpg"),
    title: "An Ivory Garden in Gold",
    category: "Celebrations",
    alt: "An ivory floral table with cascading white orchids, gold geometric frames, greenery, white draping and gold candleholders",
    note: "Cascading orchids and ivory blooms soften the geometry of a gold-framed focal point.",
    layout: "gallery-placement-stage",
  },
  candlelitBride: {
    id: "owner-bride-candlelit-aisle",
    image: assetPath("mercury-attachments/gardenia-bride-candlelit-aisle.jpg"),
    title: "The Quiet Before the Vows",
    category: "Weddings",
    alt: "A bride viewed from behind in a lace gown and long train between tall gold candle stands, dark ceremony chairs and low red floral arrangements",
    note: "Tall gold candle stands frame the aisle while low red flowers leave the bride in focus.",
    layout: "gallery-placement-portrait",
  },
  redIvoryCenterpiece: {
    id: "owner-red-ivory-gold-centerpiece",
    image: assetPath("mercury-attachments/gardenia-red-ivory-gold-centerpiece.jpg"),
    title: "Ivory with a Note of Red",
    category: "Florals & details",
    alt: "A tall gold vase with ivory flowers, red roses and cascading white orchids above a black reception table with gold chargers and clear chairs",
    note: "A few deep red roses punctuate an ivory arrangement above black linen and gold place settings.",
    layout: "gallery-placement-candlelight",
  },
  orchidTables: {
    id: "owner-orchid-black-linen-tables",
    image: assetPath("mercury-attachments/gardenia-orchid-black-linen-tables.jpg"),
    title: "Orchids After Dark",
    category: "Celebrations",
    alt: "Abundant white orchids in tall black vases above low white flowers, black table linens, gold-edged plates and dark leather chairs beside tall windows",
    note: "White orchids trace airy lines above black linens, with smaller floral arrangements close to the table.",
    layout: "gallery-placement-dinner",
  },
  lakesideParty: {
    id: "owner-lakeside-wedding-party",
    image: assetPath("mercury-attachments/gardenia-lakeside-wedding-party.jpg"),
    title: "Together Beneath the Greenery",
    category: "Weddings",
    alt: "A wedding party in green suits and pale blue dresses with white bouquets beneath a foliage-trimmed white pavilion overlooking a lake",
    note: "A light canopy of foliage frames the wedding party without closing off the lakeside view.",
    layout: "gallery-placement-wedding",
  },
  magentaStage: {
    id: "owner-magenta-gold-celebration-stage",
    image: assetPath("mercury-attachments/gardenia-magenta-gold-celebration-stage.jpg"),
    title: "A Celebration in Magenta & Gold",
    category: "Celebrations",
    alt: "A celebration stage with magenta draping, a gold-trimmed white loveseat, elevated floral arrangements, gold steps and foreground candelabras",
    note: "Saturated magenta draping and gold accents turn a sweetheart seat into the room’s focal point.",
    layout: "gallery-placement-finale",
  },
} satisfies Record<string, GalleryMoment>;

export const additionalPortfolioPhotoList: GalleryMoment[] = Object.values(additionalPortfolioPhotos);
const photos = additionalPortfolioPhotos;
const collections: Array<GalleryAlbum & { photoIds: string[] }> = [
  {
    id: "pink-petals-warm-textures",
    title: "Pink Petals, Warm Textures",
    description: "Layered ranunculus, vivid tulips, and a flower-lined table against warm brick. Two studies in softness and contrast.",
    category: "Florals & details",
    coverId: photos.ranunculus.id,
    published: true,
    className: "owner-pink-texture-collection",
    photoIds: [photos.ranunculus.id, photos.brickTablescape.id],
  },
  {
    id: "white-flowers-room-studies",
    title: "White Flowers, Room to Gather",
    description: "Curved reception tables, an ivory-and-gold focal point, and orchids over black linens. Separate settings connected by white flowers.",
    category: "Celebrations",
    coverId: photos.overheadReception.id,
    published: true,
    className: "owner-white-room-collection",
    photoIds: [photos.overheadReception.id, photos.ivoryBackdrop.id, photos.orchidTables.id],
  },
  {
    id: "greenery-candlelight-ceremony",
    title: "Greenery & Candlelit Vows",
    description: "An open lakeside pavilion and an intimate candlelit aisle. Two different ways to frame the people at the heart of a wedding.",
    category: "Weddings",
    coverId: photos.lakesideParty.id,
    published: true,
    className: "owner-ceremony-moments-collection",
    photoIds: [photos.lakesideParty.id, photos.candlelitBride.id],
  },
  {
    id: "color-candlelight-celebrations",
    title: "Color, Candlelight & Celebration",
    description: "An ornate candlelit hall, a red-and-ivory centerpiece, and a magenta stage. Ideas for balancing atmosphere with a clear focal point.",
    category: "Celebrations",
    coverId: photos.magentaStage.id,
    published: true,
    className: "owner-color-candlelight-collection",
    photoIds: [photos.magentaStage.id, photos.festiveBanquet.id, photos.redIvoryCenterpiece.id],
  },
];

export function includeAdditionalPortfolioPhotos(library: GalleryLibrary): GalleryLibrary {
  if (library.appliedPhotoBatches?.includes(additionalPortfolioRelease)) return library;
  const additions: GalleryEntry[] = [];
  const newAlbums: GalleryAlbum[] = [];
  for (const { photoIds, ...album } of collections) {
    const missing = additionalPortfolioPhotoList.filter(photo => photoIds.includes(photo.id)
      && !library.entries.some(entry => entry.id === photo.id || entry.image === photo.image));
    if (!missing.length) continue;
    if (!library.albums.some(existing => existing.id === album.id)) newAlbums.push(album);
    additions.push(...missing.map(photo => ({ ...photo, published: true, galleryId: album.id, className: `portfolio-photo-${photo.id}` })));
  }
  return {
    ...library,
    albums: [...newAlbums, ...library.albums],
    entries: [...additions, ...library.entries],
    appliedPhotoBatches: [...(library.appliedPhotoBatches || []), additionalPortfolioRelease],
  };
}
