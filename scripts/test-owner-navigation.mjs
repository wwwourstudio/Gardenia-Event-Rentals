import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { createServer } from "vite";

test("every existing owner route appears once across everyday and more menus", async () => {
  const vite = await createServer({ root: new URL("../apps/vite/", import.meta.url).pathname, configFile: false,
    optimizeDeps: { noDiscovery: true, include: [] }, server: { middlewareMode: true, watch: null }, appType: "custom" });
  try {
    const { adminNavigation } = await vite.ssrLoadModule("/client/lib/admin-navigation.ts");
    const { ownerEverydayNavigation, ownerMoreNavigation, ownerNavigationGroupFor } = await vite.ssrLoadModule("/client/lib/owner-navigation.ts");
    const urls = routes => routes.map(route => route.to);
    assert.deepEqual(urls(ownerEverydayNavigation), [
      "/dashboard", "/dashboard/quotes", "/dashboard/orders", "/dashboard/products",
      "/dashboard/calendar", "/dashboard/clients", "/dashboard/connections",
    ]);
    const all = [...urls(ownerEverydayNavigation), ...urls(ownerMoreNavigation)];
    assert.equal(new Set(all).size, adminNavigation.length);
    assert.deepEqual(all.sort(), urls(adminNavigation).sort());
    assert.equal(ownerNavigationGroupFor("/dashboard/products/"), "everyday");
    assert.equal(ownerNavigationGroupFor("/dashboard/journal/story"), "more");
    assert.equal(ownerNavigationGroupFor("/dashboard/intelligence"), "more");
    assert.equal(ownerNavigationGroupFor("/dashboard/settings"), "more");
  } finally { await vite.close(); }
});

test("daily owner landing discloses guidance and preserves the queue deep link", async () => {
  const source = await readFile(new URL("../apps/vite/client/pages/Dashboard.tsx", import.meta.url), "utf8");
  const today = source.slice(source.indexOf('{view === "today" &&'), source.indexOf('{view === "workflows" &&'));
  assert.ok(today.indexOf("<RequestInbox />") < today.indexOf("Optional guidance & operational checks"));
  assert.ok(today.indexOf("<DashboardSchedule") < today.indexOf("Optional guidance & operational checks"));
  assert.match(today, /open=\{location\.hash === "#operations-queue"/);
  assert.match(today, /id="operations-queue"/);
  assert.match(source, /Payment amounts are owner-recorded, not verified processor totals/);
  assert.match(source, /<summary[^>]*>Design activity & model health/);
  const sidebar = await readFile(new URL("../apps/vite/client/components/dashboard/OwnerSidebar.tsx", import.meta.url), "utf8");
  const mobile = await readFile(new URL("../apps/vite/client/components/dashboard/MobileWorkspaceNavigation.tsx", import.meta.url), "utf8");
  assert.match(sidebar, /ownerNavigationGroups as navigationGroups/);
  assert.match(sidebar, /setMoreOpen\(activeGroup === "more"\)/);
  assert.match(mobile, /ownerEverydayNavigation, ownerMoreNavigation/);
});
