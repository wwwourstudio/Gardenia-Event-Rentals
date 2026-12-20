import { useEffect, useRef, useState } from "react";
import { sampleInspirationImage, type ImagePalette } from "./inspiration-image";

export type BoardPhoto = { id: string; name: string; dataUrl: string; note: string; palette: ImagePalette };
type BoardData = { title: string; photos: BoardPhoto[]; activeId: string | null };
const storageKey = "gardenia-inquiry-board-v1";
const empty = (): BoardData => ({ title: "My celebration inspiration", photos: [], activeId: null });
export const boardPhotoLimit = 6;

function readBoard(): BoardData {
  try {
    const data = JSON.parse(sessionStorage.getItem(storageKey) || "null");
    if (!data || !Array.isArray(data.photos)) return empty();
    const photos: BoardPhoto[] = data.photos.filter((photo: BoardPhoto) => photo && typeof photo.id === "string" && typeof photo.name === "string" && typeof photo.note === "string" && photo.note.length <= 400 && typeof photo.dataUrl === "string" && photo.dataUrl.startsWith("data:image/jpeg;base64,") && photo.dataUrl.length <= 360000 && photo.palette && ["warm", "airy", "botanical", "vivid", "moody"].includes(photo.palette.direction) && Array.isArray(photo.palette.colors) && photo.palette.colors.length <= 5 && photo.palette.colors.every(color => /^rgb\(\d{1,3}, \d{1,3}, \d{1,3}\)$/.test(color)) && typeof photo.palette.description === "string").slice(0, boardPhotoLimit);
    return { title: typeof data.title === "string" ? data.title.slice(0, 100) : empty().title, photos, activeId: photos.some(photo => photo.id === data.activeId) ? data.activeId : null };
  } catch { return empty(); }
}

async function preparePhoto(file: File): Promise<Omit<BoardPhoto, "id" | "note">> {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) throw new Error("Choose JPG, PNG or WebP photos. Export HEIC or PDF boards as images first.");
  if (file.size > 10 * 1024 * 1024) throw new Error("Each original photo must be 10 MB or smaller.");
  const url = URL.createObjectURL(file);
  try {
    const image = new Image(); image.src = url; await image.decode();
    if (!image.naturalWidth || image.naturalWidth * image.naturalHeight > 40000000) throw new Error("This photo is too large to process. Export a smaller copy first.");
    const canvas = document.createElement("canvas");
    const scale = Math.min(1, 1200 / Math.max(image.naturalWidth, image.naturalHeight));
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale)); canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("This browser cannot prepare photos. You can still share a board link.");
    context.fillStyle = getComputedStyle(document.documentElement).getPropertyValue("--background").trim();
    context.fillRect(0, 0, canvas.width, canvas.height); context.drawImage(image, 0, 0, canvas.width, canvas.height);
    let dataUrl = canvas.toDataURL("image/jpeg", .78);
    if (dataUrl.length > 360000) dataUrl = canvas.toDataURL("image/jpeg", .5);
    if (dataUrl.length > 360000) throw new Error("This photo has too much detail for a tab draft. Choose a smaller copy or share a board link.");
    const palette = await sampleInspirationImage(dataUrl);
    return { name: file.name.slice(0, 160), dataUrl, palette };
  } finally { URL.revokeObjectURL(url); }
}

export function useInquiryBoard() {
  const [data, setData] = useState<BoardData>(readBoard);
  const [busy, setBusy] = useState(false);
  const [stored, setStored] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const lock = useRef(false);
  const current = useRef(data); current.current = data;
  useEffect(() => {
    try { sessionStorage.setItem(storageKey, JSON.stringify(data)); setStored(true); }
    catch { setStored(false); }
  }, [data]);

  async function addFiles(files: File[]) {
    if (lock.current || !files.length) return;
    lock.current = true; setBusy(true); setError(""); setNotice("");
    const additions: BoardPhoto[] = [];
    const messages: string[] = []; let added = 0;
    try {
      for (const file of files) {
        if (current.current.photos.length + additions.length >= boardPhotoLimit) { messages.push("Your board holds six photos. Remove one to add another."); break; }
        try {
          const prepared = await preparePhoto(file);
          if ([...current.current.photos, ...additions].some(photo => photo.dataUrl === prepared.dataUrl)) { messages.push("A repeated photo was skipped."); continue; }
          additions.push({ ...prepared, id: crypto.randomUUID(), note: "" }); added++;
        } catch (failure) { messages.push(failure instanceof Error ? failure.message : "A photo could not be opened. Try another image."); }
      }
      // Decoding is asynchronous: preserve notes, removals and title edits made
      // while files were being prepared instead of restoring an old snapshot.
      setData(previous => ({ ...previous, photos: [...previous.photos, ...additions].slice(0, boardPhotoLimit) }));
      if (added) setNotice(`${added} ${added === 1 ? "photo added" : "photos added"}. Add a note about what you love in each.`);
      setError([...new Set(messages)].join(" "));
      return added > 0 || messages.includes("A repeated photo was skipped.");
    } finally { lock.current = false; setBusy(false); }
  }

  async function importPhoto(url: string, name: string) {
    if (!url.startsWith("blob:") && !url.startsWith("data:image/")) return;
    try {
      const blob = await (await fetch(url)).blob();
      return await addFiles([new File([blob], name, { type: blob.type })]);
    } catch { setError("Your Atelier photo is no longer available. Choose it again from your device."); }
  }

  return {
    ...data, busy, stored, notice, error, addFiles, importPhoto,
    setTitle: (title: string) => setData(previous => ({ ...previous, title: title.slice(0, 100) })),
    select: (activeId: string | null) => setData(previous => ({ ...previous, activeId })),
    updateNote: (id: string, note: string) => setData(previous => ({ ...previous, photos: previous.photos.map(photo => photo.id === id ? { ...photo, note: note.slice(0, 400) } : photo) })),
    remove: (id: string) => { setData(previous => ({ ...previous, photos: previous.photos.filter(photo => photo.id !== id), activeId: previous.activeId === id ? null : previous.activeId })); setNotice("Photo removed from this board."); setError(""); },
  };
}

export function boardMessage(title: string, photos: BoardPhoto[]) {
  if (!photos.length) return [];
  return ["", `INSPIRATION BOARD · ${title || "My celebration inspiration"}`, ...photos.map((photo, index) => `${index + 1}. ${photo.name}\n   What I love: ${photo.note.trim() || "Open to studio interpretation"}\n   Sampled palette: ${photo.palette.colors.join(" / ")}`), "Photo files are not uploaded by this form. The PDF board accompanies the downloadable email draft, or must be attached manually. Palette sampling is not image recognition; inspiration is not a promise of inventory or an exact recreation."];
}
