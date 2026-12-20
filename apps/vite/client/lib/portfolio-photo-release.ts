import { assetPath } from "./assetPath";
import type { GalleryMoment } from "./gallery-portfolio";
import type { GalleryAlbum, GalleryEntry, GalleryLibrary } from "./gallery-store";

// A source release of owner-supplied photographs, not a runtime upload or
// image-recognition result. Descriptions only identify what is visible.
export const portfolioPhotoRelease = "gardenia-owner-photos-02";
export const portfolioPhotos = {
  banquet: {
    id: "owner-chandelier-banquet",
    image: assetPath("mercury-attachments/gardenia-chandelier-banquet.jpg"),
    title: "An Evening Beneath the Chandeliers",
    category: "Celebrations",
    alt: "Long white reception tables, ivory flowers and candelabras beneath chandeliers and festive garlands in an ornate hall",
    note: "Long tables, abundant ivory flowers, and candlelight bring warmth to an ornate room.",
    layout: "gallery-placement-opening",
  },
  centerpiece: {
    id: "owner-ivory-gold-centerpiece",
    image: assetPath("mercury-attachments/gardenia-ivory-gold-centerpiece.jpg"),
    title: "Ivory on a Golden Stem",
    category: "Florals & details",
    alt: "Ivory roses and hydrangeas in a tall gold vase, with glass hurricane candles and gold chargers on a white reception table",
    note: "A tall gold vase lifts soft ivory blooms above a table layered with candleholders and gold chargers.",
    layout: "gallery-placement-detail",
  },
  lakeside: {
    id: "owner-lakeside-wedding-portrait",
    image: assetPath("mercury-attachments/gardenia-lakeside-wedding-portrait.jpg"),
    title: "A Kiss by the Water",
    category: "Weddings",
    alt: "A bride holding a white and green bouquet kisses her groom in a green suit beneath a foliage-trimmed lakeside pavilion",
    note: "White flowers, a green suit, and trailing foliage echo the open-air setting.",
    layout: "gallery-placement-portrait",
  },
  lantern: {
    id: "owner-gold-lantern-greenery",
    image: assetPath("mercury-attachments/gardenia-gold-lantern-greenery.jpg"),
    title: "A Little Lantern Garden",
    category: "Florals & details",
    alt: "A gold lantern filled with greenery and delicate white flowers on a reception table with gold chargers and amber votives",
    note: "A gold lantern frames delicate white flowers and loose greenery, with amber votives nearby.",
    layout: "gallery-placement-table",
  },
  staircase: {
    id: "owner-white-floral-staircase",
    image: assetPath("mercury-attachments/gardenia-white-floral-staircase.jpg"),
    title: "A Staircase in Full Bloom",
    category: "Weddings",
    alt: "Newlyweds descend a curved white staircase lined with abundant white flowers, beneath arched windows and a crystal chandelier",
    note: "A sweep of white flowers follows the curve of a staircase and frames the newlyweds’ descent.",
    layout: "gallery-placement-panorama",
  },
  pedestals: {
    id: "owner-purple-floral-pedestals",
    image: assetPath("mercury-attachments/gardenia-purple-floral-pedestals.jpg"),
    title: "Color, on a Pedestal",
    category: "Celebrations",
    alt: "Purple, blue and blush flowers on staggered gold pedestal stands against a marble-patterned backdrop in purple light",
    note: "Staggered gold stands give purple, blue, and blush flowers a sculptural rhythm.",
    layout: "gallery-placement-stage",
  },
  marbleCake: {
    id: "owner-marble-floral-cake",
    image: assetPath("mercury-attachments/gardenia-marble-floral-cake.jpg"),
    title: "Marble, Gold & Cascading Petals",
    category: "Florals & details",
    alt: "A tall blue-gray marbled wedding cake with gold accents, cascading white flowers and red roses, surrounded by reception tables",
    note: "Marbled tiers and gold accents sit behind a cascade of white flowers with deep red roses.",
    layout: "gallery-placement-candlelight",
  },
  welcome: {
    id: "owner-floral-welcome-sign",
    image: assetPath("mercury-attachments/gardenia-floral-welcome-sign.jpg"),
    title: "A Welcome in White",
    category: "Weddings",
    alt: "A dark wedding welcome sign with white script and a band of white flowers beside an outdoor ceremony lawn",
    note: "A band of white flowers softens a dark welcome sign at an outdoor ceremony entrance.",
    layout: "gallery-placement-ceremony",
  },
  berryCake: {
    id: "owner-berry-rose-cake-detail",
    image: assetPath("mercury-attachments/gardenia-berry-rose-cake-detail.jpg"),
    title: "A Flourish of Berry & Rose",
    category: "Florals & details",
    alt: "A close view of a semi-naked cake decorated with burgundy and bright pink roses, purple tulips and ivory flowers",
    note: "Berry, fuchsia, and ivory flowers add a concentrated burst of color against pale cake tiers.",
    layout: "gallery-placement-detail",
  },
  reception: {
    id: "owner-gold-candelabra-reception",
    image: assetPath("mercury-attachments/gardenia-gold-candelabra-reception.jpg"),
    title: "A Room Made Golden",
    category: "Celebrations",
    alt: "A reception table with gold chargers, folded ivory napkins, low flowers and a tall gold candelabra in a chandelier-lit ballroom",
    note: "Gold chargers and a tall candelabra repeat a warm metallic note across a reception table.",
    layout: "gallery-placement-dinner",
  },
} satisfies Record<string, GalleryMoment>;

