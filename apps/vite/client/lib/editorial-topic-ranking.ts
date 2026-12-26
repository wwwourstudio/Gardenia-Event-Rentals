import type { EditorialAlbum, EditorialPhoto, PreparationInput } from "./editorial-preparation";

/** Copy only fields approved for gallery display. Upload metadata, private
 * metadata and unpublished records are never sent. Existing public image
 * references are retained for cover selection; no pixels are interpreted. */
export function editorialSources(albums: readonly EditorialAlbum[], entries: readonly EditorialPhoto[]): PreparationInput {
  const selected = albums.filter(album => album.published).map(({id,title,description,category,coverId,published}) => ({id,title,description,category,coverId,published}));
  const ids = new Set(selected.map(album => album.id));
  return {
    albums: selected,
    entries: entries.filter(photo => photo.published && !!photo.galleryId && ids.has(photo.galleryId))
      .map(({id,title,note,alt,image,galleryId,published}) => ({id,title,note,alt,image,galleryId,published})),
  };
}
const tokens = (value: string) => new Set(value.toLowerCase().match(/[a-z0-9]{2,}/g) ?? []);
export type EditorialRanking = "checked-jepa" | "text-match";
export function rankEditorialTopics(albums: readonly EditorialAlbum[], topic: string, score?: (query: string, document: string) => number | null) {
  const candidates = albums.filter(album => album.published);
  const query = topic.trim().slice(0, 120) || "Gardenia event design inspiration";
  const doc = (album: EditorialAlbum) => `${album.title} ${album.category} ${album.description}`.slice(0, 600);
  // Do not repeatedly activate the model on private/unbounded input. If any
  // candidate is unscorable, rank all with the same honest fallback method.
  if (score && candidates.length > 0 && candidates.length <= 64) {
    try {
      const ranked = candidates.map((album,index) => ({album,index,score:score(query,doc(album))}));
      if (ranked.every(item => typeof item.score === "number" && Number.isFinite(item.score))) {
        return { method: "checked-jepa" as const, albums: ranked.sort((a,b)=>(b.score as number)-(a.score as number)||a.index-b.index).map(item=>item.album) };
      }
    } catch { /* Safe fallback; no model result is treated as evidence. */ }
  }
  const queryTerms = tokens(query);
  const ranked = candidates.map((album,index) => ({album,index,score:[...tokens(doc(album))].filter(word=>queryTerms.has(word)).length}));
  return { method: "text-match" as const, albums: ranked.sort((a,b)=>b.score-a.score||a.index-b.index).map(item=>item.album) };
}
