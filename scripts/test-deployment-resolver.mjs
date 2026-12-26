import test from "node:test";
import assert from "node:assert/strict";
import { resolveDeploymentProfile, resolveAccountConnection, resolveSiteTracking, assertPreviewBuild } from "../apps/vite/client/lib/deployment-resolver.ts";

const testFirebase = { apiKey: "synthetic-key", authDomain: "test.invalid", projectId: "test-project", appId: "test-app" };
const clientFirebase = { apiKey: "synthetic-client-key", authDomain: "client.invalid", projectId: "client-project", appId: "client-app" };
const testTracking = { measurementId: "G-TEST", siteUrl: "https://test.invalid" };
const clientTracking = { measurementId: "G-CLIENT", siteUrl: "https://client.invalid" };
const preview = { firebase: null, measurementId: "", siteUrl: "" };
const release = { firebase: clientFirebase, ...clientTracking };

test("explicit-null preview preserves the existing browser settings", () => {
  assert.equal(resolveDeploymentProfile(preview).kind, "preview");
  assert.deepEqual(resolveAccountConnection(preview, testFirebase), { config: testFirebase, source: "browser" });
  assert.strictEqual(resolveSiteTracking(preview, testTracking), testTracking);
  assert.doesNotThrow(() => assertPreviewBuild(preview, testFirebase));
});
test("missing or malformed non-null Firebase cannot fall back to test config", () => {
  for (const manifest of [null, {}, { firebase: {} }, { firebase: false }, { firebase: { projectId: "client-project" } }]) {
    assert.equal(resolveDeploymentProfile(manifest).kind, "invalid");
    assert.deepEqual(resolveAccountConnection(manifest, testFirebase), { config: null, source: "none" });
    assert.deepEqual(resolveSiteTracking(manifest, testTracking), { measurementId: "", siteUrl: "" });
    assert.throws(() => assertPreviewBuild(manifest, testFirebase));
  }
});
test("a valid release candidate never uses browser test account or tracking", () => {
  assert.deepEqual(resolveAccountConnection(release, testFirebase), { config: clientFirebase, source: "deployment" });
  assert.deepEqual(resolveSiteTracking(release, testTracking), clientTracking);
});
test("client release is blocked when owner and public app identities differ", () => {
  assert.throws(() => assertPreviewBuild(release, testFirebase), /identities differ/);
});
test("matching released owner and customer config still needs storage qualification", () => {
  assert.throws(() => assertPreviewBuild(release, clientFirebase), /storage and connection locking/);
});
test("release without tracking never uses stale browser tracking", () => {
  const noTracking = { firebase: clientFirebase, measurementId: "", siteUrl: "" };
  assert.deepEqual(resolveSiteTracking(noTracking, testTracking), { measurementId: "", siteUrl: "" });
});
test("invalid release tracking fails closed rather than silently falling back", () => {
  for (const bad of [{ measurementId: "bad", siteUrl: "" }, { measurementId: "G-CLIENT", siteUrl: "http://client.invalid" }]) {
    const manifest = { firebase: clientFirebase, ...bad };
    assert.deepEqual(resolveAccountConnection(manifest, testFirebase), { config: null, source: "none" });
    assert.throws(() => assertPreviewBuild(manifest, clientFirebase));
  }
});
