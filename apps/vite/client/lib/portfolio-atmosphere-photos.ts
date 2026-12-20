import { assetPath } from "./assetPath";
import type { GalleryMoment } from "./gallery-portfolio";
import type { GalleryAlbum, GalleryEntry, GalleryLibrary } from "./gallery-store";

// These are owner-provided portfolio references, not inventory or event claims.
export const atmospherePhotoRelease = "gardenia-owner-photos-10";
export const atmospherePhotos = {
  pastelCenterpiece: {
    id: "owner-pastel-tall-centerpiece",
    image: assetPath("mercury-attachments/portfolio-pastel-tall-centerpiece.jpg"),
    title: "Pastels Above the Table",
    category: "Florals & details",
    alt: "A tall glass vase holding yellow, blush and lavender flowers above a round table with pale linen, green napkins and clear chairs",
    note: "Yellow, blush and lavender blooms gather above pale linen and green napkins, with illuminated marquee letters bringing a warm glow behind the table.",
    layout: "gallery-placement-detail",
  },
  candlelitBanquet: {
    // The banquet is already in the original portfolio. Keep its identity and
    // collection instead of creating a duplicate from the uploaded rendition.
    id: "dinner",
    image: assetPath("mercury-attachments/portfolio-candlelit-banquet.jpg"),
    title: "An Evening, Unhurried",
    category: "Celebrations",
    alt: "Guests at a long banquet table with low white flowers, tall crystal candelabras and glass candle cylinders in an ornate dining room",
    note: "A low border of white flowers runs between place settings, while tall crystal candelabras carry the candlelight into an ornate dining room.",
    layout: "gallery-placement-dinner",
  },
  blushGold: {
    id: "owner-blush-gold-centerpieces",
    image: assetPath("mercury-attachments/portfolio-blush-gold-centerpieces.jpg"),
    title: "Blush Blooms, Golden Lines",
    category: "Florals & details",
    alt: "White and blush floral arrangements on gold vases beside tall gold candelabras, cascading white orchids and gold reception chairs",
    note: "Pale roses, white flowers and cascading orchids soften the sculptural lines of gold vases and candelabras, with small arrangements repeating the palette below.",
    layout: "gallery-placement-candlelight",
  },
  cakeArch: {
    id: "owner-white-floral-cake-arch",
    image: assetPath("mercury-attachments/portfolio-white-floral-cake-arch.jpg"),
    title: "A Cake Framed in White",
    category: "Weddings",
    alt: "A circular white floral arch with a hanging crystal chandelier framing a tiered cake on a black pedestal between gold candle stands",
    note: "A white flower-covered arch and suspended crystal chandelier frame a tiered cake, with gold candle stands and a black pedestal defining the display.",
    layout: "gallery-placement-ceremony",
  },
  blackGoldGala: {
    id: "owner-black-gold-gala-room",
    image: assetPath("mercury-attachments/portfolio-black-gold-gala.jpg"),
    title: "After Dark, in Black & Gold",
    category: "Celebrations",
    alt: "A dark reception room with black table linens, gold-framed chairs, white feather centerpieces and warm lighting toward a stage",
    note: "Black linen, white feather centerpieces and slender gold chairs repeat across the room, while warm light draws the eye toward the stage.",
    layout: "gallery-placement-panorama",
  },
  bridalMoment: {
    id: "owner-bride-floral-moment",
    image: assetPath("mercury-attachments/portfolio-bride-floral-moment.jpg"),
    title: "A Pause Beside the Flowers",
    category: "Weddings",
    alt: "A bride with her hands near her face beside a soft-focus installation of pale pink and white flowers",
    note: "A pale floral installation fills the foreground while a bride pauses beside it, bringing the scale of the flowers back to a personal moment.",
    layout: "gallery-placement-wedding",
  },
  industrialFlorals: {
    id: "owner-industrial-floral-installation",
    image: assetPath("mercury-attachments/portfolio-industrial-floral-installation.jpg"),
    title: "Color Beneath the Beams",
    category: "Celebrations",
    alt: "Red, coral, pink and white flowers with abundant greenery on tall gold stands beneath a suspended floral installation in an industrial venue",
    note: "Red and coral roses, pale hydrangeas and loose greenery connect tall table flowers with a suspended arrangement beneath exposed industrial beams.",
    layout: "gallery-placement-opening",
  },
  guestbook: {
    id: "owner-greenery-guestbook-detail",
    image: assetPath("mercury-attachments/portfolio-greenery-guestbook.jpg"),
    title: "A Place for Their Words",
    category: "Florals & details",
    alt: "A wedding guestbook, pens and a dark script name sign arranged with trailing greenery on a pale welcome table",
    note: "Trailing greenery, a script sign and a guestbook compose a welcoming table, leaving a simple open space for guests to write.",
    layout: "gallery-placement-table",
  },
  coupleBouquet: {
    id: "owner-couple-anemone-bouquet",
    image: assetPath("mercury-attachments/portfolio-couple-anemone-bouquet.jpg"),
    title: "An Embrace, a White Bouquet",
    category: "Weddings",
    alt: "A wedding couple embracing in front of wooden doors, with the bride holding a white bouquet of dark-centered flowers, ferns and rounded greenery",
    note: "Dark-centered white blooms and fern fronds stand out against a teal suit and warm wooden doors in an intimate wedding portrait.",
    layout: "gallery-placement-portrait",
  },
  blueReception: {
    id: "owner-blue-jewel-reception",
    image: assetPath("mercury-attachments/portfolio-blue-jewel-reception.jpg"),
    title: "Blue Linen, Jewel-Toned Flowers",
    category: "Celebrations",
    alt: "Long tables with bright blue linen, burgundy and gold napkins, white chairs and raised floral arrangements in a bright room with timber beams",
    note: "Bright blue tablecloths, burgundy and gold napkins and multicolored floral arrangements bring a jewel-toned rhythm to a light-filled reception room.",
    layout: "gallery-placement-finale",
  },
} satisfies Record<string, GalleryMoment>;

