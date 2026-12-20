import { useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { gardeniaBrand } from "../lib/gardenia-brand";

export function GardeniaInstagram() {
  const gallery = useRef<HTMLDivElement>(null);
  const move = (direction: number) => {
    const element = gallery.current;
    if (!element) return;
    const step = (element.firstElementChild?.getBoundingClientRect().width ?? 280) + 24;
    if (direction > 0 && element.scrollLeft + element.clientWidth >= element.scrollWidth - 4) element.scrollTo({ left: 0, behavior: "smooth" });
    else if (direction < 0 && element.scrollLeft <= 4) element.scrollTo({ left: element.scrollWidth, behavior: "smooth" });
    else element.scrollBy({ left: direction * step, behavior: "smooth" });
  };

  return <section aria-labelledby="gardenia-instagram" className="relative overflow-hidden bg-background px-ds-lg py-ds-3xl">
    <div className="relative mx-auto max-w-[980px] text-center">
      <h2 id="gardenia-instagram" className="type-display mb-ds-xl text-[58px] font-normal italic"><a href="https://www.instagram.com/gardeniaeventdecor/" target="_blank" rel="noreferrer">Instagram</a></h2>
      <div className="relative px-ds-lg md:px-ds-2xl">
        <div ref={gallery} id="gardenia-photo-gallery" aria-label="Gardenia event inspiration" className="grid auto-cols-[80%] grid-flow-col gap-ds-lg overflow-hidden scroll-smooth sm:auto-cols-[calc((100%_-_3rem)/3)]">
          <a href="https://www.instagram.com/gardeniaeventdecor/" target="_blank" rel="noreferrer" className="aspect-square overflow-hidden rounded-full bg-secondary"><img src={gardeniaBrand.florals} alt="Gardenia floral and reception inspiration on Instagram" width={281} height={281} loading="lazy" className="h-full w-full object-cover" onError={event => { event.currentTarget.hidden = true; }} /></a>
          <a href="https://www.instagram.com/gardeniaeventdecor/" target="_blank" rel="noreferrer" className="aspect-square overflow-hidden rounded-full bg-secondary"><img src={gardeniaBrand.candelabra} alt="White flowers and crystal candelabras by Gardenia" width={281} height={281} loading="lazy" className="h-full w-full object-cover" onError={event => { event.currentTarget.hidden = true; }} /></a>
          <a href="https://www.instagram.com/gardeniaeventdecor/" target="_blank" rel="noreferrer" className="aspect-square overflow-hidden rounded-full bg-secondary"><img src={gardeniaBrand.tablescape} alt="A golden Gardenia reception tablescape" width={281} height={281} loading="lazy" className="h-full w-full object-cover" onError={event => { event.currentTarget.hidden = true; }} /></a>
          <a href="https://www.instagram.com/gardeniaeventdecor/" target="_blank" rel="noreferrer" className="aspect-square overflow-hidden rounded-full bg-secondary"><img src={gardeniaBrand.wedding} alt="Gardenia wedding design details" width={281} height={281} loading="lazy" className="h-full w-full object-cover" onError={event => { event.currentTarget.hidden = true; }} /></a>
          <a href="https://www.instagram.com/gardeniaeventdecor/" target="_blank" rel="noreferrer" className="aspect-square overflow-hidden rounded-full bg-secondary"><img src={gardeniaBrand.celebration} alt="An original Gardenia celebration" width={281} height={281} loading="lazy" className="h-full w-full object-cover" onError={event => { event.currentTarget.hidden = true; }} /></a>
        </div>
        <div role="group" aria-label="Gardenia photo navigation" className="mt-ds-md flex justify-center gap-ds-md">
          <button type="button" onClick={() => move(-1)} aria-label="Previous Gardenia photos" aria-controls="gardenia-photo-gallery" className="flex size-11 items-center justify-center bg-background"><ChevronLeft size={36} strokeWidth={1} /></button>
          <button type="button" onClick={() => move(1)} aria-label="Next Gardenia photos" aria-controls="gardenia-photo-gallery" className="flex size-11 items-center justify-center bg-background"><ChevronRight size={36} strokeWidth={1} /></button>
        </div>
      </div>
      <a href="https://www.instagram.com/gardeniaeventdecor/" target="_blank" rel="noreferrer" className="type-caption mt-ds-lg inline-flex min-h-11 items-center tracking-[0.3em] text-muted-foreground">@GARDENIAEVENTDECOR</a>
    </div>
  </section>;
}
