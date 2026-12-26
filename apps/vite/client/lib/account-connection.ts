import type { FirebaseOptions } from "firebase/app";
import deployment from "./deployment-config.json";

import { resolveAccountConnection, resolveDeploymentProfile, validAccountConfig } from "./deployment-resolver";
export { validAccountConfig };

// The published public web config is authoritative. A studio configuration is
// useful for testing on this browser, but is never represented as deployed.
const profile = resolveDeploymentProfile(deployment);
export const deployedAccountConfig = profile.kind === "release" ? profile.firebase : null;
export function customerAppName(config: FirebaseOptions) {
  // Firebase reuses named apps. Include configuration identity so correcting
  // an API key or auth domain actually replaces the broken connection.
  const signature = JSON.stringify(config);
  let hash = 0;
  for (let index = 0; index < signature.length; index++) hash = (Math.imul(hash, 31) + signature.charCodeAt(index)) | 0;
  return `gardenia-customer-${config.projectId}-${hash >>> 0}`;
}
export function accountConnection(browserConfig: unknown) {
  return resolveAccountConnection(deployment, browserConfig);
}

export function accountEntryUrl() {
  const url = new URL(import.meta.env.BASE_URL, window.location.origin);
  url.searchParams.set("account", "login");
  return url.href;
}

export function canUseAccountRedirect() {
  return window.self === window.top;
}
