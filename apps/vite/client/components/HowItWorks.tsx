import { useRef, useState, type KeyboardEvent } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { WebsitePhoto } from "../lib/website-photography";

export function HowItWorks() {
  const [path, setPath] = useState<"rentals" | "design">("rentals");
  const rentalsTab = useRef<HTMLButtonElement>(null);
  const designTab = useRef<HTMLButtonElement>(null);
  const navigateTabs = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const next = event.key === "Home" ? "rentals" : event.key === "End" ? "design" : path === "rentals" ? "design" : "rentals";
    setPath(next);
    (next === "rentals" ? rentalsTab : designTab).current?.focus();
  };
  return <section id="how-it-works" data-no-depth aria-labelledby="home-process-heading" className="home-section editorial-shell py-ds-2xl lg:py-ds-3xl">
    <div className="grid items-center gap-ds-xl lg:grid-cols-12 lg:gap-ds-2xl">
      <figure className="order-2 min-w-0 lg:col-span-5 lg:col-start-8">
        <div className="aspect-[4/3] overflow-hidden bg-secondary lg:aspect-[4/5]">
          <WebsitePhoto slot="home.gallery" loading="lazy" decoding="async" width={800} height={1000} className="h-full w-full object-cover object-center" />
        </div>
        <figcaption className="type-caption mt-ds-sm text-muted-foreground">A starting point for your own celebration.</figcaption>
      </figure>
      <div className="order-1 min-w-0 lg:col-span-6 lg:col-start-1">
        <p className="type-caption text-muted-foreground">HOW IT WORKS</p>
        <h2 id="home-process-heading" className="type-heading mt-ds-md">From idea <em>to occasion.</em></h2>
        <div className="ds-tabs mt-ds-xl">
          <div role="tablist" aria-label="Choose your planning path" onKeyDown={navigateTabs} className="ds-tab-list gap-ds-xl">
            <button ref={rentalsTab} id="home-rentals-tab" type="button" role="tab" aria-selected={path === "rentals"} aria-controls="home-rentals-process" tabIndex={path === "rentals" ? 0 : -1} onClick={() => setPath("rentals")} className="ds-tab min-h-12">Rentals</button>
            <button ref={designTab} id="home-design-tab" type="button" role="tab" aria-selected={path === "design"} aria-controls="home-design-process" tabIndex={path === "design" ? 0 : -1} onClick={() => setPath("design")} className="ds-tab min-h-12">Florals & styling</button>
          </div>
          <div id="home-rentals-process" role="tabpanel" aria-labelledby="home-rentals-tab" tabIndex={0} hidden={path !== "rentals"} className="ds-tab-panel home-process-panel">
            <ol className="list-none">
              <li className="home-step border-b border-border py-ds-lg"><span aria-hidden="true" className="type-caption text-muted-foreground">01</span><h3 className="home-item-title type-heading">Choose your pieces.</h3><p className="type-body mt-ds-sm text-muted-foreground">Add your dates and favorites.</p></li>
              <li className="home-step border-b border-border py-ds-lg"><span aria-hidden="true" className="type-caption text-muted-foreground">02</span><h3 className="home-item-title type-heading">Make it yours.</h3><p className="type-body mt-ds-sm text-muted-foreground">Set quantities, venue, and delivery or pickup.</p></li>
              <li className="home-step border-b border-border py-ds-lg"><span aria-hidden="true" className="type-caption text-muted-foreground">03</span><h3 className="home-item-title type-heading">Request your quote.</h3><p className="type-body mt-ds-sm text-muted-foreground">Send for review. A quote doesn’t reserve stock.</p></li>
            </ol>
            <Link to="/rentals#rental-collection" className="ds-button ds-button-primary mt-ds-xl w-full sm:w-auto">Browse rentals <ArrowUpRight size={17} aria-hidden="true" /></Link>
          </div>
          <div id="home-design-process" role="tabpanel" aria-labelledby="home-design-tab" tabIndex={0} hidden={path !== "design"} className="ds-tab-panel home-process-panel">
            <ol className="list-none">
              <li className="home-step border-b border-border py-ds-lg"><span aria-hidden="true" className="type-caption text-muted-foreground">01</span><h3 className="home-item-title type-heading">Share your vision.</h3><p className="type-body mt-ds-sm text-muted-foreground">Bring your date, venue, and inspiration.</p></li>
              <li className="home-step border-b border-border py-ds-lg"><span aria-hidden="true" className="type-caption text-muted-foreground">02</span><h3 className="home-item-title type-heading">Explore the details.</h3><p className="type-body mt-ds-sm text-muted-foreground">Shape the flowers, palette, and styling together.</p></li>
              <li className="home-step border-b border-border py-ds-lg"><span aria-hidden="true" className="type-caption text-muted-foreground">03</span><h3 className="home-item-title type-heading">Make a plan.</h3><p className="type-body mt-ds-sm text-muted-foreground">Agree on the proposal, terms, and required payment.</p></li>
            </ol>
            <Link to="/contact#inquiry" className="ds-button ds-button-primary mt-ds-xl w-full sm:w-auto">Start your inquiry <ArrowUpRight size={17} aria-hidden="true" /></Link>
          </div>
        </div>
      </div>
    </div>
  </section>;
}
