export type ImagePalette = { colors: string[]; direction: "warm" | "airy" | "botanical" | "vivid" | "moody"; description: string };

// Color sampling only: no object recognition, remote requests, or model inference.
export async function sampleInspirationImage(url: string): Promise<ImagePalette> {
  const image = new Image();
  image.src = url;
  await image.decode();
  const canvas = document.createElement("canvas");
  canvas.width = 64; canvas.height = 64;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("Image preview is unavailable in this browser.");
  ctx.drawImage(image, 0, 0, 64, 64);
  const pixels = ctx.getImageData(0, 0, 64, 64).data;
  const buckets = new Map<string, { count: number; r: number; g: number; b: number }>();
  let brightness = 0, saturation = 0, warmth = 0, green = 0, count = 0;
  for (let i = 0; i < pixels.length; i += 4) {
    if (pixels[i + 3] < 128) continue;
    const [r, g, b] = [pixels[i], pixels[i + 1], pixels[i + 2]];
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    brightness += (r + g + b) / 3;
    saturation += max ? (max - min) / max : 0;
    warmth += r - b;
    if (g > r * 1.05 && g > b * 1.05) green++;
    count++;
    const key = `${Math.floor(r / 48)}-${Math.floor(g / 48)}-${Math.floor(b / 48)}`;
    const bucket = buckets.get(key) || { count: 0, r: 0, g: 0, b: 0 };
    bucket.count++; bucket.r += r; bucket.g += g; bucket.b += b;
    buckets.set(key, bucket);
  }
  if (!count) throw new Error("This image is transparent. Try a photograph with visible colors.");
  const colors = [...buckets.values()].sort((a, b) => b.count - a.count).slice(0, 5).map(bucket => `rgb(${Math.round(bucket.r / bucket.count)}, ${Math.round(bucket.g / bucket.count)}, ${Math.round(bucket.b / bucket.count)})`);
  const direction = green / count > 0.18 ? "botanical" : brightness / count < 85 ? "moody" : brightness / count > 175 && saturation / count < 0.3 ? "airy" : saturation / count > 0.46 ? "vivid" : warmth / count > 12 ? "warm" : "airy";
  const descriptions = { botanical: "Foliage-led tones with a natural feel.", moody: "Deep tones with an intimate, evening feel.", airy: "Soft, light tones with room to breathe.", vivid: "Expressive color with a lively, floral feel.", warm: "Warm tones with a candlelit feeling." };
  return { colors, direction, description: descriptions[direction] };
}
