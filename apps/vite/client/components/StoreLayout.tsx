import { Link, useLocation } from "react-router-dom";
import { ChevronDown, Info, X } from "lucide-react";
import { useRentals } from "../lib/rental-store";
import { useMobileViewport } from "../lib/use-mobile-viewport";
import { SiteHeader } from "./SiteHeader";
import { SiteFooter } from "./SiteFooter";
import { RentalBag } from "./RentalBag";
import { PageTransition } from "./PageTransition";
import { PublicPageBoundary } from "./PublicPageBoundary";
import { PublicPageState } from "./PublicPageState";
import { PublicDepth } from "./motion/PublicDepth";
import { VisitorConsent } from "./VisitorConsent";
import { CustomerAuthProvider } from "../lib/customer-auth";
import { CompassBar } from "./compass/CompassBar";
import { CuratedChapter } from "./CuratedChapter";
import { usePublicWebsite } from "../lib/public-website";
import "./luxury.css";
import "./rental-premium.css";
import "./public-consistency.css";
import "./quote-mobile.css";
import "./quote-accessibility.css";
import "./public-experience.css";

export function StoreLayout() {
  return <CustomerAuthProvider><StoreContent /></CustomerAuthProvider>;
}

function StoreContent() {
  const { cart, setBagOpen, notice, setNotice } = useRentals();
  const { pathname: routePath, key: locationKey } = useLocation();
  const pathname = routePath.replace(/\/+$/, "") || "/";
  const journalIndex = pathname === "/journal" || pathname === "/blog";
  const journalPage = journalIndex || pathname.startsWith("/journal/") || pathname.startsWith("/blog/") || pathname.startsWith("/post/");
  const site = usePublicWebsite();
  const { keyboardOpen } = useMobileViewport();
  return <div id="gardenia-top" tabIndex={-1} data-public-layout="fluid" data-public-path={pathname} data-keyboard-open={keyboardOpen} data-quote-dock={pathname === "/rentals" && cart.length > 0} data-booking={pathname.startsWith("/rentals/") || pathname === "/quote" || pathname === "/checkout"} className="gardenia-site font-body focus:outline-none data-[booking=true]:pb-ds-3xl lg:data-[booking=true]:pb-0 data-[quote-dock=true]:pb-ds-3xl 2xl:data-[quote-dock=true]:pb-0">
    <a href="#page-content" className="type-label sr-only z-50 bg-primary px-ds-lg py-ds-md text-primary-foreground focus:not-sr-only focus:fixed focus:left-ds-md focus:top-ds-md">Skip to content</a>
    <SiteHeader count={cart.reduce((sum, line) => sum + line.quantity, 0)} onBag={() => setBagOpen(true)} />
    <CompassBar />
    <VisitorConsent />
    {site.error && !journalIndex && <aside className="border-b border-border bg-secondary"><div className="editorial-shell flex flex-wrap items-center justify-between gap-ds-md py-ds-md"><p role="status" className="type-body max-w-3xl text-muted-foreground">Website updates couldn’t be loaded. Showing the last available content; contact the studio to confirm current details.</p><button type="button" disabled={site.loading} onClick={site.retry} className="ds-button ds-button-secondary">Retry website updates</button></div></aside>}
    {site.content && (pathname.startsWith("/rentals/") || pathname === "/quote" || pathname === "/checkout") && <aside aria-label="Rental quote guidance" className="border-b border-border bg-secondary">
      <div className="editorial-shell flex flex-col items-start justify-between gap-ds-sm py-ds-md md:flex-row md:items-center md:gap-ds-xl">
        <div className="flex min-w-0 items-start gap-ds-md"><Info size={18} className="mt-ds-xs shrink-0 text-muted-foreground" aria-hidden="true" /><p className="type-body max-w-prose text-muted-foreground">Inventory is a snapshot, not a live stock check. A quote request reserves nothing; Gardenia confirms the details.</p></div>
        <Link to="/rentals#rental-process" className="type-label inline-flex min-h-11 shrink-0 items-center underline underline-offset-4">How rental requests work</Link>
      </div>
    </aside>}
    <div id="page-content" tabIndex={-1}><PublicPageBoundary resetKey={locationKey}>{site.loading && !site.useLocalContent && !journalIndex ? <main aria-busy="true" className="min-h-screen bg-background text-foreground"><PublicPageState loading eyebrow="GARDENIA / THE DETAILS" title="A moment to gather." description="Loading the latest website content…" /></main> : <PageTransition />}</PublicPageBoundary></div>
    {!['/inspiration', '/checkout', '/quote', '/request-quote'].includes(pathname) && !pathname.startsWith('/rentals/') && <details key={pathname} className="public-curation group border-t border-border bg-background">
      <summary className="editorial-shell type-label flex min-h-12 cursor-pointer list-none items-center justify-between gap-ds-md py-ds-lg text-muted-foreground hover:text-foreground"><span>{journalPage ? "Gallery preferences" : "More inspiration & photo preferences"}</span><ChevronDown size={16} className="shrink-0 group-open:rotate-180" aria-hidden="true" /></summary>
      <CuratedChapter />
    </details>}
    {/* Render the same homepage footer exactly once on every public route. */}
    <SiteFooter />
    <PublicDepth />
    <RentalBag />
    {notice && <div role="status" aria-atomic="true" className="fixed bottom-ds-3xl left-1/2 z-50 mb-ds-lg flex w-[90%] max-w-lg -translate-x-1/2 items-center gap-ds-md border border-border bg-background pl-ds-lg pr-ds-sm py-ds-sm lg:bottom-0"><Info size={18} className="shrink-0" aria-hidden="true" /><p className="type-caption flex-1">{notice}</p><button type="button" aria-label="Dismiss notification" onClick={() => setNotice("")} className="flex size-11 shrink-0 items-center justify-center"><X size={18} strokeWidth={1.2} aria-hidden="true" /></button></div>}
  </div>;
}
