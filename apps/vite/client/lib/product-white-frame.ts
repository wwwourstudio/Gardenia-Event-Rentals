export type FrameSpacing = "standard" | "closer";

/** Bounded fit-inside geometry. Neither choice crops the source. */
export function studioFrameGeometry(width: number, height: number, spacing: FrameSpacing = "standard") {
  if (!Number.isSafeInteger(width) || !Number.isSafeInteger(height) || width < 1 || height < 1 || Math.max(width, height) > 1100) throw new Error("Use a photo prepared by the local uploader.");
  const fill = spacing === "closer" ? 0.95 : 0.88;
  const side = Math.min(1100, Math.ceil(Math.max(width, height) / fill));
  const scale = Math.min(1, side * fill / Math.max(width, height));
  const drawWidth = Math.max(1, Math.round(width * scale));
  const drawHeight = Math.max(1, Math.round(height * scale));
  return { side, drawWidth, drawHeight, x: Math.floor((side - drawWidth) / 2), y: Math.floor((side - drawHeight) / 2) };
}
