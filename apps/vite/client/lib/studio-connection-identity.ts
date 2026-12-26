// Owner preview Firebase identity. This module has no SDK, storage or network access.
// Compare every public web identity field before reusing a named Firebase app.
export type StudioWebIdentity = { apiKey: string; authDomain: string; projectId: string; appId: string };
type ProvisionedConfig = StudioWebIdentity & { firestoreDatabaseId?: string };
const fields = ["apiKey", "authDomain", "projectId", "appId"] as const;
export function validStudioWebIdentity(value: unknown): value is StudioWebIdentity {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;
  return fields.every(key => typeof record[key] === "string" && record[key] !== "" && record[key] === record[key].trim());
}
export function sameStudioWebIdentity(left: unknown, right: unknown): boolean {
  return validStudioWebIdentity(left) && validStudioWebIdentity(right) && fields.every(key => left[key] === right[key]);
}
export function studioConnectionIdentity(config: unknown, provisioned: ProvisionedConfig) {
  if (!validStudioWebIdentity(config)) return null;
  const databaseId = config.projectId === provisioned.projectId ? provisioned.firestoreDatabaseId : undefined;
  if (sameStudioWebIdentity(config, provisioned)) return { kind: "provisioned" as const, databaseId };
  // SDK app names are not an authentication mechanism. A collision is checked
  // against app.options before reuse by the caller. No API key in the app name.
  const signature = JSON.stringify([...fields.map(key => config[key]), databaseId ?? "(default)"]);
  let hash = 0;
  for (let n = 0; n < signature.length; n++) hash = (Math.imul(hash, 31) + signature.charCodeAt(n)) | 0;
  return { kind: "custom" as const, databaseId, appName: `gardenia-studio-${config.projectId}-${hash >>> 0}` };
}
