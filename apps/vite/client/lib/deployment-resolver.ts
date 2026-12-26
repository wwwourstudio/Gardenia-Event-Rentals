// Shared deployment selection. This module deliberately imports no storage,
// Firebase SDK, or browser APIs so preview/release policy can be tested directly.
export type PublicFirebaseConfig = {
  apiKey: string;
  authDomain: string;
  projectId: string;
  appId: string;
};
export type SiteTrackingConfig = { measurementId: string; siteUrl: string };
type Manifest = { firebase?: unknown; measurementId?: unknown; siteUrl?: unknown };
type Profile =
  | { kind: "preview"; firebase: null }
  | { kind: "release"; firebase: PublicFirebaseConfig; tracking: SiteTrackingConfig }
  | { kind: "invalid"; firebase: null };

export function validAccountConfig(value: unknown): PublicFirebaseConfig | null {
  if (!value || typeof value !== "object" || Array.isArray(value) || "private_key" in value) return null;
  const config = value as Record<string, unknown>;
  if (!["apiKey", "authDomain", "projectId", "appId"].every(key => typeof config[key] === "string" && String(config[key]).trim())) return null;
  return { apiKey: String(config.apiKey).trim(), authDomain: String(config.authDomain).trim(), projectId: String(config.projectId).trim(), appId: String(config.appId).trim() };
}

const blankTracking = (): SiteTrackingConfig => ({ measurementId: "", siteUrl: "" });

function validReleasedTracking(manifest: Manifest): SiteTrackingConfig | null {
  if (typeof manifest.measurementId !== "string" || typeof manifest.siteUrl !== "string") return null;
  const measurementId = manifest.measurementId.trim();
  const siteUrl = manifest.siteUrl.trim();
  if (measurementId && !/^G-[A-Z0-9]+$/.test(measurementId)) return null;
  if (siteUrl) {
    try {
      const parsed = new URL(siteUrl);
      if (parsed.protocol !== "https:" || parsed.username || parsed.password || parsed.search || parsed.hash) return null;
    } catch {
      return null;
    }
  }
  return { measurementId, siteUrl };
}

export function resolveDeploymentProfile(value: unknown): Profile {
  if (!value || typeof value !== "object" || Array.isArray(value)) return { kind: "invalid", firebase: null };
  const manifest = value as Manifest;
  // Only an explicit null selects preview. An invalid or missing released
  // config must not fall back to an old browser or developer connection.
  if (manifest.firebase === null) return { kind: "preview", firebase: null };
  const firebase = validAccountConfig(manifest.firebase);
  const tracking = validReleasedTracking(manifest);
  if (!firebase || !tracking) return { kind: "invalid", firebase: null };
  return { kind: "release", firebase, tracking };
}

export function resolveAccountConnection(manifest: unknown, browserConfig: unknown) {
  const profile = resolveDeploymentProfile(manifest);
  if (profile.kind === "release") return { config: profile.firebase, source: "deployment" as const };
  if (profile.kind === "invalid") return { config: null, source: "none" as const };
  const config = validAccountConfig(browserConfig);
  return { config, source: config ? "browser" as const : "none" as const };
}

export function resolveSiteTracking(manifest: unknown, browser: SiteTrackingConfig): SiteTrackingConfig {
  const profile = resolveDeploymentProfile(manifest);
  if (profile.kind === "release") return profile.tracking;
  if (profile.kind === "invalid") return blankTracking();
  return browser;
}

export function assertPreviewBuild(manifest: unknown, developerConfig: unknown): void {
  const profile = resolveDeploymentProfile(manifest);
  if (profile.kind === "invalid") throw new Error("Gardenia deployment manifest is invalid; no browser or developer fallback is permitted.");
  if (profile.kind === "release") {
    const developer = validAccountConfig(developerConfig);
    if (!developer || developer.projectId !== profile.firebase.projectId || developer.appId !== profile.firebase.appId) {
      throw new Error("Gardenia release blocked: customer and owner Firebase deployment identities differ. Qualify both together before release.");
    }
    // Matching identities are necessary but not sufficient. Existing owner
    // records and pending edits are not all scoped by deployment/project.
    throw new Error("Gardenia release blocked: deployment-scoped owner storage and connection locking must be qualified before enabling a released Firebase profile.");
  }
  // Existing explicit-null previews retain their developer app and browser
  // test settings. No owner data is migrated, cleared, or reconfigured here.
}
