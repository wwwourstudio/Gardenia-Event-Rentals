import { endpointError } from "./operations-endpoint";

export const advisoryEndpointKey = "gardenia-ops-endpoint-v1";
export type AdvisoryBinding = { url: string; revision: string };
const disconnected = (): AdvisoryBinding => ({ url: "", revision: "" });

// Legacy storage used a JSON string. Preserve it until the owner saves or
// removes the connection; new records have an identity even for the same URL.
export function readAdvisoryBinding(getItem: (key: string) => string | null): AdvisoryBinding {
  try {
    const raw: unknown = JSON.parse(getItem(advisoryEndpointKey) ?? "null");
    if (typeof raw === "string") return raw && !endpointError(raw) ? { url: raw, revision: `legacy:${raw}` } : disconnected();
    if (!raw || typeof raw !== "object") return disconnected();
    const candidate = raw as Partial<AdvisoryBinding>;
    if (typeof candidate.url !== "string" || typeof candidate.revision !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(candidate.revision)) return disconnected();
    if (candidate.url && endpointError(candidate.url)) return disconnected();
    return { url: candidate.url, revision: candidate.revision };
  } catch {
    // Unreadable/malformed storage must never authorize an advisory send.
    return disconnected();
  }
}
export function sameAdvisoryBinding(left: AdvisoryBinding, right: AdvisoryBinding): boolean {
  return left.url === right.url && left.revision === right.revision;
}
