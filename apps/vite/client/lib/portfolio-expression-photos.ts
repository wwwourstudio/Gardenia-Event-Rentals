import { assetPath } from "./assetPath";
import type { GalleryMoment } from "./gallery-portfolio";
import type { GalleryAlbum, GalleryEntry, GalleryLibrary } from "./gallery-store";

// Owner-uploaded portfolio photographs; these do not establish rental stock.
export const expressionPhotoRelease = "gardenia-owner-photos-11";
export const expressionPhotos = {
  ranunculus: {
    id: "owner-ranunculus-sign-detail",
    image: assetPath("mercury-attachments/portfolio-ranunculus-sign-detail.jpg"),
    title: "Petals Beside the Words",
    category: "Florals & details",
    alt: "Pink and white ranunculus, coral flowers and a pink tulip with greenery beside white script on a wooden sign",
    note: "Layered pink and white petals, coral stems and a bright tulip spill across the edge of a dark wooden sign.",
    layout: "gallery-placement-detail",
  },
  redIvory: {
    id: "owner-red-ivory-rose-detail",
    image: assetPath("mercury-attachments/portfolio-red-ivory-rose-detail.jpg"),
    title: "Crimson, Ivory & Green",
    category: "Florals & details",
    alt: "A close view of deep red and ivory roses with small white filler flowers and green leaves covered in droplets",
    note: "Deep red roses sit among ivory blooms, tiny white flowers and glossy green leaves, with droplets catching the light.",
    layout: "gallery-placement-candlelight",
  },
  whiteSweetheart: {
    id: "owner-white-mirrored-sweetheart",
    image: assetPath("mercury-attachments/portfolio-white-mirrored-sweetheart.jpg"),
    title: "White Flowers, a Frame for Two",
    category: "Weddings",
    alt: "A white floral sweetheart table with transparent chairs, black-outlined backdrop panels, glass candle cylinders and a mirrored platform front",
    note: "White flowers trace a sweetheart table, backdrop panels and a mirrored-front platform, while transparent chairs keep the center of the setting light.",
    layout: "gallery-placement-panorama",
  },
  soulSign: {
    id: "owner-soul-loves-floral-sign",
    image: assetPath("mercury-attachments/portfolio-soul-loves-floral-sign.jpg"),
    title: "Words Framed in Bloom",
    category: "Florals & details",
    alt: "A dark wooden sign reading I have found the one whom my soul loves, decorated with pink, white and coral flowers and greenery",
    note: "White handwritten-style lettering fills a dark wooden sign, with pink, coral and white flowers gathering along its left and lower edges.",
    layout: "gallery-placement-table",
  },
  roseBouquet: {
    id: "owner-crimson-pink-rose-bouquet",
    image: assetPath("mercury-attachments/portfolio-crimson-pink-rose-bouquet.jpg"),
    title: "Roses with a Wild Edge",
    category: "Florals & details",
    alt: "Deep red and vivid pink roses with airy fern-like greenery and long narrow leaves against a pale background",
    note: "Crimson and vivid pink roses form a rich center, with fine greenery and narrow leaves giving the bouquet an open, reaching silhouette.",
    layout: "gallery-placement-finale",
  },
  lavenderStands: {
    id: "owner-lavender-gold-floral-plinths",
    image: assetPath("mercury-attachments/portfolio-lavender-gold-floral-plinths.jpg"),
    title: "Lavender on Golden Lines",
    category: "Celebrations",
    alt: "Lavender orchids, blush and blue roses and greenery on tall open gold stands beside a purple and silver balloon display",
    note: "Open gold stands lift lavender orchids, blush roses and blue flowers to different heights beside a purple and silver balloon installation.",
    layout: "gallery-placement-stage",
  },
  rusticTable: {
    id: "owner-rustic-round-table-greenery",
    image: assetPath("mercury-attachments/portfolio-rustic-round-table-greenery.jpg"),
    title: "A Table Beneath the Timbers",
    category: "Celebrations",
    alt: "A round table with pale linen, bronze-toned chargers, folded white napkins, glass candle cylinders and low greenery in a timber reception room",
    note: "Pale linen, bronze-toned chargers and a low ring of greenery bring texture to a round table beneath warm wooden beams and string lights.",
    layout: "gallery-placement-dinner",
  },
  glassVases: {
    id: "owner-pastel-glass-vase-head-table",
    image: assetPath("mercury-attachments/portfolio-pastel-glass-vase-head-table.jpg"),
    title: "Pastels at Every Height",
    category: "Celebrations",
    alt: "A wooden head table with tall clear vases and low arrangements of yellow, blush and lavender flowers, gold candlesticks and gold chairs",
    note: "Tall clear vases and low bowls repeat yellow, blush and lavender flowers along a wooden table, with gold chairs and candlesticks between them.",
    layout: "gallery-placement-opening",
  },
  turquoiseBanquet: {
    // This photograph was also supplied in the preceding batch. Retain its ID
    // and collection rather than showing a duplicate in the public library.
    id: "owner-blue-jewel-reception",
    image: assetPath("mercury-attachments/portfolio-turquoise-banquet-gold-stands.jpg"),
    title: "Blue Linen, Jewel-Toned Flowers",
    category: "Celebrations",
    alt: "Long turquoise-covered banquet tables with burgundy and gold napkins, white chairs and colorful flowers on gold stands in a bright timber-beamed room",
    note: "Turquoise linen, burgundy and gold napkins and multicolored flowers create a strong repeating rhythm across a bright reception room.",
    layout: "gallery-placement-finale",
  },
  ivorySettee: {
    id: "owner-ivory-settee-floral-canopy",
    image: assetPath("mercury-attachments/portfolio-ivory-settee-floral-canopy.jpg"),
    title: "An Ivory Seat Beneath the Flowers",
    category: "Weddings",
    alt: "An ornate ivory tufted settee beneath a canopy of white flowers and hanging bead strands against gold-toned drapery with teal side lighting",
    note: "A carved ivory settee sits beneath white flowers and hanging bead strands, with gathered drapery and teal side lighting defining the backdrop.",
    layout: "gallery-placement-wedding",
  },
} satisfies Record<string, GalleryMoment>;

