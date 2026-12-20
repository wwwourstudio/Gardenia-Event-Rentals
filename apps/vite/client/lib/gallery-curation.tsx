import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import { useGallery, type GalleryEntry } from "./gallery-store";
import { useGardeniaEdit } from "./gardenia-edit";
import { editMoods } from "./gardenia-matching";
import { useBrowserJepa } from "./browser-jepa";

type Taste = { enabled: boolean; liked: string[]; hidden: string[] };
const key = "gardenia-gallery-taste-v1";
const blank: Taste = { enabled: true, liked: [], hidden: [] };
function readTaste(): Taste {
  try {
    const value = JSON.parse(sessionStorage.getItem(key) || "null");
    if (value && typeof value.enabled === "boolean" && Array.isArray(value.liked) && Array.isArray(value.hidden)) return { enabled: value.enabled, liked: value.liked.filter((id: unknown) => typeof id === "string").slice(-80), hidden: value.hidden.filter((id: unknown) => typeof id === "string").slice(-80) };
  } catch { /* In-memory curation still works without storage. */ }
  return blank;
}
function useCurationState() {
  const { pathname } = useLocation();
  const { visible, loading } = useGallery();
  const { mood, explored } = useGardeniaEdit();
  const { approvedPreferences, syncPreferenceSignals, reviewPreference, recordEvent, active: modelActive, scoreMetadata } = useBrowserJepa();
  const [taste, setTaste] = useState(readTaste);
  const [revision, setRevision] = useState(0);
  const [notice, setNotice] = useState("");
  const signature = visible.map(photo => `${photo.id}:${photo.image}:${photo.title}:${photo.note}:${photo.alt}:${photo.category}:${photo.galleryId}`).join("|");
  const approvedWeightSignature = JSON.stringify(approvedPreferences.map(preference => [preference.category, preference.weight]).sort());
  const modelQuery = `${explored ? `${editMoods[mood].title} ${editMoods[mood].terms.join(" ")}` : ""} ${approvedPreferences.map(preference => preference.category).join(" ")}`;
  useEffect(() => {
    if (loading) return;
    const signals = new Map<string, string[]>();
    for (const photo of visible.filter(item => taste.liked.includes(item.id))) signals.set(photo.category, [...(signals.get(photo.category) || []), photo.id]);
    syncPreferenceSignals([...signals].map(([category, sources]) => ({ category, sources })));
  }, [visible, loading, taste.liked, syncPreferenceSignals]);
  const ranked = useMemo(() => {
    const hasDirection = taste.enabled && (explored || approvedPreferences.length > 0);
    const pool = visible.filter(photo => !taste.hidden.includes(photo.id));
    const candidates = pool.filter((photo, index, all) => !!photo.image.trim() && all.findIndex(item => item.image === photo.image) === index);
    let previous: string[] = [];
    try { const saved = JSON.parse(sessionStorage.getItem("gardenia-last-curated-photos") || "[]"); if (Array.isArray(saved)) previous = saved.filter(id => typeof id === "string"); } catch { /* Optional repeat avoidance. */ }
    const ordered = candidates.map(photo => {
      const text = `${photo.title} ${photo.note} ${photo.category}`.toLowerCase();
      const sharedMood = taste.enabled && explored ? editMoods[mood].terms.filter(term => text.includes(term)).length : 0;
      const approvedWeight = approvedPreferences.find(preference => preference.category === photo.category)?.weight || 0;
      const similarity = hasDirection && modelActive ? scoreMetadata(modelQuery, text) : null;
      // Real saved target-encoder weights, not a request to the advisory-text
      // endpoint. Keep the learned signal bounded and preserve explicit consent.
      const learned = similarity === null ? 0 : Math.max(-1, Math.min(1, similarity));
      const tieBreak = [...`${photo.id}:${pathname}:${revision}`].reduce((hash, character) => Math.imul(hash ^ character.charCodeAt(0), 16777619) >>> 0, 2166136261) / 4294967296;
      // Explicit visitor decisions dominate; the model is only a bounded
      // tie-breaker. Unweighted browsing still explores the full public pool.
      const rank = hasDirection ? -(approvedWeight * 10 + Math.min(sharedMood, 4) * 2 + learned * 0.4) + tieBreak * 0.01 : -Math.log(Math.max(Math.random(), .00001));
      return { photo, rank };
    }).sort((a, b) => a.rank - b.rank).map(item => item.photo);
    // Avoid the photograph shown in each corresponding slot on the last page.
    // Bounded rotations keep a unique selection without a rejection loop.
    if (ordered.length > 1 && !hasDirection) {
      let best = [...ordered]; let fewest = ordered.length + 1;
      for (let shift = 0; shift < ordered.length; shift++) {
        const candidate = [...ordered.slice(shift), ...ordered.slice(0, shift)];
        const repeats = candidate.reduce((count, photo, index) => count + (previous[index] === photo.id ? 1 : 0), 0);
        if (repeats < fewest) { best = candidate; fewest = repeats; }
        if (!repeats) break;
      }
      return best;
    }
    return ordered;
  // Route changes, explicit refreshes and consent toggles reshuffle. Likes affect
  // the next selection rather than replacing a photograph under an active control.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, signature, revision, mood, explored, taste.enabled, taste.hidden, approvedWeightSignature, modelActive, scoreMetadata, modelQuery]);
  const previousOrder = useRef<string | null>(null);
  useEffect(() => {
    if (loading) return;
    const order = ranked.map(photo => photo.id).join("|");
    if (previousOrder.current !== null && previousOrder.current !== order) recordEvent("recommendation", "Photo selection changed", `Published photos selected using ${taste.enabled && (explored || approvedPreferences.length) ? `explicit mood and approved category weights${modelActive ? ", with bounded browser-trained metadata similarity" : ""}` : "unweighted exploration"}. Applies only to this visitor’s browser, never a global site rewrite. No image recognition or match-quality guarantee.`);
    previousOrder.current = order;
  }, [ranked, loading, recordEvent, taste.enabled, modelActive, explored, approvedPreferences.length]);
  useEffect(() => {
    if (loading || !ranked[0]) return;
    try { sessionStorage.setItem("gardenia-last-curated-photos", JSON.stringify(ranked.map(photo => photo.id))); } catch { /* No effect on browsing. */ }
  }, [ranked, loading]);
  const save = (next: Taste, message: string) => {
    setTaste(next);
    try { sessionStorage.setItem(key, JSON.stringify(next)); setNotice(message); }
    catch { setNotice(`${message} Storage is unavailable; this lasts only until refresh.`); }
  };
  const like = (photo: GalleryEntry) => {
    if (taste.liked.includes(photo.id)) { save({ ...taste, liked: taste.liked.filter(id => id !== photo.id) }, "Like removed. Suggestions will use your remaining likes. Your quote is unchanged."); return; }
    const liked = [...taste.liked, photo.id].slice(-80);
    const signals = new Map<string, string[]>();
    for (const source of visible.filter(item => liked.includes(item.id))) signals.set(source.category, [...(signals.get(source.category) || []), source.id]);
    // “More like this” is the explicit preference decision. Browsing alone never
    // approves a category or overrides an existing rejected/hidden preference.
    syncPreferenceSignals([...signals].map(([category, sources]) => ({ category, sources })));
    reviewPreference(`category:${photo.category}`, "approved");
    save({ ...taste, liked, hidden: taste.hidden.filter(id => id !== photo.id) }, taste.enabled ? `We’ll show more ${photo.category.toLowerCase()} inspiration. Undo with the same button. Your quote is unchanged.` : "Preference saved. Turn personal suggestions on in settings to use it. Your quote is unchanged.");
  };
  const reason = (photo?: GalleryEntry) => !taste.enabled ? "A fresh selection from the studio" : photo && approvedPreferences.some(p => p.category === photo.category) ? "Matches a preference you approved" : explored && photo && modelActive && (scoreMetadata(modelQuery, `${photo.title} ${photo.note} ${photo.category}`) ?? 0) > 0 ? "Its description connects with your selected direction" : explored && photo && editMoods[mood].terms.some(term => `${photo.title} ${photo.note} ${photo.category}`.toLowerCase().includes(term)) ? `Shares details with ${editMoods[mood].title.toLowerCase()}` : "A different perspective from the studio";
  return { photos: ranked, loading, taste, notice, like, reason, next: () => { setRevision(value => value + 1); setNotice("A fresh selection is ready. Your event details and quote are unchanged."); }, hide: (photo: GalleryEntry) => { if (!visible.some(item => item.id !== photo.id && !taste.hidden.includes(item.id))) { setNotice("This is the last visible photograph. Reset photo preferences to restore other perspectives."); return; } save({ ...taste, hidden: [...taste.hidden, photo.id].slice(-80) }, "Photograph hidden from this tab’s curation."); setRevision(value => value + 1); }, toggle: () => save({ ...taste, enabled: !taste.enabled }, taste.enabled ? "Taste-based weighting is off. Gallery selections still rotate." : "Taste-based weighting is on for this tab."), reset: () => { save(blank, "Photo preferences reset. Your event plan and quote were not changed."); setRevision(value => value + 1); } };
}
const CurationContext = createContext<ReturnType<typeof useCurationState> | null>(null);
export function GalleryCurationProvider({ children }: { children: ReactNode }) {
  const state = useCurationState();
  return <CurationContext.Provider value={state}>{children}</CurationContext.Provider>;
}
export function useGalleryCuration() {
  const value = useContext(CurationContext);
  if (!value) throw new Error("GalleryCurationProvider is required");
  return value;
}
export function useCuratedPhoto(slot = 0) {
  const { photos } = useGalleryCuration();
  return photos.length ? photos[slot % photos.length] : undefined;
}
