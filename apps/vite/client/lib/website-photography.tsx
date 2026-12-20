import { createContext, useCallback, useContext, useMemo, useState, type ImgHTMLAttributes, type ReactNode } from "react";
import type { JSONContent } from "@tiptap/core";
import { useGallery, type GalleryEntry } from "./gallery-store";
import { useJournal } from "./journal-store";
import { editorial } from "./gardenia-editorial";
import { gardeniaBrand } from "./gardenia-brand";
import type { JournalPost, PostContent } from "./journal-types";
import { MIN_GALLERY_PHOTOS, photographKey, photographSource } from "./photograph-key";
export { photographKey } from "./photograph-key";

type Slot = { preferred: string; terms: string; route: string };
const slots: Record<string, Slot> = {
  "home.occasion": { preferred: editorial.ballroom, terms: "ballroom reception chandelier", route: "/" },
  "home.atmosphere": { preferred: gardeniaBrand.tablescape, terms: "table candle flowers", route: "/" },
  "home.detail": { preferred: editorial.bouquet, terms: "bouquet red flowers", route: "/" },
  "home.candlelight": { preferred: editorial.dinner, terms: "candle dinner reception", route: "/" },
  "home.arch": { preferred: editorial.ceremony, terms: "ceremony arch aisle", route: "/" },
  "home.wall": { preferred: editorial.floralWall, terms: "floral wall backdrop", route: "/" },
  "home.services": { preferred: "", terms: "crystal candelabra centerpiece", route: "/" },
  "home.gallery": { preferred: "", terms: "reception ballroom white", route: "/" },
  "home.galleryDetail": { preferred: "", terms: "bouquet flowers", route: "/" },
  "home.story": { preferred: "", terms: "antique mirror sweetheart orange", route: "/" },
  "home.invitation": { preferred: "", terms: "newlyweds couple flowers", route: "/" },
  "about.portrait": { preferred: gardeniaBrand.celebration, terms: "newlyweds sweetheart", route: "/about" },
  "about.bouquet": { preferred: "", terms: "bouquet purple flowers", route: "/about" },
  "about.table": { preferred: "", terms: "table linen flowers candle", route: "/about" },
  "about.flowers": { preferred: "", terms: "rounded bouquet white roses", route: "/about" },
  "about.staircase": { preferred: "", terms: "staircase white flowers", route: "/about" },
  "services.detail": { preferred: gardeniaBrand.florals, terms: "flowers foliage", route: "/services" },
  "services.hero": { preferred: gardeniaBrand.candelabra, terms: "candelabra crystal", route: "/services" },
  "services.bouquet": { preferred: "", terms: "bouquet red fuchsia", route: "/services" },
  "services.ceremony": { preferred: "", terms: "ceremony floral arch", route: "/services" },
  "services.tableDetail": { preferred: "", terms: "table flowers centerpiece", route: "/services" },
  "services.table": { preferred: "", terms: "table glass gold", route: "/services" },
  "services.stage": { preferred: editorial.stage, terms: "stage backdrop sweetheart", route: "/services" },
  "services.planning": { preferred: gardeniaBrand.wedding, terms: "couple wedding", route: "/services" },
  "contact.portrait": { preferred: editorial.contact, terms: "bride bouquet", route: "/contact" },
  "contact.table": { preferred: "", terms: "intimate table candles", route: "/contact" },
  "custom.ceremony": { preferred: "", terms: "ceremony pergola arch", route: "/custom-pieces" },
  "custom.flowers": { preferred: "", terms: "flowers foliage", route: "/custom-pieces" },
  "inquiry.table": { preferred: "", terms: "reception flowers candles", route: "/request-quote" },
  "rentals.hero": { preferred: "", terms: "reception table setting", route: "/rentals" },
  "rentals.celebration": { preferred: "", terms: "celebration ballroom", route: "/rentals" },
  "rentals.wedding": { preferred: "", terms: "wedding arch", route: "/rentals" },
  "rentals.detail": { preferred: "", terms: "candelabra candles", route: "/rentals" },
  "rentals.story": { preferred: "", terms: "couple sweetheart table", route: "/rentals" },
  "rentals.portrait": { preferred: "", terms: "couple wedding portrait", route: "/rentals" },
  "rentals.custom": { preferred: "", terms: "floral arch installation", route: "/rentals" },
  "atelier.intro": { preferred: "", terms: "table flowers details", route: "/inspiration" },
  "atelier.romantic": { preferred: "", terms: "romantic white wedding", route: "/inspiration" },
  "atelier.garden": { preferred: "", terms: "garden flowers foliage", route: "/inspiration" },
  "atelier.sculptural": { preferred: "", terms: "modern geometric arch", route: "/inspiration" },
  "atelier.candlelit": { preferred: "", terms: "candle table evening", route: "/inspiration" },
};

