import { useEffect, useRef } from "react";

// Measure the real header instead of assuming a height: wrapping, browser text
// size and the tablet announcement strip can all change the sticky offset.
export function useStickyHeader<T extends HTMLElement = HTMLElement>(property = "--mobile-header-height") {
  const header = useRef<T>(null);
  useEffect(() => {
    const element = header.current;
    const shell = element?.closest<HTMLElement>(".gardenia-site, .gardenia-owner");
    if (!element || !shell) return;
    const measure = () => shell.style.setProperty(property, `${Math.ceil(element.getBoundingClientRect().height)}px`);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => { observer.disconnect(); shell.style.removeProperty(property); };
  }, [property]);
  return header;
}
