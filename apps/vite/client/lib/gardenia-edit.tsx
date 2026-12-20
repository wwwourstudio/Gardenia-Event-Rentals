import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useRentals } from "./rental-store";
import { galleryPhotos, useGallery } from "./gallery-store";
import { editMoods, matchGalleryAlbums, matchRentalPieces, moodForStyle, moodFromText, type EditMood } from "./gardenia-matching";
import { isEventDate } from "./public-validation";
import type { ImagePalette } from "./inspiration-image";
import { useCelebrationNotebook } from "./celebration-notebook";
import { useRecommendationMemory } from "./recommendation-memory";
import { useBrowserJepa } from "./browser-jepa";
import type { Keepsake } from "./celebration-notebook";
import { useInquiryBoard } from "./inquiry-board";
import { needsRentalInquiry } from "./rental-pricing";

export type InspirationImage = { url: string; name: string; palette: ImagePalette };
function useEditState() {
  const notebook = useCelebrationNotebook();
  const guidance = useRecommendationMemory();
  const browserModel = useBrowserJepa();
  const board = useInquiryBoard();
  const { products, cart, eventPlan, setEventPlan, eventDate, address, available } = useRentals();
  const { publicAlbums, entries } = useGallery();
  const [image, setImage] = useState<InspirationImage | null>(null);
  const [sourceId, setSourceId] = useState("");
  const [dismissed, setDismissed] = useState<string[]>([]);
  const [explored, setExplored] = useState(false);
  const [atelierDraftError, setAtelierDraftError] = useState("");
  const [atelierDraft, setAtelierDraft] = useState<{ plan: typeof eventPlan; date: string; address: string } | null>(null);
  const mood = moodForStyle(eventPlan.style);
  const sourceAlbum = publicAlbums.find(album => album.id === sourceId);
  const boardSource = board.photos.find(photo => photo.id === board.activeId);
  const paletteDirection = boardSource?.palette.direction || image?.palette.direction;
  const boardText = boardSource ? board.photos.map(photo => photo.note).join(" ") : "";
  const sourceText = `${sourceAlbum ? `${sourceAlbum.title} ${sourceAlbum.description} ${galleryPhotos(sourceAlbum, entries, true).map(photo => `${photo.title} ${photo.note}`).join(" ")}` : ""} ${boardText}`;
  useEffect(() => () => { if (image) URL.revokeObjectURL(image.url); }, [image]);
  const chooseMood = (id: EditMood) => { setEventPlan(previous => ({ ...previous, style: editMoods[id].style })); setDismissed([]); setExplored(true); };
  const chooseAlbum = (id: string) => {
    const album = publicAlbums.find(candidate => candidate.id === id);
    if (!album) return false;
    const text = `${album.title} ${album.description} ${galleryPhotos(album, entries, true).map(photo => `${photo.title} ${photo.note}`).join(" ")}`;
    chooseMood(moodFromText(text)); board.select(null); setImage(null); setSourceId(id);
    return true;
  };
  const adoptImage = (next: InspirationImage) => { board.select(null); setImage(next); setSourceId(""); setDismissed([]); setExplored(true); };
  const clearSource = () => { setImage(null); setSourceId(""); board.select(null); };
  const validDate = isEventDate(eventDate);
  const notebookText = notebook.ideas.map(idea => idea.text).join(" ");
  const eventContext = `${eventPlan.eventType} ${eventPlan.setting} ${eventPlan.focus.join(" ")} ${eventPlan.notes}`;
  const modelQuery = `${editMoods[mood].title} ${editMoods[mood].terms.join(" ")} ${paletteDirection || ""} ${sourceText} ${eventContext}`;
  const scoreDirection = (text: string, direction: EditMood = mood) => browserModel.scoreMetadata(`${editMoods[direction].title} ${editMoods[direction].terms.join(" ")} ${paletteDirection || ""} ${sourceText} ${eventContext}`, text);
  // Atelier can show inquiry-only inspiration without ever making it eligible
  // for cart insertion. Other Compass/quote consumers keep the strict list.
  const atelierMatches = matchRentalPieces({ products, cart, plan: eventPlan, venue: address, mood, palette: paletteDirection, sourceText: `${sourceText} ${notebookText}`, sourceLabel: notebook.ideas.length ? "Shares details with your inspiration references." : undefined, dismissed, hasDate: validDate, available, preferences: guidance.recommendationPreferences, eventDate, learnedSimilarity: browserModel.active ? scoreDirection : undefined, includeInquiry: true, includeSelected: true, limit: products.length });
  const matches = atelierMatches.filter(match => !needsRentalInquiry(match.product) && !cart.some(line => line.productId === match.product.id)).slice(0, 6);
  const atelierGalleries = matchGalleryAlbums(publicAlbums, entries, mood, paletteDirection, sourceId, browserModel.active ? text => browserModel.scoreMetadata(modelQuery, text) : undefined, publicAlbums.length);
  const galleries = atelierGalleries.slice(0, 3).map(match => ({ ...match, explanation: browserModel.explainMetadata(modelQuery, match.metadataText) }));
  const galleryOrder = galleries.map(match => match.album.id).join("|");
  const recordRecommendations = browserModel.recordRecommendations;
  useEffect(() => {
    if (!publicAlbums.length) return;
    recordRecommendations(galleryOrder ? galleryOrder.split("|") : [], browserModel.active ? "Local metadata model + styling rules; only approved, evidenced preference weights are eligible." : "Styling-rule ranking; the learned model is off. Your mood and source selection still apply.");
  }, [galleryOrder, browserModel.active, recordRecommendations, publicAlbums.length]);
  const connectIdeas = (ideas: Keepsake[] = notebook.ideas) => {
    setEventPlan(previous => ({ ...previous, inspiration: ideas.map(idea => ({ ...idea })) }));
  };
  const forget = (kind: Keepsake["kind"], id: string) => {
    notebook.forget(kind, id);
    setEventPlan(previous => ({ ...previous, inspiration: previous.inspiration?.filter(idea => idea.kind !== kind || idea.id !== id) }));
  };
  const clearNotebook = () => {
    notebook.clearNotebook();
    setEventPlan(previous => ({ ...previous, inspiration: [] }));
  };
  return { ...notebook, ...guidance, board, forget, clearNotebook, connectIdeas, mood, image, sourceAlbum, matches, atelierMatches, galleries, atelierGalleries, atelierDraftError, setAtelierDraftError, atelierDraft, setAtelierDraft, scoreDirection, explored: explored || eventPlan.style !== "Romantic & timeless" || !!boardSource, validDate, chooseMood, chooseAlbum, adoptImage, clearSource, dismissed, dismiss: (id: string) => setDismissed(previous => [...new Set([...previous, id])]), restore: () => setDismissed([]) };
}
const EditContext = createContext<ReturnType<typeof useEditState> | null>(null);
export function GardeniaEditProvider({ children }: { children: ReactNode }) { const value = useEditState(); return <EditContext.Provider value={value}>{children}</EditContext.Provider>; }
export function useGardeniaEdit() { const value = useContext(EditContext); if (!value) throw new Error("GardeniaEditProvider is required"); return value; }
