import { Link, NavLink } from "react-router-dom";
import { ArrowUp, ArrowUpRight, Facebook, Instagram, Mail, Phone } from "lucide-react";
import { BrandLogo } from "./BrandLogo";

// The homepage footer is the single public footer, with no route variants.
// Closing invitations remain in page content rather than duplicating them here.
export function SiteFooter() {
  return <footer aria-label="Gardenia site footer" className="site-footer public-inverse border-t border-primary bg-primary text-primary-foreground">
    <div className="editorial-shell">
      <div className="footer-layout grid grid-cols-2 items-start gap-x-ds-md gap-y-ds-lg py-ds-lg md:grid-cols-3 md:gap-x-ds-xl md:gap-y-ds-2xl md:py-ds-2xl xl:grid-cols-12 xl:gap-x-ds-2xl xl:py-[calc(var(--ds-space-xl)*2)]">
        <div className="col-span-2 flex min-w-0 flex-col items-center gap-ds-md border-b border-primary-foreground/20 pb-ds-lg md:col-span-3 md:flex-row md:justify-between md:gap-ds-xl md:pb-ds-xl xl:col-span-3 xl:flex-col xl:items-start xl:justify-start xl:border-b-0 xl:pb-0">
          <Link to="/" aria-label="Gardenia home" className="inline-flex w-[55%] max-w-full shrink-0 items-center md:w-[24%] xl:w-[80%]">
            <BrandLogo white className="h-auto w-full object-contain" />
          </Link>
          <div className="w-full min-w-0 max-md:max-w-xs md:w-auto xl:w-full">
            <Link to="/request-quote" className="footer-inquiry ds-button ds-button-secondary min-h-12 w-full justify-center gap-ds-md border-primary-foreground px-ds-md py-ds-sm text-primary-foreground md:w-auto md:justify-between md:py-ds-md xl:w-full">
              Start a design inquiry <ArrowUpRight size={18} strokeWidth={1.3} className="shrink-0" aria-hidden="true" />
            </Link>
            <p className="type-caption mt-ds-sm max-w-xs text-primary-foreground/75 max-md:mx-auto max-md:text-center md:mt-ds-md">Share your date, venue, and ideas.</p>
          </div>
        </div>

        <div className="col-span-2 min-w-0 xl:col-span-5">
        <div className="col-span-2 grid grid-cols-2 items-start gap-ds-md md:gap-ds-xl xl:gap-ds-2xl">
        <nav aria-labelledby="footer-explore" className="min-w-0">
          <h2 id="footer-explore" className="footer-heading public-card-title type-heading mb-ds-sm text-primary-foreground max-md:text-center md:mb-ds-md">Explore Gardenia</h2>
          <ul>
            <li><NavLink to="/" end className="type-body flex min-h-11 items-center py-ds-sm text-primary-foreground/80 underline-offset-4 hover:text-primary-foreground hover:underline max-md:justify-center max-md:text-center md:min-h-12 aria-[current=page]:text-primary-foreground aria-[current=page]:underline">Home</NavLink></li>
            <li><NavLink to="/about" className="type-body flex min-h-11 items-center py-ds-sm text-primary-foreground/80 underline-offset-4 hover:text-primary-foreground hover:underline max-md:justify-center max-md:text-center md:min-h-12 aria-[current=page]:text-primary-foreground aria-[current=page]:underline">Our story</NavLink></li>
            <li><NavLink to="/services" className="type-body flex min-h-11 items-center py-ds-sm text-primary-foreground/80 underline-offset-4 hover:text-primary-foreground hover:underline max-md:justify-center max-md:text-center md:min-h-12 aria-[current=page]:text-primary-foreground aria-[current=page]:underline">Services</NavLink></li>
            <li><NavLink to="/gallery" className="type-body flex min-h-11 items-center py-ds-sm text-primary-foreground/80 underline-offset-4 hover:text-primary-foreground hover:underline max-md:justify-center max-md:text-center md:min-h-12 aria-[current=page]:text-primary-foreground aria-[current=page]:underline">Galleries</NavLink></li>
            <li><NavLink to="/journal" className="type-body flex min-h-11 items-center py-ds-sm text-primary-foreground/80 underline-offset-4 hover:text-primary-foreground hover:underline max-md:justify-center max-md:text-center md:min-h-12 aria-[current=page]:text-primary-foreground aria-[current=page]:underline">Journal</NavLink></li>
            <li><NavLink to="/custom-pieces" className="type-body flex min-h-11 items-center py-ds-sm text-primary-foreground/80 underline-offset-4 hover:text-primary-foreground hover:underline max-md:justify-center max-md:text-center md:min-h-12 aria-[current=page]:text-primary-foreground aria-[current=page]:underline">Custom pieces</NavLink></li>
          </ul>
        </nav>

        <nav aria-labelledby="footer-planning" className="min-w-0">
          <h2 id="footer-planning" className="footer-heading public-card-title type-heading mb-ds-sm text-primary-foreground max-md:text-center md:mb-ds-md">Your celebration</h2>
          <ul>
            <li><NavLink to="/rentals#rental-collection" className="type-body flex min-h-11 items-center py-ds-sm text-primary-foreground/80 underline-offset-4 hover:text-primary-foreground hover:underline max-md:justify-center max-md:text-center md:min-h-12 aria-[current=page]:text-primary-foreground aria-[current=page]:underline">Rental collection</NavLink></li>
            <li><NavLink to="/inspiration" className="type-body flex min-h-11 items-center py-ds-sm text-primary-foreground/80 underline-offset-4 hover:text-primary-foreground hover:underline max-md:justify-center max-md:text-center md:min-h-12 aria-[current=page]:text-primary-foreground aria-[current=page]:underline">Atelier / Inspiration</NavLink></li>
            <li><NavLink to="/planner" className="type-body flex min-h-11 items-center py-ds-sm text-primary-foreground/80 underline-offset-4 hover:text-primary-foreground hover:underline max-md:justify-center max-md:text-center md:min-h-12 aria-[current=page]:text-primary-foreground aria-[current=page]:underline">Planning tools</NavLink></li>
            <li><NavLink to="/quote" className="type-body flex min-h-11 items-center py-ds-sm text-primary-foreground/80 underline-offset-4 hover:text-primary-foreground hover:underline max-md:justify-center max-md:text-center md:min-h-12 aria-[current=page]:text-primary-foreground aria-[current=page]:underline">Your rental quote</NavLink></li>
            <li><Link to="/services#our-process" className="type-body flex min-h-11 items-center py-ds-sm text-primary-foreground/80 underline-offset-4 hover:text-primary-foreground hover:underline max-md:justify-center max-md:text-center md:min-h-12">How it works</Link></li>
            <li><NavLink to="/contact" className="type-body flex min-h-11 items-center py-ds-sm text-primary-foreground/80 underline-offset-4 hover:text-primary-foreground hover:underline max-md:justify-center max-md:text-center md:min-h-12 aria-[current=page]:text-primary-foreground aria-[current=page]:underline">Contact us</NavLink></li>
          </ul>
        </nav>

        </div>
        </div>
        <section aria-labelledby="footer-contact" className="col-span-2 min-w-0 border-t border-primary-foreground/20 pt-ds-lg md:col-span-1 md:border-t-0 md:pt-0 xl:col-span-4 xl:border-l xl:pl-ds-xl">
          <h2 id="footer-contact" className="footer-heading public-card-title type-heading mb-ds-sm text-primary-foreground max-md:text-center md:mb-ds-md">Contact the studio</h2>
          <a href="mailto:gardeniaeventdecor@gmail.com" className="flex min-h-11 items-start gap-ds-sm py-ds-sm text-primary-foreground/90 underline-offset-4 hover:text-primary-foreground hover:underline max-md:justify-center md:min-h-12">
            <Mail size={18} strokeWidth={1.3} className="mt-ds-xs shrink-0" aria-hidden="true" />
            <span className="type-body min-w-0 wrap-anywhere max-md:text-center">gardeniaeventdecor@gmail.com</span>
          </a>
          <a href="tel:+14699955226" className="flex min-h-11 items-center gap-ds-sm py-ds-sm text-primary-foreground/90 underline-offset-4 hover:text-primary-foreground hover:underline max-md:justify-center md:min-h-12">
            <Phone size={18} strokeWidth={1.3} className="shrink-0" aria-hidden="true" />
            <span className="type-body">(469) 995-5226</span>
          </a>
          <h3 className="footer-heading public-card-title type-heading mb-ds-sm mt-ds-md text-primary-foreground max-md:text-center md:mt-ds-xl">Visit Gardenia</h3>
          <address className="type-body not-italic text-primary-foreground/90 max-md:text-center">2474 Manana Dr.<br />Dallas, TX 75220</address>
          <p className="type-caption mt-ds-sm max-w-xs text-primary-foreground/75 max-md:mx-auto max-md:text-center md:mt-ds-md">Please call or email before visiting.</p>
        </section>
      </div>

      <div className="flex flex-col items-center justify-between gap-ds-sm border-y border-primary-foreground/20 py-ds-md md:items-start md:gap-ds-md md:py-ds-lg lg:flex-row lg:items-center lg:gap-ds-xl">
        <nav aria-labelledby="footer-social" className="flex min-w-0 flex-col items-center gap-ds-sm max-md:w-full max-md:max-w-xs md:flex-row md:flex-wrap md:gap-x-ds-xl">
          <h2 id="footer-social" className="footer-heading public-card-title type-heading text-primary-foreground max-md:text-center">Follow along</h2>
          <ul className="grid grid-cols-3 items-center gap-x-ds-sm max-md:w-full md:flex md:flex-wrap md:gap-x-ds-xl">
            <li><a href="https://www.instagram.com/gardeniaeventdecor/" target="_blank" rel="noopener noreferrer" className="type-caption inline-flex min-h-12 items-center gap-ds-sm text-primary-foreground/80 underline-offset-4 hover:text-primary-foreground hover:underline max-md:w-full max-md:flex-col max-md:justify-center max-md:gap-ds-xs max-md:py-ds-sm max-md:text-center"><Instagram size={16} strokeWidth={1.3} className="shrink-0" aria-hidden="true" />Instagram<ArrowUpRight size={14} className="shrink-0 max-md:hidden" aria-hidden="true" /><span className="sr-only"> (opens in a new tab)</span></a></li>
            <li><a href="https://www.facebook.com/gardeniaeventdecor" target="_blank" rel="noopener noreferrer" className="type-caption inline-flex min-h-12 items-center gap-ds-sm text-primary-foreground/80 underline-offset-4 hover:text-primary-foreground hover:underline max-md:w-full max-md:flex-col max-md:justify-center max-md:gap-ds-xs max-md:py-ds-sm max-md:text-center"><Facebook size={16} strokeWidth={1.3} className="shrink-0" aria-hidden="true" />Facebook<ArrowUpRight size={14} className="shrink-0 max-md:hidden" aria-hidden="true" /><span className="sr-only"> (opens in a new tab)</span></a></li>
            <li><a href="https://www.pinterest.com/gardeniaeventdecor/" target="_blank" rel="noopener noreferrer" className="type-caption inline-flex min-h-12 items-center gap-ds-sm text-primary-foreground/80 underline-offset-4 hover:text-primary-foreground hover:underline max-md:w-full max-md:flex-col max-md:justify-center max-md:gap-ds-xs max-md:py-ds-sm max-md:text-center"><svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.3} strokeLinecap="round" strokeLinejoin="round" className="shrink-0" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="9" /><path d="m8 20 4-9" /><path d="M10.7 14c.437 1.263 1.43 2 2.55 2C15.321 16 17 14.446 17 11.5 17 9.015 14.761 7 12 7s-5 2.015-5 4.5c0 1.462.6 2.435 1.5 3" /></svg>Pinterest<ArrowUpRight size={14} className="shrink-0 max-md:hidden" aria-hidden="true" /><span className="sr-only"> (opens in a new tab)</span></a></li>
          </ul>
        </nav>
        <a href="#gardenia-top" className="type-caption inline-flex min-h-11 shrink-0 items-center justify-center gap-ds-sm py-ds-sm text-primary-foreground/80 underline-offset-4 hover:text-primary-foreground hover:underline md:min-h-12 md:gap-ds-md">Back to top <ArrowUp size={18} strokeWidth={1.3} aria-hidden="true" /></a>
      </div>

      <div className="flex flex-col items-center gap-ds-xs py-ds-md md:flex-row md:flex-wrap md:justify-between md:gap-x-ds-xl md:gap-y-ds-md md:py-ds-lg">
        <p className="type-caption text-primary-foreground/75 max-md:max-w-xs max-md:text-center">{`© ${new Date().getFullYear()} Gardenia Event Decor. All rights reserved.`}</p>
        <nav aria-label="Footer utilities" className="flex flex-wrap items-center justify-center gap-x-ds-md md:justify-start md:gap-x-ds-xl">
          <button type="button" onClick={() => window.dispatchEvent(new Event("gardenia-privacy"))} className="type-caption min-h-11 py-ds-sm text-center text-primary-foreground/80 underline underline-offset-4 hover:text-primary-foreground md:min-h-12 md:text-left">Privacy & analytics choices</button>
          <Link to="/dashboard" className="type-caption inline-flex min-h-11 items-center justify-center gap-ds-sm py-ds-sm text-primary-foreground/80 underline-offset-4 hover:text-primary-foreground hover:underline md:min-h-12">Studio access <ArrowUpRight size={14} aria-hidden="true" /></Link>
        </nav>
      </div>
    </div>
  </footer>;
}