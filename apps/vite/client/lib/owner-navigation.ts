import { adminNavigation } from "./admin-navigation";

/** The existing route registry stays complete for search, recents, breadcrumbs
 * and direct links. Only its everyday presentation changes. */
const everydayRoutes = [
  "/dashboard",
  "/dashboard/quotes",
  "/dashboard/orders",
  "/dashboard/products",
  "/dashboard/calendar",
  "/dashboard/clients",
  "/dashboard/connections",
] as const;
const everyday = new Set<string>(everydayRoutes);

export const ownerEverydayNavigation = everydayRoutes.flatMap(to => {
  const item = adminNavigation.find(route => route.to === to);
  return item ? [item] : [];
});
export const ownerMoreNavigation = adminNavigation.filter(item => !everyday.has(item.to));
export const ownerNavigationGroups = [
  { id: "everyday", label: "Everyday work", items: ownerEverydayNavigation, className: "sidebar-operations" },
  { id: "more", label: "More tools", items: ownerMoreNavigation, className: "sidebar-studio" },
] as const;

export function ownerNavigationGroupFor(pathname: string): "everyday" | "more" {
  const current = pathname.replace(/\/+$/, "") || "/";
  const route = adminNavigation.find(item => item.to === current || (item.to !== "/dashboard" && current.startsWith(`${item.to}/`)));
  return route && !everyday.has(route.to) ? "more" : "everyday";
}
