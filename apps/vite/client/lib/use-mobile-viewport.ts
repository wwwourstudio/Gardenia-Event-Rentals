import { useEffect, useState } from "react";

// A focused field is not necessarily an open keyboard (date pickers and hardware
// keyboards, for example). Only adapt fixed actions when the viewport shrinks.
export function useMobileViewport(active = true) {
  const [viewport, setViewport] = useState({ keyboardOpen: false, height: 0 });

  useEffect(() => {
    const visual = window.visualViewport;
    if (!active || !visual) return;
    let baseline = visual.height;
    let frame = 0;
    const measure = () => {
      const element = document.activeElement;
      const editing = element instanceof HTMLElement && element.matches('textarea, input:not([type="checkbox"]):not([type="radio"]):not([type="button"]):not([type="submit"]):not([type="file"]):not([type="date"]):not([type="time"])');
      const mobile = window.matchMedia("(max-width: 1023px)").matches;
      if (!editing || !mobile) baseline = visual.height;
      const keyboardOpen = mobile && editing && visual.scale === 1 && Math.max(baseline, document.documentElement.clientHeight) - visual.height > 150;
      const height = Math.round(visual.height);
      setViewport(previous => previous.keyboardOpen === keyboardOpen && previous.height === height ? previous : { keyboardOpen, height });
    };
    const schedule = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(measure); };
    const reorient = () => { baseline = visual.height; schedule(); };
    visual.addEventListener("resize", schedule);
    document.addEventListener("focusin", schedule);
    document.addEventListener("focusout", schedule);
    window.addEventListener("orientationchange", reorient);
    measure();
    return () => {
      cancelAnimationFrame(frame);
      visual.removeEventListener("resize", schedule);
      document.removeEventListener("focusin", schedule);
      document.removeEventListener("focusout", schedule);
      window.removeEventListener("orientationchange", reorient);
    };
  }, [active]);

  return viewport;
}
