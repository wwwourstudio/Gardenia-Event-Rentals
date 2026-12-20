import { useEffect, useRef, useState } from "react";
import { lockPageScroll } from "../lib/page-scroll-lock";
import { ArrowLeft, ArrowRight, Expand, ImageOff, X } from "lucide-react";
import type { Product } from "../lib/rental-store";
import { photographKey } from "../lib/website-photography";

export function RentalGallery({ product }: { product: Product }) {
  const [view, setView] = useState(0);
  const [enlarged, setEnlarged] = useState(false);
  const [failed, setFailed] = useState<Set<string>>(new Set());
  const dialog = useRef<HTMLDialogElement>(null);
  const start = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);
  const images = [product.image, ...(product.images ?? [])].filter((src, index, all) => src && all.findIndex(item => photographKey(item) === photographKey(src)) === index);
  const current = images[view] ?? images[0];
  const visible = !!current && !failed.has(current);
  const caption = view === 0 ? "The piece · Rental reference" : `The details · View ${view + 1}`;
  const change = (direction: number) => { if (images.length > 1) setView(previous => (previous + direction + images.length) % images.length); };
  const markFailed = () => { if (current) setFailed(previous => new Set(previous).add(current)); };
  const touchEnd = (x: number, y: number) => {
    if (start.current) {
      const dx = x - start.current.x, dy = y - start.current.y;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) { change(dx < 0 ? 1 : -1); swiped.current = true; }
    }
    start.current = null;
  };
  useEffect(() => {
    if (!enlarged) return;
    const element = dialog.current;
    const opener = document.activeElement as HTMLElement | null;
    if (!element?.open) element?.showModal();
    const releaseScroll = lockPageScroll();
    return () => { element?.close(); releaseScroll(); if (opener?.isConnected) opener.focus({ preventScroll: true }); };
  }, [enlarged]);
  return <div className="rental-product-gallery min-w-0">
    <figure>
      <button type="button" disabled={!visible} onTouchStart={event => { const point = event.touches[0]; if (point) { start.current = { x: point.clientX, y: point.clientY }; swiped.current = false; } }} onTouchEnd={event => { const point = event.changedTouches[0]; if (point) touchEnd(point.clientX, point.clientY); }} onTouchCancel={() => { start.current = null; }} onClick={event => { if (event.detail === 0 || !swiped.current) setEnlarged(true); swiped.current = false; }} onKeyDown={event => { if (event.key === "ArrowRight") { event.preventDefault(); change(1); } if (event.key === "ArrowLeft") { event.preventDefault(); change(-1); } }} aria-haspopup="dialog" aria-label={visible ? `Enlarge ${product.name}: ${caption}` : "Product photo unavailable"} className="relative block aspect-[4/3] w-full touch-pan-y overflow-hidden bg-secondary lg:aspect-[5/4]">
        {visible ? <img key={current} src={current} alt={product.name} width={1000} height={1000} sizes="(min-width: 1440px) 780px, (min-width: 1024px) 55vw, 100vw" {...({ fetchpriority: view === 0 ? "high" : "auto" } as Record<string, string>)} decoding="async" className="h-full w-full object-contain" draggable={false} onError={event => { event.currentTarget.hidden = true; markFailed(); }} /> : <span className="absolute inset-0 flex flex-col items-center justify-center gap-ds-md p-ds-lg text-muted-foreground"><ImageOff size={28} strokeWidth={1.2} aria-hidden="true" /><span className="type-label">{current ? "This photo is unavailable." : "A photo hasn’t been added yet."}</span><span className="type-caption max-w-xs">Ask the studio for a reference photo of this piece before reserving.</span></span>}
        {visible && <span className="type-caption pointer-events-none absolute bottom-ds-md right-ds-md inline-flex min-h-11 items-center gap-ds-sm bg-background px-ds-md text-foreground"><Expand size={15} aria-hidden="true" />Explore the details</span>}
      </button>
      <figcaption className="mt-ds-sm flex items-center justify-between gap-ds-sm border-b border-border pb-ds-sm">
        <button type="button" disabled={images.length < 2} onClick={() => change(-1)} aria-label="Previous product image" className="flex size-12 shrink-0 items-center justify-center disabled:opacity-30"><ArrowLeft size={19} strokeWidth={1.2} aria-hidden="true" /></button>
        <div className="min-w-0 text-center"><p className="type-caption text-muted-foreground" aria-live="polite">{images.length ? caption : "Studio photography"}</p>{images.length > 1 && <p className="type-caption mt-ds-xs text-muted-foreground">{`${view + 1} / ${images.length} · Swipe or use the arrows`}</p>}</div>
        <button type="button" disabled={images.length < 2} onClick={() => change(1)} aria-label="Next product image" className="flex size-12 shrink-0 items-center justify-center disabled:opacity-30"><ArrowRight size={19} strokeWidth={1.2} aria-hidden="true" /></button>
      </figcaption>
    </figure>
    {images.length > 1 && <div className="mt-ds-lg flex flex-wrap gap-ds-sm" role="group" aria-label="Choose product image">{images.map((image, index) => <button key={image} type="button" onClick={() => setView(index)} aria-pressed={view === index} className="ds-button ds-button-secondary min-h-12 aria-pressed:bg-primary aria-pressed:text-primary-foreground">{`View ${index + 1}${failed.has(image) ? " · unavailable" : ""}`}</button>)}</div>}
    <p className="type-caption mt-ds-md max-w-xl text-muted-foreground">Only pieces named in the description are included. Florals and surrounding styling are inspiration, not a package.</p>
    <dialog ref={dialog} aria-label={`${product.name} gallery`} onCancel={event => { event.preventDefault(); setEnlarged(false); }} onClick={event => { if (event.target === event.currentTarget) setEnlarged(false); }} onKeyDown={event => { if (event.key === "ArrowRight") { event.preventDefault(); change(1); } if (event.key === "ArrowLeft") { event.preventDefault(); change(-1); } }} className="rental-lightbox fixed inset-0 m-auto w-[96vw] max-w-6xl border-0 bg-background p-ds-md text-foreground backdrop:bg-primary/90 sm:p-ds-lg">
      <div className="mb-ds-md flex items-center justify-between gap-ds-md"><p className="type-label min-w-0 break-words">{product.name}</p><button type="button" onClick={() => setEnlarged(false)} aria-label="Close product gallery" className="flex size-12 shrink-0 items-center justify-center border border-border"><X size={20} aria-hidden="true" /></button></div>
      <div className="flex min-h-0 items-center justify-center overflow-hidden bg-secondary">{visible ? <img src={current} alt={product.name} className="rental-lightbox-image max-h-[70dvh] w-full object-contain" onError={event => { event.currentTarget.hidden = true; markFailed(); }} /> : <p className="type-body p-ds-xl text-muted-foreground">This photo is unavailable. Try another view or ask the studio for a reference.</p>}</div>
      <div className="mt-ds-md flex items-center justify-between gap-ds-sm"><button type="button" disabled={images.length < 2} onClick={() => change(-1)} aria-label="Previous gallery image" className="ds-button ds-button-secondary size-12 disabled:opacity-30"><ArrowLeft size={18} aria-hidden="true" /></button><p className="type-caption text-center" aria-live="polite">{caption}</p><button type="button" disabled={images.length < 2} onClick={() => change(1)} aria-label="Next gallery image" className="ds-button ds-button-secondary size-12 disabled:opacity-30"><ArrowRight size={18} aria-hidden="true" /></button></div>
    </dialog>
  </div>;
}
