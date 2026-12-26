/**
 * Offline-only preflight for a future owner Firebase Storage adapter.
 *
 * Not connected to ProductEditor. Does not authenticate, upload, publish,
 * read a bucket, or grant permission. The future adapter MUST resolve session
 * from the same live Firebase Auth instance as the owner's Firestore scope;
 * verifiedProject must come from a qualified project/bucket configuration,
 * not merely a browser-provided string. Recheck both immediately before upload.
 *
 * Current blocker: local JPEG data URLs are stripped by safeImageUrl in
 * studio-store.tsx. The custom CloudConfig omits storageBucket; no Storage
 * rules or deployment configuration are checked in at this revision.
 * Keep preview/save independent of upload until the client has an authorized
 * bucket, reviewed private-owner rules, verified billing/configuration, and
 * tested authenticated read/create paths. Do NOT use public read/write rules
 * or long-lived token download URLs for private originals.
 *
 * The future adapter must compute SHA-256 on real bytes, validate file type,
 * compare the approval to an immutable snapshot, conditionally create
 * immutable objects (never overwrite), verify uploaded size/hash/type, and
 * commit the matching manifest against expectedProductVersion. Reconcile
 * orphan objects after failed metadata writes; don't delete old originals.
 * Public release requires a separate reviewed publication path.
 */

const maxBytes = 8 * 1024 * 1024;
const extensions = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const validId = value => typeof value === "string" && /^[A-Za-z0-9_-]{1,128}$/.test(value);
const validDigest = value => typeof value === "string" && /^[a-f0-9]{64}$/.test(value);
const validProject = value => typeof value === "string" && /^[a-z][a-z0-9-]{4,61}[a-z0-9]$/.test(value);
const deny = reason => ({ ready: false, reason });

/**
 * Prepare an immutable set of intended object paths after explicit approval.
 * Only app-owned standard Firebase buckets are recognized in this initial
 * contract. Unknown/custom bucket mappings remain blocked until qualified.
 */
export function planProductPhotoStorage({ session, verifiedProject, productId, expectedProductVersion, photos, approval } = {}) {
  if (!session || session.emailVerified !== true || !validId(session.uid)) return deny("verified-owner-required");
  if (!verifiedProject || verifiedProject.qualified !== true || !validProject(verifiedProject.projectId)
    || ![verifiedProject.projectId + ".appspot.com", verifiedProject.projectId + ".firebasestorage.app"].includes(verifiedProject.bucket)
    || session.projectId !== verifiedProject.projectId || session.bucket !== verifiedProject.bucket || session.uid !== verifiedProject.ownerId) return deny("project-bucket-mismatch");
  if (!validId(productId) || typeof expectedProductVersion !== "string" || !expectedProductVersion || expectedProductVersion.length > 128) return deny("product-version-required");
  if (!Array.isArray(photos) || photos.length < 1 || photos.length > 4) return deny("photo-count");
  const digests = new Set();
  for (const photo of photos) {
    if (!photo || !validDigest(photo.sha256) || digests.has(photo.sha256)
      || !Object.hasOwn(extensions, photo.contentType) || !Number.isSafeInteger(photo.byteLength)
      || photo.byteLength <= 0 || photo.byteLength > maxBytes
      || !["original", "catalog-copy"].includes(photo.role)) return deny("invalid-photo");
    if (photo.role === "original" && photo.originalSha256 !== undefined) return deny("invalid-original");
    if (photo.role === "catalog-copy" && (!validDigest(photo.originalSha256) || photo.originalSha256 === photo.sha256)) return deny("missing-original");
    digests.add(photo.sha256);
  }
  // For this first version, all copy sources must be included in the approved
  // batch. Existing-asset reuse needs a separate authenticated manifest lookup.
  for (const photo of photos) if (photo.role === "catalog-copy" && !photos.some(original => original.role === "original" && original.sha256 === photo.originalSha256)) return deny("missing-original");
  const approvedSnapshot = JSON.stringify({
    ownerId: session.uid, projectId: verifiedProject.projectId, bucket: verifiedProject.bucket,
    productId, expectedProductVersion,
    photos: photos.map(({ sha256, byteLength, contentType, role, originalSha256 }) => ({ sha256, byteLength, contentType, role, originalSha256 })),
  });
  // This is a consistency gate, not authorization. The actual confirmation
  // and authenticated runtime must bind the approval to the matching snapshot.
  if (!approval || approval.confirmed !== true || approval.snapshot !== approvedSnapshot) return { ...deny("explicit-save-approval-required"), snapshot: approvedSnapshot };
  return {
    ready: true,
    snapshot: approvedSnapshot,
    // All objects are private-owner paths. No public URL or bearer download token.
    manifest: photos.map(photo => ({
      ownerId: session.uid,
      productId,
      path: `owners/${session.uid}/products/${productId}/photos/${photo.sha256}.${extensions[photo.contentType]}`,
      role: photo.role,
      sha256: photo.sha256,
      originalSha256: photo.originalSha256 ?? null,
      byteLength: photo.byteLength,
      contentType: photo.contentType,
    })),
  };
}
