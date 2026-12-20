import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import { useStickyHeader } from "../lib/use-sticky-header";
import { WebsitePhoto } from "../lib/website-photography";

export function ServicesHero() {
  return <section aria-labelledby="services-title" className="public-hero editorial-shell">
    <div className="services-hero-layout grid items-center gap-ds-2xl lg:grid-cols-12">
      <div className="lg:col-span-6">
        <p className="type-label mb-ds-lg text-muted-foreground">GARDENIA / OUR SERVICES</p>
        <h1 id="services-title" className="public-hero-title type-display">Beautifully<br /><em>together.</em></h1>
        <p className="type-body mt-ds-lg max-w-lg text-pretty text-muted-foreground">Flowers, event styling and considered pieces. Choose a little help or bring the whole setting together.</p>
        <div className="services-hero-actions public-hero-actions mt-ds-xl">
          <a href="#service-menu" className="ds-button ds-button-primary luxury-action w-full whitespace-normal sm:w-auto">Explore our services <ArrowDown size={18} strokeWidth={1.3} aria-hidden="true" className="shrink-0" /></a>
          <Link to="/contact#inquiry" className="type-label inline-flex min-h-12 items-center justify-center gap-ds-md border-b border-foreground hover:text-muted-foreground">Start your inquiry <ArrowUpRight size={17} strokeWidth={1.3} aria-hidden="true" className="shrink-0" /></Link>
        </div>
        <a href="#find-your-fit" className="type-caption mt-ds-lg inline-flex min-h-11 items-center text-muted-foreground underline underline-offset-4 hover:text-foreground">Not sure? Find your starting point.</a>
      </div>

      <figure className="services-hero-figure lg:col-span-6">
        <div className="public-service-image aspect-[5/6] overflow-hidden bg-secondary sm:aspect-[4/3]">
          <WebsitePhoto slot="services.hero" width={1000} height={1200} sizes="(min-width: 1440px) 576px, (min-width: 1024px) 40vw, (min-width: 640px) 65vw, 100vw" fetchPriority="high" decoding="async" className="h-full w-full object-cover object-[50%_45%]" />
        </div>
        <figcaption className="type-caption mt-ds-md text-muted-foreground">A few details. An entirely different atmosphere.</figcaption>
      </figure>
    </div>
  </section>;
}

export function ServicesNavigation() {
  const [active, setActive] = useState("");
  const navigation = useStickyHeader<HTMLElement>("--services-menu-height");
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const menu = navigation.current;
      if (!menu) return;
      const firstSection = document.getElementById("floral-design");
      // Read the resolved CSS offset so the highlight and native hash targets
      // agree after header wrapping, text zoom, and short-viewport changes.
      const readingLine = firstSection ? parseFloat(getComputedStyle(firstSection).scrollMarginTop) || 0 : 0;
      let current = "";
      for (const id of ["floral-design", "event-design", "rental-service", "bespoke-service"]) {
        const bounds = document.getElementById(id)?.getBoundingClientRect();
        if (bounds && bounds.top <= readingLine + 1) current = id;
      }
      const lastSection = document.getElementById("bespoke-service")?.getBoundingClientRect();
      setActive(lastSection && lastSection.bottom <= readingLine ? "" : current);
    };
    const schedule = () => { if (!frame) frame = window.requestAnimationFrame(update); };
    const observer = new ResizeObserver(schedule);
    if (navigation.current) observer.observe(navigation.current);
    const header = document.querySelector(".gardenia-navigation");
    if (header) observer.observe(header);
    document.querySelectorAll(".services-editorial section").forEach(section => observer.observe(section));
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    schedule();
    return () => {
      window.cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);

  return <nav ref={navigation} id="service-menu" tabIndex={-1} aria-label="On this page: services" className="services-navigation relative z-20 border-y border-border bg-background lg:sticky">
    <div className="services-menu-links editorial-shell grid grid-cols-2 lg:grid-cols-4">
      <a href="#floral-design" aria-current={active === "floral-design" ? "location" : undefined} className="type-label flex min-h-16 items-center gap-ds-md border-b border-border py-ds-md pr-ds-md text-muted-foreground hover:text-foreground aria-[current=location]:text-foreground lg:border-b-0 lg:border-r lg:pr-ds-xl"><span className="type-caption" aria-hidden="true">01</span><span>Floral design</span><ArrowDown size={16} strokeWidth={1.2} className="ml-auto shrink-0" aria-hidden="true" /></a>
      <a href="#event-design" aria-current={active === "event-design" ? "location" : undefined} className="type-label flex min-h-16 items-center gap-ds-md border-b border-border py-ds-md pl-ds-md text-muted-foreground hover:text-foreground aria-[current=location]:text-foreground lg:border-b-0 lg:border-r lg:px-ds-xl"><span className="type-caption" aria-hidden="true">02</span><span>Event styling</span><ArrowDown size={16} strokeWidth={1.2} className="ml-auto shrink-0" aria-hidden="true" /></a>
      <a href="#rental-service" aria-current={active === "rental-service" ? "location" : undefined} className="type-label flex min-h-16 items-center gap-ds-md py-ds-md pr-ds-md text-muted-foreground hover:text-foreground aria-[current=location]:text-foreground lg:border-r lg:px-ds-xl"><span className="type-caption" aria-hidden="true">03</span><span>Curated rentals</span><ArrowDown size={16} strokeWidth={1.2} className="ml-auto shrink-0" aria-hidden="true" /></a>
      <a href="#bespoke-service" aria-current={active === "bespoke-service" ? "location" : undefined} className="type-label flex min-h-16 items-center gap-ds-md py-ds-md pl-ds-md text-muted-foreground hover:text-foreground aria-[current=location]:text-foreground lg:pl-ds-xl"><span className="type-caption" aria-hidden="true">04</span><span>Custom creations</span><ArrowDown size={16} strokeWidth={1.2} className="ml-auto shrink-0" aria-hidden="true" /></a>
    </div>
  </nav>;
}

