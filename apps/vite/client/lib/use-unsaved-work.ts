import { useEffect } from "react";
import { confirmAction } from "../components/ConfirmDialog";

/** Protect device-local drafts when following a link or closing the browser tab. */
export function useUnsavedWork(active: boolean, message: string) {
  useEffect(() => {
    if (!active) return;
    let bypassed = false;
    const beforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    const protectLink = (event: MouseEvent) => {
      if (bypassed || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
      const anchor = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[href]") : null;
      if (!anchor || anchor.hasAttribute("download") || (anchor.target && anchor.target !== "_self")) return;
      const destination = new URL(anchor.href, window.location.href);
      if (!["http:", "https:"].includes(destination.protocol)) return;
      if (destination.origin === window.location.origin && destination.pathname === window.location.pathname && destination.search === window.location.search) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      void confirmAction({ title: "Unsaved changes", message, confirmLabel: "Leave page", cancelLabel: "Stay here", destructive: true }).then((confirmed) => {
        if (!confirmed) return;
        bypassed = true;
        if (destination.origin === window.location.origin) {
          window.history.pushState({}, "", `${destination.pathname}${destination.search}${destination.hash}`);
          window.dispatchEvent(new PopStateEvent("popstate"));
        } else {
          window.location.assign(destination.href);
        }
        window.setTimeout(() => { bypassed = false; }, 0);
      });
    };
    window.addEventListener("beforeunload", beforeUnload);
    document.addEventListener("click", protectLink, true);
    return () => {
      window.removeEventListener("beforeunload", beforeUnload);
      document.removeEventListener("click", protectLink, true);
    };
  }, [active, message]);
}