type Photo = GalleryEntry;
function imageNodes(node: JSONContent): JSONContent[] {
  return [...(node.type === "image" ? [node] : []), ...(node.content || []).flatMap(imageNodes)];
}
function buildPhotography(entries: GalleryEntry[], albums: ReturnType<typeof useGallery>["publicAlbums"], posts: JournalPost[], unavailable: Set<string>) {
  const used = new Map<string, string>();
  const seen = new Set<string>();
  const unavailableCounts = new Map(albums.map(album => [album.id, entries.filter(photo => photo.galleryId === album.id && photo.published && unavailable.has(photographKey(photo.image))).length]));
  const pool = entries.map(photo => ({ ...photo, image: photographSource(photo.image) })).filter(photo => {
    const key = photographKey(photo.image);
    if (!key || !photo.published || unavailable.has(key) || seen.has(key) || !albums.some(album => album.id === photo.galleryId)) return false;
    seen.add(key); return true;
  });
  const assigned: Record<string, Photo | undefined> = {};
  const claim = (src: string, owner: string) => {
    const key = photographKey(src);
    if (!key || used.has(key) || unavailable.has(key)) return false;
    used.set(key, owner); return true;
  };
  const available = (src: string) => Boolean(src) && !used.has(photographKey(src)) && !unavailable.has(photographKey(src));
  const covers = new Map<string, Photo | { image: string; alt: string }>();
  const directory = new Map<string, Photo>();
  const orderedPosts = [...posts].sort((a, b) => a.id.localeCompare(b.id));
  const candidatesFor = (story: PostContent) => [
    { image: photographSource(story.cover), alt: story.coverAlt },
    ...imageNodes(story.content).map(node => ({ image: photographSource(String(node.attrs?.src || "")), alt: String(node.attrs?.alt || "") })),
  ].filter(photo => photo.image && !unavailable.has(photographKey(photo.image)));
  const storyImages = new Map(orderedPosts.filter(post => post.published).map(post => [post.id, candidatesFor(post.published!)]));
  const preferredElsewhere = new Set([
    ...Object.values(slots).map(slot => photographKey(slot.preferred)),
    ...[...storyImages.values()].flat().map(photo => photographKey(photo.image)),
  ]);
  const reservedAlbumIds = new Set<string>();
  // A gallery owns its cover AND at least ten full-size photographs before any
  // decorative site slot can consume its collection. Prefer durable local files.
  for (const album of albums) {
    const candidates = pool.filter(photo => photo.galleryId === album.id)
      .sort((a, b) => Number(b.image.includes("mercury-attachments/")) - Number(a.image.includes("mercury-attachments/")));
    // Publication eligibility is checked against the saved library. A transient
    // network failure must not turn a published album into a missing route.
    if (candidates.length < 2 || (candidates.length < MIN_GALLERY_PHOTOS + 1 && !unavailableCounts.get(album.id))) continue;
    const selected = candidates.find(photo => photo.id === album.coverId) || candidates[0];
    if (claim(selected.image, `gallery-index:${album.id}`)) directory.set(album.id, selected);
    const interior = candidates.filter(photo => photo.id !== selected.id).sort((a, b) => Number(preferredElsewhere.has(photographKey(a.image))) - Number(preferredElsewhere.has(photographKey(b.image))));
    for (const photo of interior.slice(0, MIN_GALLERY_PHOTOS)) {
      if (claim(photo.image, `gallery-album:${album.id}`)) reservedAlbumIds.add(photo.id);
    }
  }
  for (const post of orderedPosts) {
    const selected = post.published;
    const image = selected && photographSource(selected.cover);
    if (selected && image && claim(image, `journal-index:${post.id}`)) covers.set(post.id, { image, alt: selected.coverAlt });
  }
  // Every published story gets a turn before decorative pages consume its
  // alternatives. The old allocator left cards empty after a cover collision.
  for (const post of orderedPosts) {
    if (covers.has(post.id)) continue;
    const cover = storyImages.get(post.id)?.find(photo => available(photo.image));
    if (cover && claim(cover.image, `journal-index:${post.id}`)) covers.set(post.id, cover);
  }
  const matchingPhotos = (story: PostContent) => {
    const terms = `${story.title} ${story.category} ${story.tags.join(" ")}`.toLowerCase().split(/[^a-z0-9]+/).filter(term => term.length > 3);
    const score = (photo: Photo) => terms.reduce((sum, term) => sum + (`${photo.title} ${photo.alt} ${photo.note}`.toLowerCase().includes(term) ? 1 : 0), 0);
    return pool.filter(photo => available(photo.image)).sort((a, b) => score(b) - score(a) || a.id.localeCompare(b.id));
  };
  for (const post of orderedPosts) {
    if (covers.has(post.id) || !post.published) continue;
    const cover = matchingPhotos(post.published)[0];
    if (cover && claim(cover.image, `journal-index:${post.id}`)) covers.set(post.id, cover);
  }
  // Fixed source-order assignments: no randomness, session history or mount order.
  // Reserve exact preferred originals before selecting supporting photographs.
  for (const [slot, spec] of Object.entries(slots)) {
    const photo = pool.find(photo => photographKey(photo.image) === photographKey(spec.preferred));
    // Hidden/deleted photographs never reappear through hardcoded fallbacks.
    // Both previews and deployed releases use the same visible library only.
    if (!photo || !claim(photo.image, `slot:${slot}`)) continue;
    assigned[slot] = photo;
  }
  for (const [slot, spec] of Object.entries(slots)) {
    if (assigned[slot]) continue;
    const terms = spec.terms.split(" ");
    const candidates = pool.filter(photo => !used.has(photographKey(photo.image))).sort((a, b) => {
      const score = (photo: Photo) => terms.reduce((sum, term) => sum + (`${photo.title} ${photo.alt} ${photo.note}`.toLowerCase().includes(term) ? 1 : 0), 0);
      return score(b) - score(a) || a.id.localeCompare(b.id);
    });
    const photo = candidates[0];
    if (photo && claim(photo.image, `slot:${slot}`)) assigned[slot] = photo;
  }
  // Covers and site illustrations keep their own homes; article photographs
  // must be different. Keep surviving inline figures in their authored position
  // rather than indiscriminately deleting every image from the document.
  const articlePhoto = new Map<string, { image: string; alt: string }>();
  const articleContent = new Map<string, JSONContent>();
  for (const post of orderedPosts) {
    const story = post.published;
    if (!story) continue;
    const cover = storyImages.get(post.id)?.find(photo => available(photo.image)) || matchingPhotos(story)[0];
    if (cover && claim(cover.image, `journal-article:${post.id}`)) articlePhoto.set(post.id, { image: cover.image, alt: cover.alt });
  }
  for (const post of orderedPosts) {
    if (!post.published) continue;
    const retainImages = (node: JSONContent): JSONContent | null => {
      if (node.type === "image") {
        const src = photographSource(String(node.attrs?.src || ""));
        return claim(src, `journal-article:${post.id}`) ? { ...node, attrs: { ...node.attrs, src } } : null;
      }
      return { ...node, ...(node.content ? { content: node.content.map(retainImages).filter((child): child is JSONContent => child !== null) } : {}) };
    };
    articleContent.set(post.id, retainImages(post.published.content)!);
  }
  const albumEntries = pool.filter(photo => directory.has(photo.galleryId || "") && (reservedAlbumIds.has(photo.id) || !used.has(photographKey(photo.image))));
  for (const photo of albumEntries) claim(photo.image, `gallery-album:${photo.galleryId}`);
  const galleryAlbums = albums.filter(album => directory.has(album.id) && albumEntries.some(photo => photo.galleryId === album.id));
  const journalIndex = posts.map(post => {
    if (!post.published) return post;
    const cover = covers.get(post.id);
    return { ...post, published: { ...post.published, cover: cover?.image || "", coverAlt: cover?.alt || "" } };
  });
  const article = (story: PostContent): PostContent => {
    const post = posts.find(item => item.published?.slug === story.slug);
    const photo = post && articlePhoto.get(post.id);
    return { ...story, cover: photo?.image || "", coverAlt: photo?.alt || "", content: (post && articleContent.get(post.id)) || story.content };
  };
  const locationFor = (src: string) => {
    const owner = used.get(photographKey(src));
    if (!owner) return undefined;
    if (owner.startsWith("slot:")) return slots[owner.slice(5)]?.route;
    if (owner.startsWith("gallery-index:")) return "/gallery";
    if (owner.startsWith("gallery-album:")) return `/gallery/${owner.slice(14)}`;
    if (owner.startsWith("journal-index:")) return "/journal";
    if (owner.startsWith("journal-article:")) {
      const post = posts.find(item => item.id === owner.slice(16));
      return post?.published ? `/journal/${post.published.slug}` : undefined;
    }
    return undefined;
  };
  return { assigned, directory, albumEntries, galleryAlbums, journalIndex, article, locationFor, unavailableCounts };
}
type Photography = ReturnType<typeof buildPhotography> & { reportUnavailable: (src: string) => void };
const PhotographyContext = createContext<Photography | null>(null);
export function WebsitePhotographyProvider({ children }: { children: ReactNode }) {
  const { entries, publicAlbums } = useGallery();
  const { publicPosts } = useJournal();
  const [unavailable, setUnavailable] = useState<Set<string>>(() => new Set());
  const reportUnavailable = useCallback((src: string) => {
    const key = photographKey(src);
    setUnavailable(previous => previous.has(key) ? previous : new Set([...previous, key]));
  }, []);
  const value = useMemo(() => ({ ...buildPhotography(entries, publicAlbums, publicPosts, unavailable), reportUnavailable }), [entries, publicAlbums, publicPosts, unavailable, reportUnavailable]);
  return <PhotographyContext.Provider value={value}>{children}</PhotographyContext.Provider>;
}
export function useWebsitePhotography() {
  const context = useContext(PhotographyContext);
  if (!context) throw new Error("WebsitePhotographyProvider is required");
  return context;
}
export function WebsitePhoto({ slot, fetchPriority, ...props }: ImgHTMLAttributes<HTMLImageElement> & { slot: string }) {
  const { assigned, reportUnavailable } = useWebsitePhotography();
  const photo = assigned[slot];
  if (!photo) return null;
  const priorityAttr = fetchPriority ? ({ fetchpriority: fetchPriority } as Record<string, string>) : undefined;
  return <img {...props} {...priorityAttr} key={photo.image} src={photo.image} alt={photo.alt} onError={event => { event.currentTarget.hidden = true; reportUnavailable(photo.image); props.onError?.(event); }} />;
}
