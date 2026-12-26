import { useEffect, useRef, useState } from "react";
import { lockPageScroll } from "../lib/page-scroll-lock";
import { ArrowLeft, ArrowRight, ArrowUpRight, Heart, Loader2, RotateCcw, X } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { useWebsitePhotography } from "../lib/website-photography";
import { admitWarmPhoto, warmAdmittedPhoto, MAX_WARM_ATTEMPTS } from "../lib/photo-prefetch-policy";
import type { GalleryMoment } from "../lib/gallery-portfolio";
import "./gallery-viewer.css";

type Props = {
  items: GalleryMoment[];
  initialId: string;
  onClose: () => void;
  onPhotoChange: (id: string) => void;
  savedIds?: string[];
  onToggleSave?: (id: string) => void;
  feedback?: string;
};

export function GalleryLightbox({ items, initialId, onClose, onPhotoChange, savedIds = [], onToggleSave, feedback = "" }: Props) {
  const location = useLocation();
  const { albumEntries } = useWebsitePhotography();
  const params = new URLSearchParams(location.search);
  const prefetchPreview = /^\/gallery\/[^/]+\/?$/.test(location.pathname) && params.get("texture-preview") === "1" && params.get("preview") !== "1";
  const warmed = useRef(new Set<string>());
  const prefetchInFlight = useRef<AbortController | null>(null);
  const index = Math.max(0, items.findIndex(item => item.id === initialId));
  const [failedImages, setFailedImages] = useState<string[]>([]);
  const [loadedId, setLoadedId] = useState("");
  const [retry, setRetry] = useState(0);
  const [entered, setEntered] = useState(false);
  const [closing, setClosing] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const focusThumbnail = useRef(false);
  const closeCallback = useRef(onClose);
  closeCallback.current = onClose;
  const touch = useRef<{ x: number; y: number; time: number } | null>(null);
  const current = items[index];
  const saved = savedIds.includes(current.id);
  const failed = failedImages.includes(current.id);
  const loading = loadedId !== current.id && !failed;
  const move = (direction: number) => onPhotoChange(items[(index + direction + items.length) % items.length].id);
  const stopWarm = () => { prefetchInFlight.current?.abort(); prefetchInFlight.current = null; };
  const requestClose = () => { stopWarm(); setClosing(true); };
  const warmIntent = (direction: number) => {
    if (!prefetchPreview || loading || failed || closing || items.length < 2 || prefetchInFlight.current || warmed.current.size >= MAX_WARM_ATTEMPTS) return;
    const candidate = items[(index + direction + items.length) % items.length];
    const publicAlbumId = location.pathname.split("/")[2];
    const approvedPublic = albumEntries.some(photo => photo.published && photo.galleryId === publicAlbumId && photo.id === candidate.id && photo.image === candidate.image);
    const nav = navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string }; deviceMemory?: number };
    const allowed = admitWarmPhoto({ src: candidate.image, approvedPublic }, {
      origin: window.location.origin, baseUrl: import.meta.env.BASE_URL,
      visible: document.visibilityState === "visible", online: navigator.onLine,
      saveData: nav.connection?.saveData, effectiveType: nav.connection?.effectiveType, deviceMemory: nav.deviceMemory,
    });
    if (!allowed || warmed.current.has(allowed.url) || performance.getEntriesByName(allowed.url).some(entry => entry.entryType === "resource" && (entry as PerformanceResourceTiming).decodedBodySize > 0)) return;
    warmed.current.add(allowed.url);
    const controller = new AbortController();
    prefetchInFlight.current = controller;
    void warmAdmittedPhoto(allowed, controller.signal).finally(() => {
      if (prefetchInFlight.current === controller) prefetchInFlight.current = null;
    });
  };
  useEffect(() => {
    const onVisibility = () => { if (document.visibilityState !== "visible") stopWarm(); };
    document.addEventListener("visibilitychange", onVisibility);
    return () => { document.removeEventListener("visibilitychange", onVisibility); stopWarm(); };
  }, [location.pathname, prefetchPreview, current.id]);

  useEffect(() => {
    const element = dialog.current;
    const openedPath = window.location.pathname;
    const active = document.activeElement as HTMLElement | null;
    const openedFromPhoto = active?.matches("button[data-gallery-photo]");
    const opener = openedFromPhoto ? active :
      Array.from(document.querySelectorAll<HTMLButtonElement>("button[data-gallery-photo]")).find(button => button.dataset.galleryPhoto === initialId);
    const previousPadding = document.body.style.paddingRight;
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
    if (scrollbarWidth > 0) document.body.style.paddingRight = `${parseFloat(getComputedStyle(document.body).paddingRight) + scrollbarWidth}px`;
    if (element && !element.open) element.showModal();
    if (navigator.userActivation?.hasBeenActive !== false) closeButton.current?.focus({ preventScroll: true });
    const releaseScroll = lockPageScroll();
    const frame = requestAnimationFrame(() => setEntered(true));
    return () => {
      cancelAnimationFrame(frame);
      element?.close();
      releaseScroll();
      document.body.style.paddingRight = previousPadding;
      if (navigator.userActivation?.hasBeenActive === false) return;
      if (opener?.isConnected && window.location.pathname === openedPath) {
        if (!openedFromPhoto) opener.scrollIntoView({ block: "center", behavior: "instant" as ScrollBehavior });
        opener.focus({ preventScroll: true });
      }
      else if (window.location.pathname === openedPath) document.getElementById("gallery-results")?.focus({ preventScroll: true });
    };
  }, []);

  useEffect(() => {
    if (!closing) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = window.setTimeout(() => closeCallback.current(), reducedMotion ? 0 : 180);
    return () => window.clearTimeout(timer);
  }, [closing]);

  useEffect(() => {
    const thumbnail = Array.from(strip.current?.querySelectorAll<HTMLButtonElement>("[data-photo-id]") || [])
      .find(button => button.dataset.photoId === current.id);
    const rail = strip.current;
    if (thumbnail && rail) {
      const left = thumbnail.offsetLeft;
      const inset = parseFloat(getComputedStyle(rail).paddingLeft) || 0;
      if (left < rail.scrollLeft + inset) rail.scrollLeft = Math.max(0, left - inset);
      else if (left + thumbnail.offsetWidth > rail.scrollLeft + rail.clientWidth - inset) {
        rail.scrollLeft = left + thumbnail.offsetWidth - rail.clientWidth + inset;
      }
      if (focusThumbnail.current) thumbnail.focus({ preventScroll: true });
    }
    focusThumbnail.current = false;
    // Native lazy thumbnails and visible image loading are the default.
  }, [current.id, index, items]);

  return <dialog ref={dialog} aria-modal="true" aria-labelledby="gallery-viewer-title" aria-describedby="gallery-viewer-help"
    data-state={closing ? "closing" : entered ? "open" : "opening"}
    className="gallery-lightbox gallery-viewer fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none overflow-hidden border-0 bg-primary p-ds-md text-primary-foreground lg:p-ds-xl"
    onClick={event => { if (event.target === event.currentTarget) requestClose(); }}
    onCancel={event => { event.preventDefault(); requestClose(); }}
    onKeyDown={event => {
      if (event.altKey || event.ctrlKey || event.metaKey || closing) return;
      if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
      event.preventDefault();
      focusThumbnail.current = (event.target as HTMLElement).closest("[data-photo-id]") !== null;
      if (event.key === "ArrowLeft") move(-1);
      if (event.key === "ArrowRight") move(1);
      if (event.key === "Home") onPhotoChange(items[0].id);
      if (event.key === "End") onPhotoChange(items[items.length - 1].id);
    }}>
    <div className="gallery-viewer-layout grid h-full min-h-0 gap-ds-md lg:gap-ds-xl">
      <div className="flex min-w-0 items-center justify-between gap-ds-sm border-b border-primary-foreground/30 pb-ds-sm lg:pb-ds-md">
        <p className="type-caption hidden text-primary-foreground/75 md:block">GARDENIA / A CLOSER LOOK</p>
        <div role="group" aria-label="Photograph navigation" className="flex items-center gap-ds-sm">
          <button type="button" disabled={items.length < 2 || closing} onPointerEnter={() => warmIntent(-1)} onFocus={() => warmIntent(-1)} onClick={() => move(-1)} aria-label="Previous photograph" className="ds-button ds-button-secondary gallery-inverse-action size-12 shrink-0 p-0 hover:bg-primary-foreground hover:text-primary lg:hidden"><ArrowLeft size={20} strokeWidth={1.3} aria-hidden="true" /></button>
          <output aria-label="Photograph number" aria-live="off" className="type-caption min-w-12 text-center text-primary-foreground/80 tabular-nums">{`${String(index + 1).padStart(2, "0")} / ${String(items.length).padStart(2, "0")}`}</output>
          <button type="button" disabled={items.length < 2 || closing} onPointerEnter={() => warmIntent(1)} onFocus={() => warmIntent(1)} onClick={() => move(1)} aria-label="Next photograph" className="ds-button ds-button-secondary gallery-inverse-action size-12 shrink-0 p-0 hover:bg-primary-foreground hover:text-primary lg:hidden"><ArrowRight size={20} strokeWidth={1.3} aria-hidden="true" /></button>
        </div>
        <button ref={closeButton} type="button" disabled={closing} onClick={requestClose} aria-label="Close photograph and return to gallery" className="ds-button ds-button-secondary gallery-inverse-action min-h-12 shrink-0 gap-ds-sm px-ds-sm hover:bg-primary-foreground hover:text-primary sm:px-ds-md"><span>Close</span><X size={18} strokeWidth={1.3} aria-hidden="true" /></button>
      </div>

      <div className="gallery-viewer-main grid min-h-0 gap-ds-md lg:gap-ds-xl">
        <div className="gallery-viewer-image relative flex min-h-0 min-w-0 items-center justify-center overflow-hidden bg-primary-foreground/5" aria-busy={loading}
          onTouchStart={event => {
            const point = event.touches[0];
            touch.current = event.touches.length === 1 && point ? { x: point.clientX, y: point.clientY, time: Date.now() } : null;
          }}
          onTouchMove={event => { if (event.touches.length > 1) touch.current = null; }}
          onTouchCancel={() => { touch.current = null; }}
          onTouchEnd={event => {
            const start = touch.current;
            touch.current = null;
            const point = event.changedTouches[0];
            if (!start || !point || event.touches.length || closing || (window.visualViewport?.scale || 1) > 1) return;
            const dx = point.clientX - start.x;
            const dy = point.clientY - start.y;
            if (Date.now() - start.time < 700 && Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) move(dx > 0 ? -1 : 1);
          }}>
          {loading && <p role="status" className="type-caption pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-ds-md text-primary-foreground/80"><Loader2 size={22} strokeWidth={1.2} className="animate-spin motion-reduce:animate-none" aria-hidden="true" />Loading photograph…</p>}
          {failed ? <div className="max-h-full overflow-y-auto p-ds-lg text-center">
            <p role="status" className="type-body mx-auto max-w-sm text-primary-foreground/80">This photograph couldn’t be loaded. Try again, or use the arrows to enjoy another moment.</p>
            <button type="button" onClick={() => { setFailedImages(values => values.filter(id => id !== current.id)); setLoadedId(""); setRetry(value => value + 1); }} className="ds-button ds-button-secondary gallery-inverse-action mt-ds-lg min-h-12 gap-ds-sm hover:bg-primary-foreground hover:text-primary">Try again<RotateCcw size={16} aria-hidden="true" /></button>
          </div> : <img key={`${current.id}-${retry}`} src={current.image} alt={current.alt || current.title} draggable={false} decoding="async" data-loaded={loadedId === current.id} onLoad={() => setLoadedId(current.id)} onError={() => setFailedImages(values => [...values, current.id])} className="relative h-full min-h-0 w-full object-contain opacity-0 transition-opacity duration-200 data-[loaded=true]:opacity-100 motion-reduce:transition-none" />}
          {items.length > 1 && <div className="pointer-events-none absolute inset-x-ds-md top-1/2 hidden -translate-y-1/2 items-center justify-between lg:flex">
            <button type="button" disabled={closing} onPointerEnter={() => warmIntent(-1)} onFocus={() => warmIntent(-1)} onClick={() => move(-1)} aria-label="Previous photograph" title="Previous photograph (left arrow)" className="ds-button ds-button-secondary gallery-inverse-action pointer-events-auto size-12 bg-primary p-0 hover:bg-primary-foreground hover:text-primary"><ArrowLeft size={20} strokeWidth={1.3} aria-hidden="true" /></button>
            <button type="button" disabled={closing} onPointerEnter={() => warmIntent(1)} onFocus={() => warmIntent(1)} onClick={() => move(1)} aria-label="Next photograph" title="Next photograph (right arrow)" className="ds-button ds-button-secondary gallery-inverse-action pointer-events-auto size-12 bg-primary p-0 hover:bg-primary-foreground hover:text-primary"><ArrowRight size={20} strokeWidth={1.3} aria-hidden="true" /></button>
          </div>}
        </div>

        <section aria-label="Photograph details and inspiration actions" tabIndex={0} className="gallery-viewer-caption flex min-h-0 min-w-0 flex-col justify-between gap-ds-lg overflow-y-auto lg:border-l lg:border-primary-foreground/30 lg:pl-ds-xl lg:pt-ds-xl">
          <div>
            <p role="status" aria-live="polite" aria-atomic="true" className="sr-only">{`Photograph ${index + 1} of ${items.length}: ${current.title}`}</p>
            <p className="type-caption mb-ds-xs text-primary-foreground/70 lg:mb-ds-lg">{current.category}</p>
            <h2 id="gallery-viewer-title" className="type-heading break-words text-primary-foreground">{current.title}</h2>
            {current.note && <p className="type-body mt-ds-sm text-primary-foreground/80 lg:mt-ds-lg">{current.note}</p>}
            {onToggleSave && <button type="button" disabled={closing} onClick={() => onToggleSave(current.id)} aria-pressed={saved} className="ds-button ds-button-secondary gallery-inverse-action mt-ds-md min-h-12 w-full gap-ds-sm hover:bg-primary-foreground hover:text-primary aria-pressed:bg-primary-foreground aria-pressed:text-primary lg:mt-ds-2xl"><Heart size={16} fill={saved ? "currentColor" : "none"} aria-hidden="true" /><span>{saved ? "Saved to your inspiration" : "Save to your inspiration"}</span></button>}
            {onToggleSave && <p className="type-caption mt-ds-sm text-primary-foreground/70">Your favorites stay in this browser.</p>}
            <p role="status" aria-live="polite" aria-atomic="true" className="type-caption mt-ds-sm text-primary-foreground">{feedback}</p>
          </div>
          <div className="hidden border-t border-primary-foreground/30 pb-ds-md pt-ds-xl lg:block">
            <p className="type-label">A starting point, not a template.</p>
            <p className="type-body mt-ds-md text-primary-foreground/80">Tell us which details you love. We’ll help make them yours.</p>
            <Link to="/request-quote" className="type-label mt-ds-lg inline-flex min-h-12 items-center gap-ds-lg border-b border-primary-foreground/40 hover:border-primary-foreground">Begin your event inquiry<ArrowUpRight size={17} strokeWidth={1.3} aria-hidden="true" /></Link>
            <p className="type-caption mt-ds-xl text-primary-foreground/70">Portfolio imagery is for inspiration. Confirm current pieces, pricing and availability in Rentals.</p>
          </div>
        </section>
      </div>

      <div className="gallery-viewer-footer flex min-w-0 flex-col gap-ds-sm border-t border-primary-foreground/30 pt-ds-sm">
        <div ref={strip} role="group" aria-label="Choose a photograph; use the arrow keys to move through the collection" className="gallery-viewer-thumbnails relative flex gap-ds-sm overflow-x-auto p-ds-xs">
          {items.map((item, itemIndex) => <button key={item.id} type="button" data-photo-id={item.id} disabled={closing} tabIndex={itemIndex === index ? 0 : -1} aria-label={`View photograph ${itemIndex + 1}: ${item.title}`} title={item.title} aria-pressed={itemIndex === index} onClick={() => onPhotoChange(item.id)} className="relative h-12 w-16 shrink-0 overflow-hidden border border-transparent bg-primary-foreground/10 p-ds-xs opacity-60 hover:opacity-100 aria-pressed:border-primary-foreground aria-pressed:opacity-100 sm:h-16 sm:w-20 lg:w-24">
            <img src={item.image} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" onError={event => { event.currentTarget.hidden = true; }} />
          </button>)}
        </div>
        <div className="flex items-center justify-between gap-ds-sm">
          <p id="gallery-viewer-help" className="type-caption text-primary-foreground/75"><span className="lg:hidden">Swipe or use the arrows to explore.</span><span className="hidden lg:inline">← → Browse photographs · Home / End First / last</span><span className="hidden sm:inline"> · Esc to close</span></p>
          <p className="type-caption hidden text-primary-foreground/70 sm:block">Original Gardenia photography</p>
        </div>
      </div>
    </div>
  </dialog>;
}
