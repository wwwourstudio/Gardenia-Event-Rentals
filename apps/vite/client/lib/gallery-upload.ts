import type { GalleryEntry } from "./gallery-store";

export const galleryImageAccept = "image/jpeg,image/png,image/webp";

export async function readGalleryImage(file: File): Promise<string> {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) throw new Error("Choose a JPG, PNG, or WebP image.");
  if (file.size > 15 * 1024 * 1024) throw new Error("Each image must be 15 MB or smaller.");
  const url = URL.createObjectURL(file);
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const photo = new Image();
      photo.onload = () => resolve(photo);
      photo.onerror = () => reject(new Error("This image couldn’t be read. Try exporting it as a JPG or PNG."));
      photo.src = url;
    });
    if (!image.naturalWidth || !image.naturalHeight || image.naturalWidth * image.naturalHeight > 100_000_000) throw new Error("This image is too large to process. Resize it to under 100 megapixels.");
    const scale = Math.min(1, 2200 / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("This browser can’t process images. Try another browser.");
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/webp", 0.88);
  } finally { URL.revokeObjectURL(url); }
}

export async function createGalleryEntry(file: File, category: string): Promise<GalleryEntry> {
  const image = await readGalleryImage(file);
  const originalName = file.name.replace(/\.[^.]+$/, "").replace(/([a-z])([A-Z])/g, "$1 $2").replace(/[-_]+/g, " ").trim();
  const title = originalName.slice(0, 100) || "Untitled photograph";
  return { id: crypto.randomUUID(), image, title, category, alt: "", note: "", layout: "gallery-placement-detail", published: false, automation: { originalName: file.name, basis: "review", batchId: "" } };
}
