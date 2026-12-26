import { readLocal } from "./studio-data";
import deployment from "./deployment-config.json";
import { resolveSiteTracking, type SiteTrackingConfig } from "./deployment-resolver";
export type Visit = { id: string; path: string; date: string; session: string; source: string; device: string };
export type SiteConfig = SiteTrackingConfig;
export const siteConfigKey = "gardenia-site-config-v1";
export const visitsKey = "gardenia-consented-visits-v1";
export const consentKey = "gardenia-analytics-consent-v1";
export function siteConfig() { return resolveSiteTracking(deployment, readLocal<SiteConfig>(siteConfigKey, { measurementId: "", siteUrl: "" })); }
export function analyticsAllowed() { try { return localStorage.getItem(consentKey) === "granted"; } catch { return false; } }
declare global { interface Window { dataLayer?: unknown[]; gtag?: (...args: unknown[]) => void } }
let activeId = "";
export function configureAnalytics() {
  const id = siteConfig().measurementId;
  if (!analyticsAllowed()) {
    if (activeId) { window.gtag?.("consent", "update", { analytics_storage: "denied", ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" }); (window as unknown as Record<string, unknown>)[`ga-disable-${activeId}`] = true; }
    return;
  }
  if (!/^G-[A-Z0-9]+$/.test(id)) {
    if (activeId) (window as unknown as Record<string, unknown>)[`ga-disable-${activeId}`] = true;
    document.getElementById("gardenia-ga4")?.remove();
    activeId = "";
    return;
  }
  (window as unknown as Record<string, unknown>)[`ga-disable-${id}`] = false;
  window.dataLayer ??= [];
  window.gtag ??= function (..._args: unknown[]) { window.dataLayer?.push(arguments); };
  if (activeId !== id) {
    if (activeId) (window as unknown as Record<string, unknown>)[`ga-disable-${activeId}`] = true;
    document.getElementById("gardenia-ga4")?.remove();
    const script = document.createElement("script"); script.id = "gardenia-ga4"; script.async = true; script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`; document.head.appendChild(script);
    window.gtag("js", new Date()); activeId = id;
  }
  window.gtag("consent", "update", { analytics_storage: "granted", ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" });
  window.gtag("config", id, { send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false });
}
export function trackPage(path: string) {
  if (!analyticsAllowed() || path.startsWith("/dashboard") || path === "/checkout" || path === "/quote") return;
  configureAnalytics();
  try {
    let session = sessionStorage.getItem("gardenia-visit-session");
    if (!session) { session = crypto.randomUUID(); sessionStorage.setItem("gardenia-visit-session", session); }
    let source = "Direct"; try { if (document.referrer) source = new URL(document.referrer).hostname; } catch { /* Referrer withheld. */ }
    const visits = readLocal<Visit[]>(visitsKey, []);
    visits.push({ id: crypto.randomUUID(), path, date: new Date().toISOString(), session, source, device: window.innerWidth < 768 ? "Mobile" : "Desktop / tablet" });
    localStorage.setItem(visitsKey, JSON.stringify(visits.slice(-1000)));
    const id = siteConfig().measurementId;
    // Never send contact fields, private routes, form contents or query strings.
    if (/^G-[A-Z0-9]+$/.test(id)) window.gtag?.("event", "page_view", { send_to: id, page_path: path, page_location: `${window.location.origin}${import.meta.env.BASE_URL.replace(/\/$/, "")}${path}`, page_title: document.title });
  } catch { /* Analytics cannot interrupt navigation. */ }
}
