import { useEffect, useRef } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowRight, ShoppingBag } from "lucide-react";
import { displayDate, money, useRentals } from "../lib/rental-store";
import { isEventDate } from "../lib/public-validation";

export function RentalQuoteDock() {
  const { cart, subtotal, cartValid, eventDate, setBagOpen } = useRentals();
  const location = useLocation();
  const count = cart.reduce((sum, line) => sum + line.quantity, 0);
  const needsReview = !cartValid;
  const validDate = isEventDate(eventDate);
  const dock = useRef<HTMLElement>(null);
  const hasItems = count > 0;
  useEffect(() => {
    const element = dock.current;
    const shell = element?.closest<HTMLElement>(".gardenia-site");
    if (!element || !shell) return;
    const measure = () => {
      const height = getComputedStyle(element).position === "fixed" ? Math.ceil(element.getBoundingClientRect().height) : 0;
      shell.style.setProperty("--rental-quote-dock-height", `${height}px`);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    window.addEventListener("resize", measure);
    return () => { observer.disconnect(); window.removeEventListener("resize", measure); shell.style.removeProperty("--rental-quote-dock-height"); };
  }, [hasItems]);
  if (!count) return null;
  return <aside ref={dock} aria-label="Your rental quote" className="rental-quote-dock mobile-booking-bar fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background py-ds-sm">
    <div className="rental-quote-dock-content editorial-shell grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-ds-lg gap-y-ds-sm md:flex">
      <button type="button" onClick={() => setBagOpen(true)} className="flex min-h-12 min-w-0 flex-1 items-center gap-ds-md text-left" aria-label={`Open your rental bag with ${count} pieces`}>
        <ShoppingBag size={22} strokeWidth={1.1} className="hidden shrink-0 sm:block" aria-hidden="true" />
        <span className="min-w-0"><span className="type-label block tabular-nums underline underline-offset-4">{`${count} ${count === 1 ? "piece" : "pieces"} in your quote`}</span><span data-review={needsReview} className="type-caption block text-muted-foreground data-[review=true]:text-destructive">{needsReview ? "Selections need review" : validDate ? displayDate(eventDate) : "Select an event date"}</span></span>
      </button>
      <p className="type-body shrink-0 text-right tabular-nums"><span className="block">{money(subtotal)}</span><span className="type-caption block text-muted-foreground">Before charges</span></p>
      <Link to="/quote" state={{ rentalReturnTo: `${location.pathname}${location.search}#rental-collection` }} className="ds-button ds-button-primary col-span-2 min-h-12 w-full shrink-0 gap-ds-md md:ml-ds-lg md:w-auto">Review quote <ArrowRight size={17} strokeWidth={1.2} aria-hidden="true" /></Link>
    </div>
  </aside>;
}