export const atmospherePhotoList: GalleryMoment[] = Object.values(atmospherePhotos);
const photos = atmospherePhotos;
const collections: Array<GalleryAlbum & { photoIds: string[] }> = [
  {
    id: "pastel-florals-and-golden-lines",
    title: "Pastel Florals & Golden Lines",
    description: "Yellow, blush and lavender centerpieces, cascading white orchids and sculptural gold candelabras. Two separate tablescape studies in floral height, soft color and light.",
    category: "Florals & details", coverId: photos.pastelCenterpiece.id, published: true,
    className: "owner-pastel-golden-lines-collection",
    photoIds: [photos.pastelCenterpiece.id, photos.blushGold.id],
  },
  {
    id: "floral-frames-and-personal-details",
    title: "Floral Frames & Personal Details",
    description: "A white floral cake arch with a crystal chandelier, a bridal pause, a greenery-lined guestbook and a couple’s bouquet portrait. Separate wedding moments, from a statement display to a small personal detail.",
    category: "Weddings", coverId: photos.cakeArch.id, published: true,
    className: "owner-floral-personal-details-collection",
    photoIds: [photos.cakeArch.id, photos.bridalMoment.id, photos.guestbook.id, photos.coupleBouquet.id],
  },
  {
    id: "expressive-rooms-and-color",
    title: "Rooms with a Point of View",
    description: "A black-and-gold gala with feather centerpieces, colorful suspended florals in an industrial room and a blue-linen reception with jewel-toned flowers. Three distinct directions for gathering.",
    category: "Celebrations", coverId: photos.blueReception.id, published: true,
    className: "owner-expressive-rooms-collection",
    photoIds: [photos.blueReception.id, photos.industrialFlorals.id, photos.blackGoldGala.id],
  },
];

export function includeAtmospherePhotos(library: GalleryLibrary): GalleryLibrary {
  if (library.appliedPhotoBatches?.includes(atmospherePhotoRelease)) return library;
  const additions: GalleryEntry[] = [];
  const albums: GalleryAlbum[] = [];
  // Upgrade only the known original rendition. Preserve custom replacements,
  // visibility, album membership, captions and other owner edits.
  const entries = library.entries.map(entry => entry.id === "dinner"
    && entry.image === "https://static.wixstatic.com/media/ee1cab_4125924838f64e59af7aaa2189d2a7f7~mv2.jpg"
    ? { ...entry, image: photos.candlelitBanquet.image } : entry);
  for (const { photoIds, ...album } of collections) {
    const missing = atmospherePhotoList.filter(photo => photoIds.includes(photo.id)
      && !entries.some(entry => entry.id === photo.id || entry.image === photo.image));
    if (!missing.length) continue;
    if (!library.albums.some(existing => existing.id === album.id)) albums.push(album);
    additions.push(...missing.map(photo => ({ ...photo, published: true, galleryId: album.id, className: `portfolio-photo-${photo.id}` })));
  }
  return {
    ...library,
    albums: [...albums, ...library.albums],
    entries: [...additions, ...entries],
    appliedPhotoBatches: [...(library.appliedPhotoBatches || []), atmospherePhotoRelease],
  };
}
