import { queryOverlayNavigation } from "./query-overlay-navigation";

/** Source-review scope, not a claim that these journeys were browser-tested. */
export const routingAudit = {
  method: "Source inspection of App routes, shared layouts, canonical redirects, navigation menus, public search, URL-backed selections, error recovery and modal lifecycles.",
  reviewed: {
    public: ["/", "/about", "/services", "/contact", "/custom-pieces", "/inspiration", "/planner", "/compass-tools", "/request-quote"],
    rentals: ["/rentals", "/rentals/:productId", "/quote", "/checkout"],
    galleries: ["/gallery", "/gallery/:galleryId", "?photo=", "legacy album IDs"],
    journal: ["/journal", "/journal/:slug", "/blog", "/blog/:slug", "/post/:slug"],
    studio: ["/dashboard", "products", "categories", "gallery", "website", "journal", "journal/:postId", "calendar", "orders", "quotes", "settings", "connections", "clients", "email", "analytics", "intelligence", "data"],
    recovery: ["public wildcard", "Studio wildcard", "page error boundaries", "signed-out Studio"],
  },
  sourceFindings: [
    "The shared route outlet already unmounts outgoing pages immediately; preserve this to prevent stale canonical redirects from replacing Home or Back.",
    "Transient public and Studio overlays now close on committed location changes, including query-only Back/Forward.",
    "Rental bag state is released on navigation instead of carrying a modal and scroll lock onto another destination.",
    "Products, Orders, Quote requests and gallery photographs share guarded query-selection history; identical selections do not navigate, switches replace, and direct links close in place.",
    "Product editor handoffs explicitly replace a preview URL rather than asynchronously going Back underneath an unsaved editor.",
    "Gallery canonical redirects retain query, fragment and state and encode the canonical ID.",
    "Public routed-page errors leave header and footer available; both layout boundaries recover when the location key changes.",
    "Optional Studio onboarding can close without a successful localStorage write; failure is reported without blocking navigation.",
    "Account-query cleanup retains the fragment and return state without closing the newly opened account dialog.",
  ],
  browserVerification: {
    status: "Not performed by this source audit",
    checks: [
      "From Home, visit every public destination through header, footer and search; return using links and browser Back/Forward.",
      "Open a Journal article from a filtered listing and legacy /blog and /post links; verify canonical replacement, Home, footer and Back.",
      "Open gallery photos, change several photographs, close, Back and Forward; repeat with a direct photo link, missing photo and legacy album ID.",
      "Browse Rentals with filters and pagination, visit a product, review a quote and return; dates, quantities and venue must remain unchanged.",
      "Open the rental bag, navigation, search and Compass; navigate or use Back/Forward and confirm no invisible modal or scroll lock remains.",
      "Visit every Studio destination, including signed-out access and unknown routes; confirm the sidebar and public exit remain usable.",
      "Open and switch Studio product/order/request details; close and use Back/Forward; repeated editor opens must not add identical URL entries.",
      "With blocked browser storage, dismiss Studio setup using Close, Escape and Set up later; verify failure notice and navigation remain usable.",
      "Verify account deep links still open once and retain article fragments and return state after query cleanup.",
      "Test unsaved forms, cancelled leave confirmations, reload, new-tab deep links, a non-root deployment base, keyboard navigation, mobile menu and 200% zoom.",
    ],
  },
};

/** Synthetic, side-effect-free checks of the actual history policy.
 * These do not mount React, move browser history or claim end-to-end coverage. */
export function testRoutingNavigation() {
  const checks: { id: string; label: string; passed: boolean; className: string }[] = [];
  const test = (id: string, label: string, action: () => boolean) => {
    let passed = false;
    try { passed = action(); } catch { /* A fixture failure is a result, not a page crash. */ }
    checks.push({ id: `routing-${id}`, label, passed, className: `routing-check-${id}` });
  };
  const base = { pathname: "/dashboard/products", search: "?status=active", hash: "#products", state: { rentalReturnTo: "/rentals?category=Seating" } };
  const open = queryOverlayNavigation(base, "product", "FIXTURE-A", 4);
  const opened = open.kind === "navigate" ? { ...open.to, state: open.state } : base;
  test("open", "A detail open adds one entry and preserves filters, fragment and return state", () => open.kind === "navigate" && !open.replace && open.to.search === "?status=active&product=FIXTURE-A" && open.to.hash === base.hash && open.state.rentalReturnTo === base.state.rentalReturnTo);
  test("same", "Repeated selection does not add an identical history entry", () => queryOverlayNavigation(opened, "product", "FIXTURE-A", 5).kind === "none");
  test("empty", "Opening a new editor does not navigate when no preview is selected", () => queryOverlayNavigation(base, "product", null, 4).kind === "none");
  test("close", "A locally opened detail closes with exactly one Back", () => queryOverlayNavigation(opened, "product", null, 5).kind === "back");
  const switched = queryOverlayNavigation(opened, "product", "FIXTURE-B", 5);
  test("switch", "Switching details replaces rather than growing the Back stack", () => switched.kind === "navigate" && switched.replace && queryOverlayNavigation({ ...switched.to, state: switched.state }, "product", null, 5).kind === "back");
  test("handoff", "Preview-to-editor handoff stays on the current route", () => {
    const close = queryOverlayNavigation(opened, "product", null, 5, { replace: true });
    return close.kind === "navigate" && close.replace && close.to.pathname === base.pathname && close.to.search === base.search;
  });
  test("direct", "A direct detail URL closes without leaving its workspace", () => {
    const close = queryOverlayNavigation({ ...opened, state: null }, "product", null, 0);
    return close.kind === "navigate" && close.replace && close.to.search === base.search;
  });
  test("foreign-history", "A stale history marker cannot send the visitor away", () => queryOverlayNavigation(opened, "product", null, 9).kind === "navigate");
  test("changed-filters", "Changed filters are retained when closing a detail", () => {
    const close = queryOverlayNavigation({ ...opened, search: `${opened.search}&q=chair` }, "product", null, 5);
    return close.kind === "navigate" && close.replace && new URLSearchParams(close.to.search).get("q") === "chair";
  });
  test("unknown-history", "Missing browser history metadata falls back to closing in place", () => queryOverlayNavigation(opened, "product", null, undefined).kind === "navigate");
  test("photo", "Gallery photo changes preserve one viewer history entry", () => {
    const photo = queryOverlayNavigation({ pathname: "/gallery/fixture", search: "?studioPreview=1", hash: "#gallery-results", state: null }, "photo", "front & left", 0);
    if (photo.kind !== "navigate") return false;
    const next = queryOverlayNavigation({ ...photo.to, state: photo.state }, "photo", "back", 1);
    return next.kind === "navigate" && next.replace && next.to.hash === "#gallery-results" && queryOverlayNavigation({ ...next.to, state: next.state }, "photo", null, 1).kind === "back";
  });
  test("route-boundary", "Overlay history provenance cannot cross routes", () => queryOverlayNavigation({ ...opened, pathname: "/dashboard/orders" }, "product", null, 5).kind === "navigate");
  return checks;
}
