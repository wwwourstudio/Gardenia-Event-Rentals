import { useEffect } from "react";
import "./modal-layouts.css";

/** Geometry only: follow the visible viewport when a software keyboard opens.
 * Native dialogs continue to own focus containment and Escape behavior. */
export function ModalViewport() {
  useEffect(() => {
    const viewport = window.visualViewport;
    let frame = 0;
    const update = () => {
      const visual = viewport && viewport.scale === 1 ? viewport : null;
      document.documentElement.style.setProperty("--dialog-viewport-height", `${Math.round(visual?.height ?? window.innerHeight)}px`);
      document.documentElement.style.setProperty("--dialog-viewport-top", `${Math.round(visual?.offsetTop ?? 0)}px`);
    };
    const schedule = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(update); };
    update();
    viewport?.addEventListener("resize", schedule);
    viewport?.addEventListener("scroll", schedule);
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      viewport?.removeEventListener("resize", schedule);
      viewport?.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      document.documentElement.style.removeProperty("--dialog-viewport-height");
      document.documentElement.style.removeProperty("--dialog-viewport-top");
    };
  }, []);
  return null;
}