export function ServiceDesignDetails() {
  return <>
    <section id="floral-design" tabIndex={-1} aria-labelledby="floral-design-title" className="services-section services-anchor editorial-shell py-ds-2xl lg:py-ds-3xl">
      <div className="grid items-center gap-ds-2xl lg:grid-cols-12">
        <figure className="order-2 lg:order-1 lg:col-span-5">
          <div className="services-floral-image aspect-[4/5] overflow-hidden bg-secondary">
            <WebsitePhoto slot="services.bouquet" width={800} height={1000} sizes="(min-width: 1536px) 576px, (min-width: 1024px) 40vw, 100vw" loading="lazy" decoding="async" className="h-full w-full object-cover object-center" />
          </div>
          <figcaption className="type-caption mt-ds-md text-muted-foreground">Color, texture and a little romance.</figcaption>
        </figure>
        <div className="order-1 lg:order-2 lg:col-span-6 lg:col-start-7">
          <p className="type-label mb-ds-lg text-muted-foreground">01 / FLORAL DESIGN</p>
          <h2 id="floral-design-title" className="type-heading">Say it<br /><em>with flowers.</em></h2>
          <p className="type-body mt-ds-lg max-w-lg text-pretty text-muted-foreground">Bouquets, ceremony flowers and centerpieces, considered together in your colors and style.</p>
          <ul className="mt-ds-xl border-t border-border">
            <li className="type-body border-b border-border py-ds-md text-muted-foreground">Bouquets & personal flowers</li>
            <li className="type-body border-b border-border py-ds-md text-muted-foreground">Ceremony flowers & installations</li>
            <li className="type-body border-b border-border py-ds-md text-muted-foreground">Reception centerpieces</li>
          </ul>
          <Link to="/contact?service=floral#inquiry" className="type-label mt-ds-xl inline-flex min-h-12 items-center gap-ds-xl border-b border-foreground hover:text-muted-foreground">Let’s talk flowers <ArrowUpRight size={19} strokeWidth={1.2} aria-hidden="true" /></Link>
          <p className="type-body mt-ds-md text-muted-foreground">On its own or with event styling.</p>
        </div>
      </div>
    </section>

    <section id="event-design" tabIndex={-1} aria-labelledby="event-design-title" className="services-section services-anchor services-dark bg-primary py-ds-2xl lg:py-ds-3xl">
      <div className="editorial-shell">
        <div className="grid items-end gap-ds-xl lg:grid-cols-12">
          <div className="lg:col-span-8">
            <p className="type-label mb-ds-lg text-primary-foreground/80">02 / EVENT DESIGN & STYLING</p>
            <h2 id="event-design-title" className="services-statement-title type-heading text-primary-foreground">Set for<br /><em>celebration.</em></h2>
          </div>
          <div className="lg:col-span-4 lg:pb-ds-sm">
            <p className="type-body max-w-md text-pretty text-primary-foreground/90">A cohesive setting, from ceremony to reception. We bring flowers, décor and finishing details into one thoughtful direction.</p>
            <Link to="/contact?service=design#inquiry" className="type-label mt-ds-lg inline-flex min-h-12 items-center gap-ds-xl border-b border-primary-foreground/60 text-primary-foreground hover:text-primary-foreground/75">Let’s set the scene <ArrowUpRight size={19} strokeWidth={1.2} aria-hidden="true" /></Link>
          </div>
        </div>
        <div className="services-styling-mosaic mt-ds-2xl grid items-end gap-ds-lg md:grid-cols-12 lg:gap-ds-xl">
          <figure className="md:col-span-9">
            <div className="aspect-[3/2] overflow-hidden bg-primary-foreground/10 lg:aspect-[16/9]">
              <WebsitePhoto slot="services.ceremony" width={1400} height={788} sizes="(min-width: 1536px) 960px, (min-width: 768px) 70vw, 100vw" loading="lazy" decoding="async" className="h-full w-full object-cover" />
            </div>
            <figcaption className="type-caption mt-ds-md text-primary-foreground/80">From the first impression to the final detail.</figcaption>
          </figure>
          <figure className="services-styling-detail w-1/2 justify-self-end md:col-span-3 md:w-full md:pb-ds-2xl">
            <div className="aspect-[4/5] overflow-hidden bg-primary-foreground/10">
              <WebsitePhoto slot="services.tableDetail" width={450} height={563} loading="lazy" decoding="async" className="h-full w-full object-cover" />
            </div>
            <figcaption className="type-caption mt-ds-md text-primary-foreground/80">The smaller moments, too.</figcaption>
          </figure>
        </div>
      </div>
    </section>
  </>;
}
