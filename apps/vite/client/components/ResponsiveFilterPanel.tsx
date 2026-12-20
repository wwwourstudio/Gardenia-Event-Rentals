import { useEffect, useRef, type ReactNode, type RefObject } from "react";
import { lockPageScroll } from "../lib/page-scroll-lock";
import { useMobileViewport } from "../lib/use-mobile-viewport";

type Props = {
  id: string;
  label: string;
  open: boolean;
  onClose: () => void;
  trigger: RefObject<HTMLButtonElement>;
  children: ReactNode;
};

// One set of editable filters: an in-flow sidebar on desktop, a native modal
// on smaller screens (focus containment, inert background and Escape included).
export function ResponsiveFilterPanel({ id, label, open, onClose, trigger, children }: Props) {
  const panel = useRef<HTMLDialogElement>(null);
  const { keyboardOpen, height } = useMobileViewport(open);
  useEffect(() => {
    const element = panel.current;
    if (!element) return;
    const desktop = window.matchMedia("(min-width: 1024px)");
    let release: (() => void) | undefined;
    const sync = () => {
      release?.(); release = undefined;
      if (element.open) element.close();
      if (desktop.matches) {
        // Setting non-modal open keeps the desktop sidebar in document flow
        // without stealing focus when the page loads.
        element.setAttribute("open", "");
      } else if (open) {
        element.showModal();
        const releaseScroll = lockPageScroll();
        release = () => {
          element.close();
          releaseScroll();
          trigger.current?.focus({ preventScroll: true });
        };
      }
    };
    sync();
    desktop.addEventListener("change", sync);
    return () => { desktop.removeEventListener("change", sync); release?.(); if (element.open) element.close(); };
  }, [open, trigger]);

  return <dialog ref={panel} id={id} aria-label={label} style={keyboardOpen ? { maxHeight: height } : undefined} className="responsive-filter-panel mobile-rental-filters min-w-0 border-b border-border pb-ds-xl lg:sticky lg:top-ds-xl lg:border-0" onCancel={event => { event.preventDefault(); onClose(); }} onClick={event => {
    if (event.target !== event.currentTarget || !event.currentTarget.matches(":modal")) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) onClose();
  }}>
    {children}
  </dialog>;
}