export const portfolioReleasePhotos: GalleryMoment[] = Object.values(portfolioPhotos);

// These are thematic studies across photographs, not claims that different
// photographs document the same wedding, venue, client, or date.
const releaseAlbums: Array<GalleryAlbum & { photoIds: string[] }> = [
  {
    id: "ivory-gold-table-studies",
    title: "Ivory, Gold & Candlelight",
    description: "Reception rooms, tall ivory arrangements, and little lantern gardens. A collection of table studies in white and gold.",
    category: "Celebrations",
    coverId: portfolioPhotos.banquet.id,
    published: true,
    className: "owner-ivory-gold-collection",
    photoIds: [portfolioPhotos.banquet.id, portfolioPhotos.centerpiece.id, portfolioPhotos.lantern.id, portfolioPhotos.reception.id],
  },
  {
    id: "white-flowers-wedding-moments",
    title: "White Flowers, Lasting Moments",
    description: "A lakeside portrait, a flower-lined staircase, and a welcoming first impression. Wedding inspiration connected by white blooms and greenery.",
    category: "Weddings",
    coverId: portfolioPhotos.staircase.id,
    published: true,
    className: "owner-white-wedding-collection",
    photoIds: [portfolioPhotos.staircase.id, portfolioPhotos.lakeside.id, portfolioPhotos.welcome.id],
  },
  {
    id: "color-florals-finishing-touches",
    title: "Color & the Finishing Touch",
    description: "Purple-lit floral pedestals, marbled cake tiers, and vivid berry petals. Separate studies in color, shape, and the details that draw the eye.",
    category: "Florals & details",
    coverId: portfolioPhotos.pedestals.id,
    published: true,
    className: "owner-color-detail-collection",
    photoIds: [portfolioPhotos.pedestals.id, portfolioPhotos.marbleCake.id, portfolioPhotos.berryCake.id],
  },
];

export function includePortfolioPhotos(library: GalleryLibrary): GalleryLibrary {
  if (library.appliedPhotoBatches?.includes(portfolioPhotoRelease)) return library;
  const additions: GalleryEntry[] = [];
  const albums = [...library.albums];
  for (const { photoIds, ...album } of releaseAlbums) {
    const photos = photoIds.map(id => portfolioReleasePhotos.find(photo => photo.id === id)!)
      .filter(photo => !library.entries.some(entry => entry.id === photo.id || entry.image === photo.image));
    if (!photos.length) continue;
    // Preserve an existing album's title, visibility, cover, and other edits.
    if (!albums.some(existing => existing.id === album.id)) albums.unshift(album);
    additions.push(...photos.map(photo => ({ ...photo, published: true, galleryId: album.id, className: `portfolio-photo-${photo.id}` })));
  }
  return {
    ...library,
    albums,
    entries: [...additions, ...library.entries],
    appliedPhotoBatches: [...(library.appliedPhotoBatches || []), portfolioPhotoRelease],
  };
}
