import { assetPath } from "./assetPath";
import type { GalleryMoment } from "./gallery-portfolio";
import type { GalleryAlbum, GalleryEntry, GalleryLibrary } from "./gallery-store";

// Owner-authorized photographs; thematic groupings do not imply a shared event.
export const contrastPhotoRelease = "gardenia-owner-photos-13";
export const contrastPhotos = {
  whiteReception: {
    // Retain the identity and collection of the earlier overhead rendition.
    id: "owner-white-floral-reception-overhead",
    image: assetPath("mercury-attachments/portfolio-ivory-orchid-round-dance-floor.jpg"),
    title: "White Flowers, an Open Circle",
    category: "Celebrations",
    alt: "Elevated view of white floral arrangements over curved reception tables around a circular monogrammed dance floor, with clear chairs and chandeliers",
    note: "Elevated white flowers follow the curve of the tables, leaving a circular dance floor open at the center of a bright reception room.",
    layout: "gallery-placement-opening",
  },
  darkDining: {
    id: "owner-orchid-black-linen-tables",
    image: assetPath("mercury-attachments/portfolio-white-orchids-dark-dining.jpg"),
    title: "White Orchids Against the Dark",
    category: "Celebrations",
    alt: "Cascading white orchids in tall black vases above black-linen dining tables with low white flowers, gold-rimmed plates and dark leather chairs beside windows",
    note: "White orchids cascade above dark linen and leather chairs, while low white flowers and gold-rimmed plates bring detail to each table.",
    layout: "gallery-placement-dinner",
  },
  lakeside: {
    id: "owner-lakeside-couple-anemone-bouquet",
    image: assetPath("mercury-attachments/portfolio-lakeside-couple-anemone-bouquet.jpg"),
    title: "A Bouquet Beside the Water",
    category: "Weddings",
    alt: "A groom in a teal suit carrying a bride beside a lake, with her flowing white veil and bouquet of dark-centered white flowers, eucalyptus and ferns",
    note: "Dark-centered white flowers, eucalyptus and fern fronds stand out against a teal suit, with a long white veil catching the lakeside light.",
    layout: "gallery-placement-wedding",
  },
  purpleOrchids: {
    id: "owner-purple-orchids-pink-gold-table",
    image: assetPath("mercury-attachments/portfolio-purple-orchids-pink-gold-table.jpg"),
    title: "Purple Petals, Golden Light",
    category: "Florals & details",
    alt: "A tall clear vase of white and pale pink flowers with vivid purple orchids above a table with gold chargers, pink napkins, gold candleholders and gold chairs",
    note: "Purple orchids bring a concentrated accent to pale flowers, while pink napkins, gold chargers and candleholders repeat softer notes below.",
    layout: "gallery-placement-candlelight",
  },
  vividFlowers: {
    id: "owner-vivid-roses-blue-hydrangeas",
    image: assetPath("mercury-attachments/portfolio-vivid-roses-blue-hydrangeas.jpg"),
    title: "Color, Gathered Close",
    category: "Florals & details",
    alt: "Close view of bright pink and red roses, yellow flowers, blue hydrangeas and eucalyptus around a gold stand on a dining table",
    note: "Red and pink roses, yellow petals and blue hydrangeas meet loose greenery in a densely layered study of saturated color.",
    layout: "gallery-placement-detail",
  },
  peacockBride: {
    id: "owner-bride-peacock-chair-garden-bouquet",
    image: assetPath("mercury-attachments/portfolio-bride-peacock-chair-garden-bouquet.jpg"),
    title: "A Garden Around the Bride",
    category: "Weddings",
    alt: "A bride in a full white gown seated in a woven peacock chair outdoors, holding a loose white and pink bouquet beside trailing greenery and pale flowers",
    note: "The rounded woven chair frames the bride while pale flowers, bright pink accents and loose foliage connect her bouquet with the surrounding greenery.",
    layout: "gallery-placement-portrait",
  },
  blackGold: {
    id: "owner-black-gold-fleur-de-lis-reception",
    image: assetPath("mercury-attachments/portfolio-black-gold-fleur-de-lis-reception.jpg"),
    title: "A Statement in Black & Gold",
    category: "Celebrations",
    alt: "A black reception dance floor with a large gold fleur-de-lis design, flanked by black tables, white floral arrangements, gold candles and a diamond-shaped backdrop",
    note: "A large gold motif anchors the dark floor, echoed by the backdrop and candleholders among abundant white flowers.",
    layout: "gallery-placement-panorama",
  },
  orchidCanopy: {
    id: "owner-white-orchid-head-table-canopy",
    image: assetPath("mercury-attachments/portfolio-white-orchid-head-table-canopy.jpg"),
    title: "A Canopy of White Orchids",
    category: "Celebrations",
    alt: "Curved white-draped reception tables beneath an abundant canopy of white orchids on slender black rectangular stands, with clear chairs in a bright room",
    note: "White orchids connect slender black frames above curved tables, with draped linen and clear chairs keeping the lower half of the setting light.",
    layout: "gallery-placement-table",
  },
  backdropCouple: {
    id: "owner-couple-rose-gold-floral-backdrop",
    image: assetPath("mercury-attachments/portfolio-couple-rose-gold-floral-backdrop.jpg"),
    title: "An Embrace Before the Flowers",
    category: "Weddings",
    alt: "A wedding couple embracing before a white floral sweetheart table and deep pink backdrop with gold geometric frames and candleholders",
    note: "Deep pink panels, gold frames and white flowers create a layered backdrop around a quiet embrace on the dance floor.",
    layout: "gallery-placement-newlyweds",
  },
  burgundyBouquet: {
    id: "owner-couple-burgundy-cascade-bouquet",
    image: assetPath("mercury-attachments/portfolio-couple-burgundy-cascade-bouquet.jpg"),
    title: "Burgundy, with Room to Fall",
    category: "Weddings",
    alt: "A seated groom in a blue suit looking toward a bride holding a cascading bouquet of burgundy roses, deep pink flowers, eucalyptus and trailing ribbons",
    note: "Burgundy roses and deep pink flowers form a rich center, with long eucalyptus leaves and ribbons carrying the bouquet’s line downward.",
    layout: "gallery-placement-finale",
  },
} satisfies Record<string, GalleryMoment>;

