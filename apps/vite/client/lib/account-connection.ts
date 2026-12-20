import type { FirebaseOptions } from "firebase/app";
import deployment from "./deployment-config.json";

export function validAccountConfig(value: unknown): FirebaseOptions | null {
  if (!value || typeof value !== "object" || "private_key" in value) return null;
  const config = value as Record<string, unknown>;
  if (!["apiKey", "authDomain", "projectId", "appId"].every(key => typeof config[key] === "string" && String(config[key]).trim())) return null;
  return { apiKey: String(config.apiKey).trim(), authDomain: String(config.authDomain).trim(), projectId: String(config.projectId).trim(), appId: String(config.appId).trim() };
}

// The published public web config is authoritative. A studio configuration is
// useful for testing on this browser, but is never represented as deployed.
export const deployedAccountConfig = validAccountConfig(deployment.firebase);
export function customerAppName(config: FirebaseOptions) {
  // Firebase reuses named apps. Include configuration identity so correcting
  // an API key or auth domain actually replaces the broken connection.
  const signature = JSON.stringify(config);
  let hash = 0;
  for (let index = 0; index < signature.length; index++) hash = (Math.imul(hash, 31) + signature.charCodeAt(index)) | 0;
  return `gardenia-customer-${config.projectId}-${hash >>> 0}`;
}
export function accountConnection(browserConfig: unknown) {
  const config = deployedAccountConfig ?? validAccountConfig(browserConfig);
  return { config, source: deployedAccountConfig ? "deployment" : config ? "browser" : "none" } as const;
}

export function accountEntryUrl() {
  const url = new URL(import.meta.env.BASE_URL, window.location.origin);
  url.searchParams.set("account", "login");
  return url.href;
}

export function canUseAccountRedirect() {
  return window.self === window.top;
}
