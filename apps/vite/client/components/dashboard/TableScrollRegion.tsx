import { useEffect, useId, useRef, useState, type FocusEvent, type KeyboardEvent, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, MoveHorizontal } from "lucide-react";

type Props = { label: string; children: ReactNode; className?: string; scrollClassName?: string; stickyColumn?: "first" };

/** Keep every column available without letting a wide table widen the workspace. */
export function TableScrollRegion({ label, children, className = "", scrollClassName = "", stickyColumn }: Props) {
  const region = useRef<HTMLDivElement>(null);
  const focusFrame = useRef<number | null>(null);
  const helpId = useId();
  const [edges, setEdges] = useState({ overflow: false, start: true, end: true });
  const measure = () => {
    const element = region.current;
    if (!element) return;
    const next = {
      overflow: element.scrollWidth > element.clientWidth + 2,
      start: element.scrollLeft <= 2,
      end: element.scrollLeft + element.clientWidth >= element.scrollWidth - 2,
    };
    setEdges(previous => previous.overflow === next.overflow && previous.start === next.start && previous.end === next.end ? previous : next);
  };
  useEffect(() => {
    const element = region.current;
    if (!element) return;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    if (element.firstElementChild) observer.observe(element.firstElementChild);
    measure();
    return () => observer.disconnect();
  }, [children]);
  const move = (direction: number) => {
    const element = region.current;
    if (!element) return;
    element.scrollBy({ left: direction * element.clientWidth * 0.8, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" as ScrollBehavior : "smooth" });
  };
  const navigateColumns = (event: KeyboardEvent<HTMLDivElement>) => {
    // Never intercept keys used by a checkbox, field or action inside the table.
    if (event.target !== event.currentTarget || !edges.overflow || event.altKey || event.ctrlKey || event.metaKey) return;
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    if (event.key === "Home" || event.key === "End") {
      event.currentTarget.scrollTo({ left: event.key === "Home" ? 0 : event.currentTarget.scrollWidth, behavior: "instant" as ScrollBehavior });
    } else move(event.key === "ArrowRight" ? 1 : -1);
  };
  useEffect(() => () => { if (focusFrame.current !== null) cancelAnimationFrame(focusFrame.current); }, []);
  const revealFocusedControl = (event: FocusEvent<HTMLDivElement>) => {
    const target = event.target;
    if (target === event.currentTarget || !(target instanceof HTMLElement)) return;
    if (focusFrame.current !== null) cancelAnimationFrame(focusFrame.current);
    // Run after native focus scrolling, which does not account for sticky cells.
    focusFrame.current = requestAnimationFrame(() => {
      focusFrame.current = null;
      const viewport = region.current;
      if (!viewport || !target.isConnected || document.activeElement !== target || viewport.scrollWidth <= viewport.clientWidth) return;
      const bounds = viewport.getBoundingClientRect();
      const focused = target.getBoundingClientRect();
      let left = bounds.left + viewport.clientLeft;
      const cell = target.closest("td, th");
      for (const sibling of Array.from(cell?.parentElement?.children ?? [])) {
        if (!(sibling instanceof HTMLElement)) continue;
        const style = getComputedStyle(sibling);
        if (style.position !== "sticky" || style.left === "auto") continue;
        if (sibling.contains(target)) return;
        left = Math.max(left, sibling.getBoundingClientRect().right);
      }
      const right = bounds.left + viewport.clientLeft + viewport.clientWidth;
      if (focused.left < left) viewport.scrollBy({ left: focused.left - left, behavior: "auto" });
      else if (focused.right > right) viewport.scrollBy({ left: focused.right - right, behavior: "auto" });
    });
  };
  return <div data-sticky-column={stickyColumn} data-overflow={edges.overflow} data-at-start={edges.start} data-at-end={edges.end} className={`table-scroll-shell min-w-0 max-w-full ${className}`}>
    {edges.overflow && <div className="flex items-center justify-between gap-ds-sm border-b border-border bg-muted/30 px-ds-md py-ds-xs">
      <p id={helpId} className="type-caption flex min-w-0 items-center gap-ds-sm text-muted-foreground"><MoveHorizontal size={16} className="shrink-0" aria-hidden="true" /><span>{edges.start ? "More columns to the right · swipe or use the arrow controls" : edges.end ? "Last columns · scroll left to return to the start" : "More columns on both sides · swipe or use the arrow controls"}</span></p>
      <div className="flex shrink-0 gap-ds-xs">
        <button type="button" onClick={() => move(-1)} disabled={edges.start} aria-label={`Scroll ${label} left`} className="flex size-11 items-center justify-center border border-input bg-background hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-40"><ArrowLeft size={16} aria-hidden="true" /></button>
        <button type="button" onClick={() => move(1)} disabled={edges.end} aria-label={`Scroll ${label} right`} className="flex size-11 items-center justify-center border border-input bg-background hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-40"><ArrowRight size={16} aria-hidden="true" /></button>
      </div>
    </div>}
    <div ref={region} role="region" aria-label={label} aria-describedby={edges.overflow ? helpId : undefined} tabIndex={edges.overflow ? 0 : undefined} onScroll={measure} onKeyDown={navigateColumns} onFocusCapture={revealFocusedControl} className={`table-scroll-viewport max-w-full overflow-x-auto focus-visible:outline-2 focus-visible:outline-ring ${scrollClassName}`}>
      {children}
    </div>
  </div>;
}