export const expressionPhotoList: GalleryMoment[] = Object.values(expressionPhotos);
const photos = expressionPhotos;
const collections: Array<GalleryAlbum & { photoIds: string[] }> = [
  {
    id: "flowers-and-written-words", title: "Flowers & Written Words",
    description: "Pink and white ranunculus beside a wooden love-note sign, crimson and ivory rose details and a vivid rose bouquet. Studies in petals, foliage and personal words.",
    category: "Florals & details", coverId: photos.ranunculus.id, published: true,
    className: "owner-flowers-written-words-collection",
    photoIds: [photos.ranunculus.id, photos.soulSign.id, photos.redIvory.id, photos.roseBouquet.id],
  },
  {
    id: "white-floral-sweetheart-settings", title: "A Place for Two, in White",
    description: "Two distinct sweetheart settings: white blooms around a mirrored-front platform, and an ivory settee beneath flowers and hanging bead strands.",
    category: "Weddings", coverId: photos.whiteSweetheart.id, published: true,
    className: "owner-white-sweetheart-settings-collection",
    photoIds: [photos.whiteSweetheart.id, photos.ivorySettee.id],
  },
  {
    id: "tables-and-celebration-color", title: "Texture, Height & Celebration Color",
    description: "A timber-room table with low greenery, pastel flowers on clear vases and lavender blooms on gold stands. Separate settings with different approaches to scale and color.",
    category: "Celebrations", coverId: photos.rusticTable.id, published: true,
    className: "owner-texture-celebration-color-collection",
    photoIds: [photos.rusticTable.id, photos.glassVases.id, photos.lavenderStands.id, photos.turquoiseBanquet.id],
  },
];

export function includeExpressionPhotos(library: GalleryLibrary): GalleryLibrary {
  if (library.appliedPhotoBatches?.includes(expressionPhotoRelease)) return library;
  // Replace only the known earlier rendition, preserving owner metadata,
  // visibility and album placement. Custom replacements remain untouched.
  const entries = library.entries.map(entry => entry.id === photos.turquoiseBanquet.id
    && entry.image === assetPath("mercury-attachments/portfolio-blue-jewel-reception.jpg")
    ? { ...entry, image: photos.turquoiseBanquet.image } : entry);
  const additions: GalleryEntry[] = [];
  const albums: GalleryAlbum[] = [];
  for (const { photoIds, ...album } of collections) {
    const missing = expressionPhotoList.filter(photo => photoIds.includes(photo.id)
      && !entries.some(entry => entry.id === photo.id || entry.image === photo.image));
    if (!missing.length) continue;
    if (!library.albums.some(existing => existing.id === album.id)) albums.push(album);
    additions.push(...missing.map(photo => ({ ...photo, published: true, galleryId: album.id, className: `portfolio-photo-${photo.id}` })));
  }
  return {
    ...library, albums: [...albums, ...library.albums], entries: [...additions, ...entries],
    appliedPhotoBatches: [...(library.appliedPhotoBatches || []), expressionPhotoRelease],
  };
}
