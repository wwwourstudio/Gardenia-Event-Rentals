import { useEffect, useRef } from "react";
import { lockPageScroll } from "../../lib/page-scroll-lock";
import { useLocation } from "react-router-dom";
import { Compass, X } from "lucide-react";
import { useCompass } from "./CompassProvider";
import { CompassWizard } from "./CompassWizard";
import "./compass.css";

export function CompassPanel() {
  const { open, close } = useCompass();
  const { key: locationKey } = useLocation();
  const dialog = useRef<HTMLDialogElement>(null);
  const previousLocation = useRef(locationKey);
  useEffect(() => {
    if (previousLocation.current !== locationKey) {
      close();
      previousLocation.current = locationKey;
    }
  }, [locationKey, close]);
  useEffect(() => {
    const element = dialog.current;
    if (!element || !open) return;
    const previousFocus = document.activeElement as HTMLElement | null;
    element.showModal();
    const releaseScroll = lockPageScroll();
    const focusFrame = requestAnimationFrame(() => {
      element.querySelector<HTMLElement>("#compass-step-title")?.focus({ preventScroll: true });
    });
    return () => {
      cancelAnimationFrame(focusFrame);
      if (element.open) element.close();
      releaseScroll();
      if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
    };
  }, [open]);
  return <dialog
    ref={dialog}
    aria-labelledby="compass-title"
    aria-describedby="compass-intro"
    className="compass-dialog border border-border bg-background font-body text-foreground"
    onCancel={event => { event.preventDefault(); close(); }}
    onClose={() => { if (open) close(); }}
    onClick={event => {
      if (event.target !== event.currentTarget) return;
      const bounds = event.currentTarget.getBoundingClientRect();
      if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) close();
    }}
  >
    {open && <div className="compass-panel flex min-h-0 flex-col overflow-hidden">
      <header className="compass-wizard-header flex shrink-0 items-center justify-between gap-ds-lg border-b border-border px-ds-xl py-ds-lg">
        <div className="min-w-0">
          <span className="compass-header-eyebrow type-caption flex items-center gap-ds-sm text-muted-foreground"><Compass size={16} strokeWidth={1.3} aria-hidden="true" />GARDENIA / YOUR PLANNING COMPANION</span>
          <div className="mt-ds-xs flex flex-wrap items-baseline gap-x-ds-lg gap-y-ds-xs">
            <h2 id="compass-title" className="type-heading">Your Compass.</h2>
            <p id="compass-intro" className="compass-header-intro type-body text-muted-foreground">From a first idea to a thoughtful brief. At your pace.</p>
          </div>
        </div>
        <button type="button" onClick={close} className="ds-button ds-button-secondary size-12 shrink-0 p-ds-sm" aria-label="Close Compass and keep my plan" title="Close and keep my plan"><X size={22} strokeWidth={1.2} aria-hidden="true" /></button>
      </header>
      <CompassWizard />
    </div>}
  </dialog>;
}
