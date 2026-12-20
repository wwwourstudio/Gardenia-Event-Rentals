import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { startCalmPublicDepth } from "./calm-public-depth";

/** One public motion policy: desktop-only movement on the Home mosaic,
 * stationary Gallery photos with a soft pointer shadow, and no inferred
 * transforms on forms, product cards or other editorial pages. */
export function PublicDepth() {
  const { pathname } = useLocation();
  useEffect(() => {
    const root = document.getElementById("page-content");
    if (!root) return;
    return startCalmPublicDepth(root, pathname.replace(/\/+$/, "") || "/");
  }, [pathname]);
  return null;
}
