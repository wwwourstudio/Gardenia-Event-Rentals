import { testOperationsContract } from "./operations-endpoint";
import { testWorkflowRegistry } from "./operations-workflows";
import type { RuntimeService } from "./operations-registry";

export type HelperId = "catalog" | "gallery" | "contracts";
export type AuditProduct = { id: string; name: string; category: string; description: string; dimensions: string; stock: number; price: number; hasImage: boolean };
export type AuditAlbum = { id: string; title: string; description: string; coverId: string };
export type AuditPhoto = { id: string; galleryId: string; title: string; alt: string; note: string; imageKey: number; hasImage: boolean };
export type LocalAuditInput = { tasks: HelperId[]; products: AuditProduct[]; categories: string[]; albums: AuditAlbum[]; photos: AuditPhoto[]; services: RuntimeService[] };
export type AuditFinding = { id: string; helper: HelperId; title: string; notes: string[]; to: string; action: string; className: string };
export type LocalAuditReport = {
  schema: "gardenia.local-audit.v1"; method: "deterministic-local-rules"; tasks: HelperId[];
  checked: { products: number; albums: number; photos: number }; findings: AuditFinding[];
  findingCount: number; truncated: boolean; tests: { id: string; label: string; passed: boolean; className: string }[];
  services: RuntimeService[]; remoteVerified: false;
};

// Only explicitly selected public metadata is accepted; no clients, quotes, dates,
// image bytes, browser activity, endpoint URLs, or credentials belong in this job.
export function auditLocalSources(input: LocalAuditInput): LocalAuditReport {
  if (input.products.length + input.photos.length + input.albums.length > 10000) throw new Error("This run exceeds 10,000 public records. Narrow the source library before retrying.");
  const findings: AuditFinding[] = [];
  const add = (helper: HelperId, id: string, title: string, notes: string[], to: string, action: string) => {
    if (notes.length) findings.push({ id: `${helper}-${id}`, helper, title, notes, to, action, className: `helper-finding-${helper}` });
  };
  if (input.tasks.includes("catalog")) {
    for (const product of input.products) {
      const notes: string[] = [];
      if (!product.name.trim()) notes.push("Add an owner-confirmed product name.");
      if (!product.description.trim()) notes.push("Add a factual description for grounded recommendations.");
      if (!product.dimensions.trim()) notes.push("Confirm dimensions before suggesting suitability.");
      if (!product.hasImage) notes.push("Add an authorized product image.");
      if (!product.category.trim() || !input.categories.includes(product.category)) notes.push("Connect this piece to an existing rental category.");
      if (!Number.isFinite(product.price) || product.price < 0) notes.push("Correct the base rental rate; invalid rates cannot be offered.");
      if (!Number.isSafeInteger(product.stock) || product.stock < 0) notes.push("Correct owned stock to a non-negative whole number.");
      else if (product.stock === 0) notes.push("Zero owned stock: this piece is excluded from scenario suggestions.");
      add("catalog", product.id, product.name || "Unnamed product", notes, `/dashboard/products?product=${encodeURIComponent(product.id)}`, "Review product");
    }
  }
  if (input.tasks.includes("gallery")) {
    const albumIds = new Set(input.albums.map(album => album.id));
    for (const album of input.albums) {
      const photos = input.photos.filter(photo => photo.galleryId === album.id);
      const notes: string[] = [];
      if (!album.title.trim()) notes.push("Add a collection title.");
      if (!album.description.trim()) notes.push("Add an introductory description for editorial preparation.");
      if (!photos.length) notes.push("This published album has no published photographs.");
      if (photos.length && !photos.some(photo => photo.id === album.coverId && photo.hasImage)) notes.push("Choose a published cover with an image; the public view may be using a fallback.");
      const missingAlt = photos.filter(photo => !photo.alt.trim()).length;
      const missingNote = photos.filter(photo => !photo.note.trim()).length;
      const missingImage = photos.filter(photo => !photo.hasImage).length;
      const keys = photos.filter(photo => photo.hasImage).map(photo => photo.imageKey);
      const repeats = keys.length - new Set(keys).size;
      if (missingAlt) notes.push(`${missingAlt} published photo(s) need descriptive alt text.`);
      if (missingNote) notes.push(`${missingNote} photo(s) need factual captions before draft assembly.`);
      if (missingImage) notes.push(`${missingImage} photo record(s) have no image reference.`);
      if (repeats) notes.push(`${repeats} repeated image reference(s); confirm intentional reuse. Image contents were not analyzed.`);
      add("gallery", album.id, album.title || "Untitled gallery", notes, `/dashboard/gallery?gallery=${encodeURIComponent(album.id)}`, "Review gallery");
    }
    for (const photo of input.photos.filter(photo => !albumIds.has(photo.galleryId))) add("gallery", photo.id, photo.title || "Unassigned photograph", ["Published photo has no published parent album; it is not included in public editorial preparation."], "/dashboard/gallery", "Review galleries");
  }
  const tests = input.tasks.includes("contracts") ? [...testOperationsContract(), ...testWorkflowRegistry(new Set(input.services.map(service => service.id)))] : [];
  return { schema: "gardenia.local-audit.v1", method: "deterministic-local-rules", tasks: [...input.tasks], checked: { products: input.tasks.includes("catalog") ? input.products.length : 0, albums: input.tasks.includes("gallery") ? input.albums.length : 0, photos: input.tasks.includes("gallery") ? input.photos.length : 0 }, findings: findings.slice(0, 500), findingCount: findings.length, truncated: findings.length > 500, tests, services: input.tasks.includes("contracts") ? input.services : [], remoteVerified: false };
}
