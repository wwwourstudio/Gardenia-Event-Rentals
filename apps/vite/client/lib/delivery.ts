type Point = { lat: number; lon: number; label: string };
async function geocode(query: string, signal: AbortSignal): Promise<Point> {
  const url = new URL("https://nominatim.openstreetmap.org/search");
  url.searchParams.set("q", query); url.searchParams.set("format", "json"); url.searchParams.set("limit", "1"); url.searchParams.set("countrycodes", "us");
  const response = await fetch(url.toString(), { signal, headers: { Accept: "application/json" } });
  if (!response.ok) throw new Error("We couldn’t reach the address service. Please try again or contact our studio.");
  const results = await response.json() as { lat: string; lon: string; display_name: string }[];
  if (!results.length) throw new Error("We couldn’t find that address. Please enter a full street address, city, state, and ZIP.");
  return { lat: Number(results[0].lat), lon: Number(results[0].lon), label: results[0].display_name };
}
export async function checkDeliveryDistance(address: string, signal: AbortSignal, origin: string) {
  if (!origin.trim()) throw new Error("The studio must confirm its dispatch origin before checking delivery eligibility.");
  const cacheKey = `gardenia-origin:${origin.trim().toLowerCase()}`;
  let studio: Point | undefined;
  try {
    const cached = sessionStorage.getItem(cacheKey);
    if (cached) { const point = JSON.parse(cached) as Point; if (Number.isFinite(point.lat) && Number.isFinite(point.lon)) studio = point; }
  } catch { /* Address lookup also works when browser storage is unavailable. */ }
  if (!studio) {
    try { studio = await geocode(origin, signal); }
    catch (error) { if (signal.aborted) throw error; throw new Error("The delivery checker is temporarily unavailable. Please contact Gardenia for delivery confirmation."); }
    try { sessionStorage.setItem(cacheKey, JSON.stringify(studio)); } catch { /* Caching is optional. */ }
  }
  await new Promise(resolve => setTimeout(resolve, 1100));
  const destination = await geocode(address, signal);
  const rad = (x: number) => x * Math.PI / 180;
  const a = Math.sin(rad(destination.lat - studio.lat) / 2) ** 2 + Math.cos(rad(studio.lat)) * Math.cos(rad(destination.lat)) * Math.sin(rad(destination.lon - studio.lon) / 2) ** 2;
  const miles = 3958.8 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return { miles, label: destination.label, address };
}
export function validCheckoutUrl(value: string) {
  if (!value) return true;
  try { const url = new URL(value); return url.protocol === "https:" && !url.username && !url.password && ["buy.stripe.com", "checkout.stripe.com", "invoice.stripe.com", "square.link", "www.paypal.com", "paypal.com", "www.paypal.me", "paypal.me"].includes(url.hostname) && url.pathname.length > 1; } catch { return false; }
}

export function stripeCheckoutUrl(value: string, reference: string, email: string) {
  if (!value || !validCheckoutUrl(value)) return "";
  const url = new URL(value);
  // Payment Links support these documented identity hints. They never set an amount
  // or authorize a reservation; the owner must create the exact-amount link in Stripe.
  if (url.hostname === "buy.stripe.com") {
    url.searchParams.set("client_reference_id", reference);
    url.searchParams.set("prefilled_email", email);
  }
  return url.toString();
}
