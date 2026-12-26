import test from "node:test";
import assert from "node:assert/strict";
import { planProductPhotoStorage as plan } from "./product-photo-storage-preflight.mjs";

const projectId = "gardenia-test";
const bucket = projectId + ".firebasestorage.app";
const sha256 = "a".repeat(64);
const original = { sha256, byteLength: 1234, contentType: "image/jpeg", role: "original" };
const copy = { sha256: "b".repeat(64), originalSha256: sha256, byteLength: 5678, contentType: "image/jpeg", role: "catalog-copy" };
const base = { session: { uid: "owner_1", projectId, bucket, emailVerified: true }, verifiedProject: { projectId, bucket, ownerId: "owner_1", qualified: true }, productId: "GD-123", expectedProductVersion: "v1", photos: [original, copy] };
const pending = plan(base);
const approval = { confirmed: true, snapshot: pending.snapshot };

test("unapproved manifest does not contain writable paths", () => {
  assert.equal(pending.ready, false);
  assert.equal(pending.reason, "explicit-save-approval-required");
  assert.equal(pending.manifest, undefined);
});

test("exact approved snapshot gives private paths and preserves original", () => {
  const result = plan({ ...base, approval });
  assert.equal(result.ready, true);
  assert.equal(result.manifest.length, 2);
  assert.equal(result.manifest[0].path, `owners/owner_1/products/GD-123/photos/${sha256}.jpg`);
  assert.equal(result.manifest[1].originalSha256, sha256);
  assert.ok(result.manifest.every(item => !item.path.includes("http")));
});

test("preflight refuses unverified ownership or mismatched projects and buckets", () => {
  for (const input of [
    { session: { ...base.session, emailVerified: false } },
    { session: { ...base.session, uid: "other_owner" } },
    { session: { ...base.session, bucket: "other.appspot.com" } },
    { verifiedProject: { ...base.verifiedProject, qualified: false } },
    { verifiedProject: { ...base.verifiedProject, bucket: "other.appspot.com" } },
  ]) assert.equal(plan({ ...base, ...input, approval }).ready, false);
});

test("preflight rejects invalid paths, bytes, MIME, duplicates, and orphan derivative", () => {
  for (const input of [
    { productId: "../other" }, { expectedProductVersion: "" },
    { photos: [] }, { photos: [copy] }, { photos: [original, original] },
    { photos: [{ ...original, byteLength: 8 * 1024 * 1024 + 1 }] },
    { photos: [{ ...original, contentType: "image/svg+xml" }] },
    { photos: [{ ...original, sha256: "a/../b" }] },
    { photos: [{ ...original, byteLength: 0 }] },
  ]) assert.equal(plan({ ...base, ...input, approval }).ready, false);
});

test("changing photo content metadata or version invalidates prior approval", () => {
  for (const input of [
    { expectedProductVersion: "v2" }, { photos: [original] },
    { photos: [original, { ...copy, byteLength: 999 }] },
    { photos: [copy, original] }, { productId: "GD-456" },
  ]) {
    const result = plan({ ...base, ...input, approval });
    assert.equal(result.ready, false);
    assert.equal(result.reason, "explicit-save-approval-required");
  }
});
