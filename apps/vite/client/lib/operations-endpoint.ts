export type ModelSuggestion = { signalId: string; rationale: string; nextStep: string };
export type ModelResponse = { model: string; suggestions: ModelSuggestion[] };
export type OperationsConnectionIssue = { kind: "route" | "access" | "rate-limit" | "service" | "network" | "contract" | "timeout"; nextStep: string; status?: number; retryAt?: string };
export class OperationsEndpointError extends Error {
  constructor(message: string, public readonly issue: OperationsConnectionIssue) { super(message); this.name = "OperationsEndpointError"; }
}
export function operationsHttpFailure(status: number, retryAfter: string | null, now = Date.now()): OperationsEndpointError {
  let issue: OperationsConnectionIssue;
  if ([404, 405, 410].includes(status)) issue = { kind: "route", status, nextStep: status === 405 ? "Use the service's POST advisory handler, not its homepage or health URL. Save the corrected path, or remove the optional connection." : "The saved route is missing or retired. Replace it with the deployed advisory handler, or remove the optional connection." };
  else if (status === 401 || status === 403) issue = { kind: "access", status, nextStep: "Review authorization at your browser-safe service gateway. Keep access rules enabled; never paste a secret or admin key into this app." };
  else if (status === 429 || status === 503) {
    const header = retryAfter?.trim() || "";
    const when = /^\d+$/.test(header) ? now + Number(header) * 1000 : Date.parse(header);
    const retryAt = Number.isFinite(when) && when > now && when <= 8640000000000000 ? new Date(when).toISOString() : undefined;
    issue = { kind: status === 429 ? "rate-limit" : "service", status, retryAt, nextStep: retryAt ? `Wait until ${new Date(retryAt).toLocaleString()} before reviewing a new request. No automatic retries are sent.` : "The service is temporarily unavailable. Check its quota or service logs before an explicit retry. No automatic retries are sent." };
  } else issue = { kind: "service", status, nextStep: "Review the deployed service logs and advisory contract before retrying. You can remove this optional connection and keep using local suggestions." };
  return new OperationsEndpointError(`HTTP ${status}. ${issue.nextStep} Local guidance remains available.`, issue);
}
export const operationsContract = {
  method: "POST", schemaVersion: "gardenia.ops.v1", credentials: "omit",
  request: { schemaVersion: "gardenia.ops.v1", mode: "advisory", snapshot: { generatedOn: "YYYY-MM-DD", engine: "gardenia-rules-v2", counts: {}, catalog: [{ id: "owner-product-id", name: "Published product name", category: "Owner category" }], signals: [{ id: "catalog-details", area: "Collection", priority: "Review", title: "Make every piece recommendation-ready", detail: "Aggregate gap summary; no client details.", sources: ["Product descriptions", "Product dimensions", "Rates and stock"] }] } },
  response: { model: "your-deployed-model-name", suggestions: [{ signalId: "catalog-details", rationale: "Grounded explanation based on the supplied snapshot.", nextStep: "A suggested action for owner review." }] },
  constraints: ["HTTPS and browser CORS required", "No credentials, service keys or secret tokens in this client", "Endpoint must be safe for public browser calls; enforce authorization for private data server-side", "Allowlisted request fields; maximum 256 KiB request and 128 KiB response", "No customer identities, addresses, message bodies, payment values or exact event dates are sent", "Suggestions are untrusted advisory text, never executable actions", "JSON response must reference only supplied signal IDs", "This advisory contract does not provide or verify JEPA inference. Browser metadata JEPA runs locally; hosted JEPA training/inference, OAuth, deployment, DNS and certificates require separately deployed services"],
};
export function endpointError(value: string) {
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase().replace(/\.+$/, "");
    const reserved = ["local", "internal", "localhost", "localdomain", "lan", "test", "invalid", "example", "home.arpa", "example.com", "example.net", "example.org"];
    if (url.protocol !== "https:" || url.username || url.password || url.search || url.hash || url.port || !host.includes(".") || reserved.some(suffix => host === suffix || host.endsWith(`.${suffix}`)) || host.includes(":") || /^\d+\.\d+\.\d+\.\d+$/.test(host)) return "Use a public HTTPS hostname, not a private or placeholder address, without credentials, ports, query parameters, or fragments.";
    return "";
  } catch { return "Enter a complete public HTTPS endpoint URL."; }
}
export function parseModelResponse(value: unknown, signalIds: Set<string>): ModelResponse {
  const result = value as ModelResponse;
  if (!result || typeof result.model !== "string" || !result.model.trim() || result.model.length > 160 || !Array.isArray(result.suggestions) || result.suggestions.length > 30 || result.suggestions.some(item => !item || !signalIds.has(item.signalId) || typeof item.rationale !== "string" || !item.rationale.trim() || item.rationale.length > 4000 || typeof item.nextStep !== "string" || !item.nextStep.trim() || item.nextStep.length > 2000) || new Set(result.suggestions.map(item => item.signalId)).size !== result.suggestions.length) throw new Error("The response did not match the Gardenia contract. Return a model name and unique suggestions referencing current signal IDs.");
  return { model: result.model.trim(), suggestions: result.suggestions.map(item => ({ signalId: item.signalId, rationale: item.rationale.trim(), nextStep: item.nextStep.trim() })) };
}
// Construct the wire payload explicitly: new private fields added to a local store
// or snapshot must never be included by an incidental object spread.
export function serializeOperationsRequest(value: unknown): string {
  const record = (input: unknown): Record<string, unknown> => {
    if (!input || typeof input !== "object" || Array.isArray(input)) throw new Error("The advisory snapshot contains an invalid record. No data was sent.");
    return input as Record<string, unknown>;
  };
  const text = (input: unknown, max: number, allowEmpty = false): string => {
    if (typeof input !== "string" || (!allowEmpty && !input.trim()) || input.length > max) throw new Error("The advisory snapshot contains missing or oversized text. No data was sent.");
    return input;
  };
  const snapshot = record(value);
  const day = text(snapshot.generatedOn, 10);
  const parsedDay = new Date(`${day}T00:00:00.000Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || Number.isNaN(parsedDay.getTime()) || parsedDay.toISOString().slice(0, 10) !== day) throw new Error("The snapshot needs a valid generation date. No data was sent.");
  const sourceCounts = record(snapshot.counts);
  const counts: Record<string, number> = {};
  for (const key of ["activeProducts", "openRequests", "upcomingConfirmedEvents", "inventoryConflicts", "journalStories", "galleryAlbums"]) {
    if (sourceCounts[key] === undefined) continue;
    const count = sourceCounts[key];
    if (typeof count !== "number" || !Number.isSafeInteger(count) || count < 0) throw new Error("The advisory snapshot contains an invalid aggregate count. No data was sent.");
    counts[key] = count;
  }
  if (!Array.isArray(snapshot.catalog) || !Array.isArray(snapshot.signals)) throw new Error("The advisory snapshot is missing its catalog or signal list. No data was sent.");
  const catalog = snapshot.catalog.map(value => { const item = record(value); return { id: text(item.id, 200), name: text(item.name, 1000), category: text(item.category, 300, true) }; });
  const signals = snapshot.signals.map(value => {
    const item = record(value);
    if (!Array.isArray(item.sources) || item.sources.length > 20) throw new Error("The advisory snapshot has invalid source references. No data was sent.");
    if (!["Sales", "Operations", "Collection", "Publishing", "Systems"].includes(item.area as string) || !["Critical", "Review", "Opportunity"].includes(item.priority as string)) throw new Error("The advisory snapshot contains an unknown workstream or priority. No data was sent.");
    return { id: text(item.id, 200), area: text(item.area, 100), priority: text(item.priority, 100), title: text(item.title, 1000), detail: text(item.detail, 4000), sources: item.sources.map(source => text(source, 300)) };
  });
  if (new Set(catalog.map(item => item.id)).size !== catalog.length || new Set(signals.map(item => item.id)).size !== signals.length) throw new Error("The advisory snapshot contains duplicate source IDs. Correct the source records before sending.");
  const body = JSON.stringify({ schemaVersion: "gardenia.ops.v1", mode: "advisory", snapshot: { generatedOn: day, engine: text(snapshot.engine, 100), counts, catalog, signals } });
  if (new TextEncoder().encode(body).byteLength > 262144) throw new Error("The advisory snapshot exceeds 256 KiB. No data was sent; local reviews remain available.");
  return body;
}
export async function callOperationsEndpoint(endpoint: string, snapshot: unknown, signalIds: Set<string>, signal?: AbortSignal): Promise<ModelResponse> {
  const invalid = endpointError(endpoint);
  if (invalid) throw new Error(invalid);
  const body = serializeOperationsRequest(snapshot);
  const controller = new AbortController();
  let timedOut = false;
  const cancel = () => controller.abort();
  if (signal?.aborted) throw new DOMException("Request cancelled.", "AbortError");
  signal?.addEventListener("abort", cancel, { once: true });
  const timer = window.setTimeout(() => { timedOut = true; controller.abort(); }, 15000);
  try {
  let response: Response;
  try {
    response = await fetch(endpoint, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body, credentials: "omit", redirect: "error", referrerPolicy: "no-referrer", cache: "no-store", signal: controller.signal });
  } catch (failure) {
    if (controller.signal.aborted) throw failure;
    throw new OperationsEndpointError("The advisory service could not be reached. Local guidance remains available.", { kind: "network", nextStep: "Confirm the deployed HTTPS URL, your network and the service's allowed browser origins (CORS). Keep access rules enabled. Correct or remove the optional connection if it has retired." });
  }
  if (!response.ok) {
    await response.body?.cancel().catch(() => {});
    throw operationsHttpFailure(response.status, response.headers.get("retry-after"));
  }
  const contentType = response.headers.get("content-type") || "";
  if (!/\bapplication\/(?:[\w.-]+\+)?json\b/i.test(contentType)) { await response.body?.cancel().catch(() => {}); throw new Error("The endpoint must return an application/json response, not a web page."); }
  if (Number(response.headers.get("content-length")) > 131072) { await response.body?.cancel(); throw new Error("The endpoint response is too large. Return at most 128 KiB of advisory JSON."); }
  const reader = response.body?.getReader();
  if (!reader) throw new Error("The endpoint returned an empty response body.");
  const decoder = new TextDecoder();
  let text = "";
  let bytes = 0;
  try {
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      bytes += chunk.value.byteLength;
      if (bytes > 131072) { await reader.cancel(); throw new Error("The endpoint response is too large. Return a compact advisory JSON response."); }
      text += decoder.decode(chunk.value, { stream: true });
    }
    text += decoder.decode();
  } finally { await reader.cancel().catch(() => {}); reader.releaseLock(); }
  let value: unknown;
  try { value = JSON.parse(text); } catch { throw new Error("Expected JSON from the model endpoint, not an HTML page or text response."); }
  return parseModelResponse(value, signalIds);
  } catch (failure) {
    if (signal?.aborted) throw new DOMException("Request cancelled.", "AbortError");
    if (timedOut) throw new OperationsEndpointError("The advisory request timed out after 15 seconds. Local guidance remains available.", { kind: "timeout", nextStep: "Check the service's response time and retry from an active tab after reviewing a fresh snapshot. No automatic retry was sent." });
    if (failure instanceof OperationsEndpointError) throw failure;
    throw new OperationsEndpointError(failure instanceof Error ? failure.message : "The advisory response could not be read.", { kind: "contract", nextStep: "Return bounded application/json matching the exported advisory contract and current source IDs. No response was applied; local guidance remains available." });
  } finally { window.clearTimeout(timer); signal?.removeEventListener("abort", cancel); }
}

export function testOperationsContract() {
  const suggestion = { signalId: "test-signal", rationale: "Based on the supplied facts.", nextStep: "Review the source record." };
  const ids = new Set(["test-signal"]);
  const rejects = (value: unknown) => { try { parseModelResponse(value, ids); return false; } catch { return true; } };
  const fixture = { ...operationsContract.request.snapshot, generatedOn: "2025-01-01", customerEmail: "private-fixture", counts: { activeProducts: 1, privateBalance: 500 }, catalog: [{ id: "item", name: "Product", category: "Decor", privateNote: "private-fixture" }] };
  const wire = JSON.parse(serializeOperationsRequest(fixture));
  const rejectsSnapshot = (value: unknown) => { try { serializeOperationsRequest(value); return false; } catch { return true; } };
  return [
    { id: "valid", label: "Accepts grounded advisory JSON", passed: parseModelResponse({ model: "contract-fixture", suggestions: [suggestion] }, ids).suggestions.length === 1, className: "test-valid" },
    { id: "unknown", label: "Rejects unknown source IDs", passed: rejects({ model: "fixture", suggestions: [{ ...suggestion, signalId: "invented" }] }), className: "test-unknown" },
    { id: "duplicate", label: "Rejects duplicate suggestions", passed: rejects({ model: "fixture", suggestions: [suggestion, suggestion] }), className: "test-duplicate" },
    { id: "empty", label: "Rejects missing explanations", passed: rejects({ model: "fixture", suggestions: [{ ...suggestion, rationale: "" }] }), className: "test-empty" },
    { id: "shape", label: "Rejects malformed response shapes", passed: rejects({ output: "not the contract" }) && rejects(null), className: "test-shape" },
    { id: "size", label: "Rejects oversized advisory text", passed: rejects({ model: "fixture", suggestions: [{ ...suggestion, rationale: "x".repeat(4001) }] }), className: "test-size" },
    { id: "url", label: "Rejects HTTP and credential URLs", passed: !!endpointError("http://example.com/advisory") && !!endpointError("https://user:password@example.com/advisory"), className: "test-url" },
    { id: "local", label: "Rejects private-network endpoint formats", passed: !!endpointError("https://127.0.0.1/advisory") && !!endpointError("https://studio.local/advisory"), className: "test-local" },
    { id: "reserved-hosts", label: "Rejects placeholder and trailing-dot local hosts", passed: !!endpointError("https://studio.local./advisory") && !!endpointError("https://model.example/advisory") && !!endpointError("https://studio.home.arpa/advisory"), className: "test-reserved-hosts" },
    { id: "retired-routes", label: "Missing and retired routes require a corrected connection", passed: [404, 405, 410].every(status => operationsHttpFailure(status, null).issue.kind === "route"), className: "test-retired-routes" },
    { id: "rate-limit", label: "Honors service retry-after guidance", passed: operationsHttpFailure(429, "60", 0).issue.retryAt === "1970-01-01T00:01:00.000Z" && operationsHttpFailure(503, "invalid", 0).issue.retryAt === undefined, className: "test-rate-limit" },
    { id: "access-rules", label: "Access failures never request disabling security", passed: operationsHttpFailure(403, null).issue.kind === "access" && operationsHttpFailure(403, null).issue.nextStep.includes("Keep access rules enabled"), className: "test-access-rules" },
    { id: "request-privacy", label: "Strips non-contract fields before sending", passed: !("customerEmail" in wire.snapshot) && !("privateBalance" in wire.snapshot.counts) && !("privateNote" in wire.snapshot.catalog[0]), className: "test-request-privacy" },
    { id: "request-shape", label: "Rejects malformed outgoing snapshots", passed: rejectsSnapshot(null) && rejectsSnapshot({ ...fixture, counts: { activeProducts: -1 } }) && rejectsSnapshot({ ...fixture, generatedOn: "not-a-date" }), className: "test-request-shape" },
    { id: "request-calendar", label: "Rejects impossible snapshot dates", passed: rejectsSnapshot({ ...fixture, generatedOn: "2025-02-30" }), className: "test-request-calendar" },
    { id: "request-ids", label: "Rejects ambiguous duplicate source IDs", passed: rejectsSnapshot({ ...fixture, signals: [fixture.signals[0], fixture.signals[0]] }), className: "test-request-ids" },
    { id: "request-enums", label: "Rejects unknown workstreams and priorities", passed: rejectsSnapshot({ ...fixture, signals: [{ ...fixture.signals[0], priority: "Execute now" }] }), className: "test-request-enums" },
    { id: "request-limit", label: "Bounds outgoing requests to 256 KiB", passed: rejectsSnapshot({ ...fixture, catalog: Array.from({ length: 1000 }, (_, index) => ({ id: `item-${index}`, name: "x".repeat(800), category: "Decor" })) }), className: "test-request-limit" },
  ];
}
