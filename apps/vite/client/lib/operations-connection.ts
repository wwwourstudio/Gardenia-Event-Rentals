
export const advisoryEndpointKey = "gardenia-ops-endpoint-v1";
export type AdvisoryBinding = { url: string; revision: string };
const disconnected = (): AdvisoryBinding => ({ url: "", revision: "" });

// Legacy storage used a JSON string. Preserve it until the owner saves or
// removes the connection; new records have an identity even for the same URL.
// Do not read or migrate obsolete arbitrary model URLs. Existing saved records
// remain untouched, but never become active authority in this app version.
export function readAdvisoryBinding(_getItem: (key: string) => string | null): AdvisoryBinding {
  return disconnected();
}

export function sameAdvisoryBinding(left: AdvisoryBinding, right: AdvisoryBinding): boolean {
  return left.url === right.url && left.revision === right.revision;
}
