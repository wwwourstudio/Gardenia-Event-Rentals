/**
 * Owner-local photo review only. No URLs, uploads, persistence or product edits.
 * File bytes and hashes identify source references; they do not prove product
 * identity, variant material, photo rights, or publication approval.
 */
export type PhotoReference = { sku: string; file: string; sha256: string; review: string; variant?: string };
export type PhotoManifest = { references: PhotoReference[]; issues: string[] };
const id = /^[A-Za-z0-9_-]{1,128}$/;
const filename = /^[A-Za-z0-9_-]{1,120}\.(?:jpe?g|png)$/i;
const digest = /^[a-f0-9]{64}$/;
export const MAX_PHOTO_BYTES = 8 * 1024 * 1024;
export const MAX_REVIEW_BYTES = 64 * 1024 * 1024;
export const MAX_REVIEW_FILES = 40;

export function parsePrivatePhotoManifest(value: unknown, allowedSkus: readonly string[]): PhotoManifest {
  const refs: PhotoReference[] = [], issues: string[] = [];
  const allowed = new Set(allowedSkus), names = new Set<string>(), hashes = new Set<string>();
  const skuCounts = new Map<string, number>();
  for (const sku of allowedSkus) skuCounts.set(sku.toLowerCase(), (skuCounts.get(sku.toLowerCase()) || 0) + 1);
  const photos = (value as { photos?: unknown } | null)?.photos;
  if (!Array.isArray(photos) || photos.length < 1 || photos.length > MAX_REVIEW_FILES) throw new Error("Choose a manifest containing 1–40 source references.");
  for (const entry of photos) {
    if (!entry || typeof entry !== "object") { issues.push("Invalid reference record."); continue; }
    const {sku,file,sha256,review,variant} = entry as Record<string,unknown>;
    if (typeof sku !== "string" || !id.test(sku) || !allowed.has(sku) || skuCounts.get(sku.toLowerCase()) !== 1) { issues.push("Reference has no exact active inventory SKU; no match inferred."); continue; }
    if (typeof file !== "string" || !filename.test(file) || typeof sha256 !== "string" || !digest.test(sha256)
      || typeof review !== "string" || !review.trim() || review.length > 280
      || (variant !== undefined && (typeof variant !== "string" || !variant.trim() || variant.length > 80))) {
      issues.push(`${sku}: invalid source reference metadata.`); continue;
    }
    if (names.has(file) || hashes.has(sha256)) { issues.push(`${sku}: duplicate reference needs review.`); continue; }
    names.add(file); hashes.add(sha256);
    refs.push({sku,file,sha256,review,...(typeof variant === "string" ? {variant} : {})});
  }
  return {references:refs,issues};
}

/** Read raster dimensions without decoding an unbounded compressed image. */
export function inspectReferenceRaster(bytes: Uint8Array) {
  const view = new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  const safe = (w:number,h:number) => Number.isInteger(w)&&Number.isInteger(h)&&w>0&&h>0&&w<=4096&&h<=4096&&w*h<=12_000_000;
  if (bytes.length >= 24 && [137,80,78,71,13,10,26,10].every((v,i)=>bytes[i]===v) && view.getUint32(8)===13 && view.getUint32(12)===0x49484452) {
    const width=view.getUint32(16),height=view.getUint32(20);
    return safe(width,height)?{type:"image/png",width,height}:null;
  }
  if (bytes.length < 4 || bytes[0]!==255 || bytes[1]!==216) return null;
  let i=2;
  while(i+3<bytes.length) {
    if(bytes[i++]!==255) return null;
    while(i<bytes.length&&bytes[i]===255)i++;
    const marker=bytes[i++];
    if(marker===217||marker===218)return null;
    if(marker===1||(marker>=208&&marker<=215))continue;
    if(i+2>bytes.length)return null;
    const length=view.getUint16(i);
    if(length<2||i+length>bytes.length)return null;
    if([192,193,194,195,197,198,199,201,202,203,205,206,207].includes(marker)&&length>=8) {
      const height=view.getUint16(i+3),width=view.getUint16(i+5);
      return safe(width,height)?{type:"image/jpeg",width,height}:null;
    }
    i+=length;
  }
  return null;
}

export async function verifyPrivatePhotoReference(reference: PhotoReference,file: File) {
  if(!reference || file.name!==reference.file || !file.size || file.size>MAX_PHOTO_BYTES) return null;
  const bytes=new Uint8Array(await file.arrayBuffer());
  const raster=inspectReferenceRaster(bytes);
  if(!raster || (file.type && file.type!==raster.type) || (/\.png$/i.test(file.name)!==(raster.type==="image/png")))return null;
  const actual=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes))).map(v=>v.toString(16).padStart(2,"0")).join("");
  return actual===reference.sha256 ? {raster,blob:new Blob([bytes],{type:raster.type})} : null;
}
