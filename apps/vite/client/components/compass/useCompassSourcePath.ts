import { useLocation } from "react-router-dom";

// Keep page-specific catalog/gallery tools connected to the page from which
// the compact guide was opened, even in the optional full workspace.
export function useCompassSourcePath() {
  const { pathname, search } = useLocation();
  if (pathname !== "/compass-tools") return pathname;
  const source = new URLSearchParams(search).get("from");
  return source && source.startsWith("/") && !source.startsWith("//") && source.length < 1500 && !/[?#]/.test(source) ? source : "/";
}