export const contrastPhotoList: GalleryMoment[] = Object.values(contrastPhotos);
const photos = contrastPhotos;
const collections: Array<GalleryAlbum & { photoIds: string[] }> = [
  {
    id: "portraits-petals-personal-moments", title: "Portraits, Petals & Personal Moments",
    description: "A lakeside anemone bouquet, a bride in a woven peacock chair, a pink-and-gold reception embrace and a cascading burgundy bouquet. Four separate portraits exploring personal flowers and their settings.",
    category: "Weddings", coverId: photos.lakeside.id, published: true,
    className: "owner-personal-portraits-collection",
    photoIds: [photos.lakeside.id, photos.peacockBride.id, photos.backdropCouple.id, photos.burgundyBouquet.id],
  },
  {
    id: "purple-orchids-and-vivid-petals", title: "Color in Full Bloom",
    description: "Purple orchids above pink napkins and gold candleholders, then bright roses, yellow petals and blue hydrangeas up close. Two different floral palettes, from a focused accent to abundant color.",
    category: "Florals & details", coverId: photos.purpleOrchids.id, published: true,
    className: "owner-full-color-collection",
    photoIds: [photos.purpleOrchids.id, photos.vividFlowers.id],
  },
  {
    id: "orchid-canopies-and-golden-motifs", title: "Orchid Canopies & Golden Motifs",
    description: "A white orchid canopy over curved head tables and a black-and-gold fleur-de-lis reception with candlelight. Separate room studies in floral structure, open floor space and a strong focal point.",
    category: "Celebrations", coverId: photos.orchidCanopy.id, published: true,
    className: "owner-canopies-motifs-collection",
    photoIds: [photos.orchidCanopy.id, photos.blackGold.id],
  },
];

export function includeContrastPhotos(library: GalleryLibrary): GalleryLibrary {
  if (library.appliedPhotoBatches?.includes(contrastPhotoRelease)) return library;
  // Refresh only known source renditions, never custom replacements or owner copy.
  const entries = library.entries.map(entry => {
    if (entry.id === photos.whiteReception.id && entry.image === assetPath("mercury-attachments/gardenia-white-floral-reception-overhead.jpg")) return { ...entry, image: photos.whiteReception.image };
    if (entry.id === photos.darkDining.id && entry.image === assetPath("mercury-attachments/gardenia-orchid-black-linen-tables.jpg")) return { ...entry, image: photos.darkDining.image };
    return entry;
  });
  const additions: GalleryEntry[] = [];
  const albums: GalleryAlbum[] = [];
  for (const { photoIds, ...album } of collections) {
    const missing = contrastPhotoList.filter(photo => photoIds.includes(photo.id)
      && !entries.some(entry => entry.id === photo.id || entry.image === photo.image));
    if (!missing.length) continue;
    if (!library.albums.some(existing => existing.id === album.id)) albums.push(album);
    additions.push(...missing.map(photo => ({ ...photo, published: true, galleryId: album.id, className: `portfolio-photo-${photo.id}` })));
  }
  return {
    ...library, albums: [...albums, ...library.albums], entries: [...additions, ...entries],
    appliedPhotoBatches: [...(library.appliedPhotoBatches || []), contrastPhotoRelease],
  };
}
