import { assetPath } from "./assetPath";

// Saved Studio content may have been authored at a different deployment base.
// Rebase our own durable assets, not remote portfolio URLs, data or blob URLs.
export function photographSource(src: string): string {
  if (!src || /^(data:|blob:)/i.test(src)) return src;
  const local = src.match(/(?:^|\/)(mercury-(?:attachments|stock)\/[^?#]+)/);
  return local ? assetPath(local[1]) : src.trim();
}

// Renditions and crops retain the identity of the original photograph.
export function photographKey(src: string): string {
  if (!src) return "";
  const wix = src.match(/(?:media\/)([^/]+?)(?:\/|$|\?)/);
  if (wix) return wix[1];
  return src.split(/[?#]/)[0].replace(/^https?:\/\/[^/]+/, "").replace(/.*\/mercury-attachments\//, "mercury-attachments/");
}

export const MIN_GALLERY_PHOTOS = 10;
// The directory uses a separate image to avoid repeating it inside the album.
export const MIN_GALLERY_LIBRARY_PHOTOS = MIN_GALLERY_PHOTOS + 1;
