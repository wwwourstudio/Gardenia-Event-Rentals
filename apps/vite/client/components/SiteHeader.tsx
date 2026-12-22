import { useEffect, useRef, useState } from "react";
import { lockPageScroll } from "../lib/page-scroll-lock";
import { Link, NavLink, useLocation, useNavigate, useNavigationType, useSearchParams } from "react-router-dom";
import { ChevronDown, Menu, Search, ShoppingBag, UserRound, X } from "lucide-react";
import { useStickyHeader } from "../lib/use-sticky-header";
import { useCustomerAuth } from "../lib/customer-auth";
import { useCompass } from "./compass/CompassProvider";
import { AccountLightbox, type AccountMode } from "./account/AccountLightbox";
import { AccountMenu } from "./account/AccountMenu";
import { ExploreMenuContent } from "./ExploreMenuContent";
import { PublicSearch } from "./PublicSearch";
import { BrandLogo } from "./BrandLogo";
import "./site-navigation.css";

export function SiteHeader({ count = 0, onBag }: { count?: number; onBag?: () => void }) {
  const header = useStickyHeader();
  const [open, setOpen] = useState(false);
  const [accountMode, setAccountMode] = useState<AccountMode | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [scrollHidden, setScrollHidden] = useState(false);
  const { account, initializing, ready, connectionError, signInError, googleReturn, clearGoogleReturn } = useCustomerAuth();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { launch } = useCompass();
  const dialog = useRef<HTMLDialogElement>(null);
  const closeMenuButton = useRef<HTMLButtonElement>(null);
  const trigger = useRef<HTMLElement | null>(null);
  const location = useLocation();
  const { pathname, key: locationKey } = location;
  const navigationType = useNavigationType();
  const navClass = "type-label inline-flex min-h-12 items-center border-b border-transparent text-foreground hover:border-foreground aria-[current=page]:border-foreground";
  useEffect(() => { setOpen(false); setSearchOpen(false); setScrollHidden(false); }, [locationKey]);
  useEffect(() => {
    let lastY = Math.max(window.scrollY, 0);
    let frame = 0;
    const threshold = 8;
    const update = () => {
      frame = 0;
      const currentY = Math.max(window.scrollY, 0);
      const headerHeight = header.current?.getBoundingClientRect().height ?? 96;
      if (currentY <= Math.max(headerHeight * 0.6, 64)) {
        setScrollHidden(false);
        lastY = currentY;
        return;
      }
      const delta = currentY - lastY;
      if (Math.abs(delta) < threshold) return;
      if (delta > 0 && currentY > headerHeight) setScrollHidden(true);
      else if (delta < 0) setScrollHidden(false);
      lastY = currentY;
    };
    const onScroll = () => { if (!frame) frame = window.requestAnimationFrame(update); };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [header]);
  const headerHidden = scrollHidden && !open && !searchOpen && !accountMode;
  // Account links consume their own query with REPLACE. Do not immediately
  // close that newly opened dialog, but do release it on browser Back/Forward.
  useEffect(() => { setAccountMode(null); }, [pathname]);
  useEffect(() => { if (navigationType === "POP") setAccountMode(null); }, [locationKey, navigationType]);
  useEffect(() => {
    const mode = searchParams.get("account");
    if (mode !== "login" && mode !== "signup") return;
    setAccountMode(mode);
    const next = new URLSearchParams(searchParams);
    next.delete("account");
    navigate({ pathname, search: next.toString(), hash: location.hash }, { replace: true, preventScrollReset: true, state: location.state });
  }, [searchParams, navigate, pathname, location.hash, location.state]);
  useEffect(() => {
    if (!googleReturn && !signInError) return;
    setAccountMode("login");
    if (googleReturn) clearGoogleReturn();
  }, [googleReturn, signInError]);
  useEffect(() => {
    const shortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k" && !document.querySelector("dialog[open]")) { event.preventDefault(); setSearchOpen(true); }
    };
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, []);
  useEffect(() => {
    if (!open || !dialog.current) return;
    const element = dialog.current;
    if (!element.open) element.showModal();
    const releaseScroll = lockPageScroll();
    // React autoFocus runs on mount, even inside a closed dialog. Only move
    // focus after the visitor opens the menu in this document.
    if (navigator.userActivation?.hasBeenActive !== false) closeMenuButton.current?.focus({ preventScroll: true });
    return () => {
      element.close();
      releaseScroll();
      // A breakpoint change can hide the original trigger while Explore is
      // open. Return focus to the visible Menu/Explore control instead.
      const returnTarget = trigger.current?.getClientRects().length ? trigger.current :
        Array.from(header.current?.querySelectorAll<HTMLButtonElement>('button[aria-controls="gardenia-navigation-dialog"]') ?? []).find(button => button.getClientRects().length > 0);
      returnTarget?.focus({ preventScroll: true });
    };
  }, [open]);
  const openMenu = (element: HTMLButtonElement) => {
    trigger.current = element;
    setOpen(true);
  };
  // Close the native drawer and restore its trigger before another modal takes
  // focus or locks scrolling. This also gives the next modal a stable return target.
  const leaveMenu = (action: () => void) => { setOpen(false); window.setTimeout(action, 0); };
  const openAccount = (mode: AccountMode) => leaveMenu(() => setAccountMode(mode));
  return <header ref={header} data-scroll-hidden={headerHidden ? "true" : "false"} className="gardenia-navigation scroll-aware-header sticky top-0 z-30 border-b border-border bg-background/70 text-foreground backdrop-blur-xl backdrop-saturate-150">
    <div className="navigation-topbar bg-primary text-primary-foreground">
      <div className="navigation-topbar-shell editorial-shell flex items-center justify-between gap-ds-md">
        <p className="type-caption min-w-0 text-primary-foreground"><span className="hidden sm:inline">Floral design · Event styling · Rentals</span><span className="sm:hidden">Dallas, Texas</span></p>
        <nav aria-label="Explore and account" className="flex shrink-0 items-center gap-ds-md">
          <button type="button" onClick={event => openMenu(event.currentTarget)} aria-haspopup="dialog" aria-expanded={open} aria-controls="gardenia-navigation-dialog" className="navigation-desktop ds-menu-trigger type-label min-h-11 items-center gap-ds-sm px-ds-md text-primary-foreground hover:bg-primary-foreground/10 aria-expanded:bg-primary-foreground/10"><Menu size={16} strokeWidth={1.5} aria-hidden="true" />Explore<ChevronDown size={13} aria-hidden="true" /></button>
          <div className="navigation-desktop border-l border-primary-foreground/30 pl-ds-lg"><AccountMenu onOpenAccount={setAccountMode} /></div>
          <button type="button" onClick={() => setAccountMode("login")} aria-haspopup="dialog" className="navigation-mobile type-caption inline-flex min-h-11 items-center gap-ds-sm text-primary-foreground hover:underline hover:underline-offset-4"><UserRound size={15} strokeWidth={1.5} aria-hidden="true" /><span>{initializing ? "Checking account…" : connectionError || !ready ? "Account status" : account ? "My account" : "Log in / Sign up"}</span></button>
        </nav>
      </div>
    </div>
    <div className="navigation-shell editorial-shell grid items-center gap-ds-xs py-ds-sm sm:gap-ds-lg">
      <div className="flex min-w-0 items-center gap-ds-sm sm:gap-ds-md">
        <button type="button" onClick={() => setSearchOpen(true)} aria-label="Search Gardenia" aria-haspopup="dialog" aria-controls="gardenia-search" aria-expanded={searchOpen} className="hidden size-11 shrink-0 items-center justify-center text-foreground hover:bg-secondary aria-expanded:bg-secondary sm:-ml-3 sm:flex"><Search size={20} strokeWidth={1.3} aria-hidden="true" /></button>
        <button type="button" onClick={event => openMenu(event.currentTarget)} aria-haspopup="dialog" aria-expanded={open} aria-controls="gardenia-navigation-dialog" className="navigation-menu-trigger type-label inline-flex min-h-12 shrink-0 items-center gap-ds-sm text-foreground hover:bg-secondary aria-expanded:bg-secondary"><Menu size={20} strokeWidth={1.3} aria-hidden="true" /><span>Menu</span></button>
        <nav aria-label="Main Gardenia pages" className="navigation-desktop items-center gap-ds-lg">
          <NavLink end to="/" className={navClass}>Home</NavLink>
          <NavLink to="/about" className={navClass}>About</NavLink>
          <NavLink to="/services" className={navClass}>Services</NavLink>
          <NavLink to="/rentals" className={navClass}>Rentals</NavLink>
        </nav>
      </div>
      <Link to="/" aria-label="Gardenia Event Decor home" aria-current={pathname === "/" ? "page" : undefined} className="navigation-brand mx-auto block w-full"><BrandLogo transparent className="h-auto w-full object-contain" /></Link>
      <div className="flex min-w-0 items-center justify-end gap-ds-xs sm:gap-ds-md">
        <nav aria-label="Inspiration and contact" className="navigation-desktop mr-ds-sm items-center gap-ds-lg">
          <NavLink to="/inspiration" className={navClass}>Atelier</NavLink>
          <NavLink to="/gallery" className={navClass}>Galleries</NavLink>
          <NavLink to="/journal" className={navClass}>Journal</NavLink>
          <NavLink to="/contact" className={navClass}>Contact</NavLink>
        </nav>
        <button type="button" onClick={onBag} aria-label={`Open rental quote, ${count} pieces`} title="Rental quote" aria-haspopup="dialog" className="navigation-quote relative inline-flex size-11 shrink-0 items-center justify-center text-foreground hover:bg-secondary sm:-mr-3"><ShoppingBag size={20} strokeWidth={1.3} aria-hidden="true" />{count > 0 && <span aria-hidden="true" className="absolute right-1 top-1 inline-flex min-h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-medium leading-none text-primary-foreground tabular-nums">{count}</span>}</button>
      </div>
    </div>
    <dialog ref={dialog} id="gardenia-navigation-dialog" aria-labelledby="gardenia-navigation-title" onCancel={event => { event.preventDefault(); setOpen(false); }} onClose={() => setOpen(false)} onClick={event => {
      if (event.target !== event.currentTarget) return;
      const rect = event.currentTarget.getBoundingClientRect();
      if (event.clientX > rect.right || event.clientX < rect.left || event.clientY > rect.bottom || event.clientY < rect.top) setOpen(false);
    }} className="navigation-dialog w-full max-w-6xl border border-border bg-background p-0 text-foreground">
      <header className="explore-heading flex shrink-0 items-center justify-between gap-ds-sm border-b border-border px-ds-lg py-ds-md">
        <h2 id="gardenia-navigation-title" className="type-heading">Explore</h2>
        <div className="flex shrink-0 items-center gap-ds-sm">
          <button type="button" onClick={() => leaveMenu(() => setSearchOpen(true))} aria-label="Search Gardenia" aria-haspopup="dialog" aria-controls="gardenia-search" className="ds-button ds-button-secondary min-h-12 gap-ds-sm"><Search size={18} strokeWidth={1.3} aria-hidden="true" /><span className="hidden sm:inline">Search</span></button>
          <button ref={closeMenuButton} type="button" onClick={() => setOpen(false)} className="type-label inline-flex min-h-12 min-w-12 shrink-0 items-center justify-center gap-ds-sm px-ds-sm hover:bg-secondary"><span className="hidden sm:inline">Close</span><X size={20} strokeWidth={1.3} aria-hidden="true" /><span className="sr-only sm:hidden">Close Explore menu</span></button>
        </div>
      </header>
      <div data-modal-body>
        {open && <ExploreMenuContent onNavigate={() => setOpen(false)} onOpenAccount={openAccount} onCompass={() => leaveMenu(() => launch())} />}
      </div>
    </dialog>
    <PublicSearch open={searchOpen} onClose={() => setSearchOpen(false)} />
    {accountMode && <AccountLightbox initialMode={accountMode} onClose={() => setAccountMode(null)} />}
  </header>;
}
