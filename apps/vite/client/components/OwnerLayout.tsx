import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowUpRight, BrainCircuit, ChevronRight, HardDrive, LockKeyhole, Menu, Search } from "lucide-react";
import { useStudio } from "../lib/studio-store";
import { useQuoteRequests } from "../lib/quote-requests";
import { adminNavigation } from "../lib/admin-navigation";
import { AdminWorkspaceProvider, useAdminWorkspace } from "../lib/admin-workspace";
import { PageTransition } from "./PageTransition";
import { AdminOnboarding } from "./dashboard/AdminOnboarding";
import { WorkspaceSearch } from "./dashboard/WorkspaceSearch";
import { OperationsProvider, useOperations } from "../lib/operations-context";
import { useStickyHeader } from "../lib/use-sticky-header";
import { useMobileViewport } from "../lib/use-mobile-viewport";
import { OperationReview } from "./dashboard/OperationReview";
import { WorkspaceIntelligenceBar } from "./dashboard/WorkspaceIntelligenceBar";
import { ModelRequestDialog } from "./dashboard/ModelRequestDialog";
import { MobileWorkspaceNavigation } from "./dashboard/MobileWorkspaceNavigation";
import { useWorkspaceRecents } from "../lib/workspace-recents";
import { OwnerSidebar } from "./dashboard/OwnerSidebar";
import { WorkspaceConnectionState } from "./dashboard/WorkspaceConnectionState";
import { StudioWebsiteStatus } from "./dashboard/StudioWebsiteStatus";
import { StudioPageBoundary } from "./dashboard/StudioPageBoundary";
import "./dashboard/workspace.css";
import "./dashboard/owner-polish.css";

const publicPreviews: Record<string, { to: string; label: string }> = {
  "/dashboard/products": { to: "/rentals?studioPreview=1", label: "Preview rentals" },
  "/dashboard/categories": { to: "/rentals?studioPreview=1", label: "Preview rentals" },
  "/dashboard/gallery": { to: "/gallery?studioPreview=1", label: "Preview galleries" },
  "/dashboard/journal": { to: "/journal?studioPreview=1", label: "Preview journal" },
  "/dashboard/intelligence": { to: "/inspiration?studioPreview=1", label: "Preview inspiration" },
  "/dashboard/atelier": { to: "/inspiration", label: "Open ATELIER" },
};

function OwnerWorkspace() {
  const location = useLocation();
  const pathname = location.pathname.replace(/\/+$/, "") || "/";
  const { search } = location;
  const studio = useStudio();
  const requests = useQuoteRequests();
  const { preferences, setOnboardingOpen } = useAdminWorkspace();
  const { inspect, setModelRequestOpen } = useOperations();
  const previousLocation = useRef(location.key);
  const offeredWelcome = useRef(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [showGuidance, setShowGuidance] = useState(false);
  const { recents, remember, clearRecents } = useWorkspaceRecents(pathname);
  const { keyboardOpen } = useMobileViewport();
  const toolbar = useStickyHeader<HTMLElement>("--owner-toolbar-height");
  const [collapsed, setCollapsed] = useState(() => { try { return localStorage.getItem("gardenia-sidebar-collapsed") === "true"; } catch { return false; } });
  const page = adminNavigation.find(item => item.to === pathname) ?? (pathname.includes("/journal/") ? { label: "Journal writer" } : { label: "Workspace" });
  const selectedGallery = pathname === "/dashboard/gallery" ? new URLSearchParams(search).get("gallery") : null;
  const preview = selectedGallery ? { to: `/gallery/${encodeURIComponent(selectedGallery)}?preview=1&studioPreview=1`, label: "Preview gallery" } : publicPreviews[pathname.startsWith("/dashboard/journal/") ? "/dashboard/journal" : pathname] ?? { to: "/?studioPreview=1", label: "Preview website" };
  // Authentication alone does not mean that records have synced.
  const syncStatus = !studio.cloud
    ? "Device-local workspace"
    : studio.authInitializing
      ? "Checking studio session…"
      : !studio.user
        ? "Cloud sync · Sign in"
        : studio.isOffline
          ? studio.pendingSyncCount > 0 ? `Offline · ${studio.pendingSyncCount} queued` : "Offline · Records may be stale"
          : studio.error
            ? "Cloud sync · Needs attention"
            : studio.loading
              ? "Loading cloud records…"
              : studio.pendingSyncCount > 0
                ? `Cloud sync · ${studio.pendingSyncCount} queued`
                : studio.hasPendingWrites
                  ? "Cloud changes pending"
                  : studio.fromCache
                    ? "Cloud records · Cached"
                    : "Firestore connected";
  const fresh = requests.filter(item => !item.archived && item.stage === "New").length;
  const locked = studio.cloud && !studio.user && !["/dashboard/data", "/dashboard/connections"].includes(pathname);
  const canOpenCompass = !studio.authInitializing && (!studio.cloud || !!studio.user);
  const showContext = showGuidance && canOpenCompass;
  const openSearch = () => { remember("search"); setSearchOpen(true); };
  const openWelcome = () => { remember("welcome"); setOnboardingOpen(true); };
  const toggleGuidance = () => { if (!canOpenCompass) return; if (!showGuidance) remember("compass"); setShowGuidance(value => !value); };
  useEffect(() => {
    // Optional setup must never cover the authentication gate or interrupt a
    // workspace action already in progress. The explicit Welcome control stays available.
    if (offeredWelcome.current || preferences.dismissed || preferences.onboarded || studio.authInitializing || (studio.cloud && !studio.user)) return;
    offeredWelcome.current = true;
    if (!searchOpen && !mobileOpen && !showGuidance && !document.querySelector("dialog[open]")) setOnboardingOpen(true);
  }, [preferences.dismissed, preferences.onboarded, studio.authInitializing, studio.cloud, studio.user, searchOpen, mobileOpen, showGuidance, setOnboardingOpen]);
  useEffect(() => {
    if (previousLocation.current === location.key) return;
    previousLocation.current = location.key;
    setMobileOpen(false); setSearchOpen(false); setShowGuidance(false);
    setOnboardingOpen(false); inspect(null); setModelRequestOpen(false);
  }, [location.key, setOnboardingOpen, inspect, setModelRequestOpen]);
  useEffect(() => { try { localStorage.setItem("gardenia-sidebar-collapsed", String(collapsed)); } catch { /* Navigation remains usable without storage. */ } }, [collapsed]);
  useEffect(() => {
    const shortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        if (searchOpen) { event.preventDefault(); setSearchOpen(false); }
        else if (!document.querySelector("dialog[open]")) { event.preventDefault(); remember("search"); setSearchOpen(true); }
      }
    };
    window.addEventListener("keydown", shortcut); return () => window.removeEventListener("keydown", shortcut);
  }, [searchOpen, remember]);

  return <div data-studio-route={pathname} data-collapsed={collapsed} data-keyboard-open={keyboardOpen} className="gardenia-owner group/owner mx-auto min-h-screen w-full min-w-0 max-w-[1760px] border-x border-border bg-background font-body text-foreground xl:grid xl:items-start">
    <a href="#owner-content" className="type-label fixed left-0 top-0 z-[60] -translate-y-full bg-background px-ds-lg py-ds-md focus:translate-y-0">Skip to workspace</a>
    <OwnerSidebar collapsed={collapsed} onToggle={() => setCollapsed(value => !value)} onSearch={openSearch} onWelcome={openWelcome} fresh={fresh} />
    <div className="owner-workspace min-w-0">
      <header ref={toolbar} className="mobile-owner-header sticky top-0 z-30 flex min-h-20 items-center justify-between gap-ds-md border-b border-border bg-background px-ds-md py-ds-md lg:gap-ds-xl lg:px-ds-xl">
        <nav aria-label="Studio breadcrumb" className="owner-breadcrumb flex min-w-0 items-center gap-ds-sm"><button type="button" aria-label="Open owner navigation" aria-haspopup="dialog" aria-controls="mobile-workspace-menu" aria-expanded={mobileOpen} onClick={() => setMobileOpen(true)} className="type-label flex min-h-12 shrink-0 items-center justify-center gap-ds-sm border border-input px-ds-sm xl:hidden"><Menu size={20} aria-hidden="true" />Menu</button><Link to="/dashboard" className="type-caption hidden min-h-11 shrink-0 items-center text-muted-foreground hover:underline 2xl:inline-flex">Studio</Link><ChevronRight size={13} className="hidden shrink-0 text-muted-foreground 2xl:block" aria-hidden="true" /><span aria-current="page" title={page.label} className="type-label truncate">{page.label}</span></nav>
        <button type="button" onClick={openSearch} aria-haspopup="dialog" aria-label="Search studio, products, quotes, and clients" className="owner-search-trigger type-label ml-auto flex min-h-12 min-w-0 items-center gap-ds-md border border-input bg-muted/30 px-ds-md text-muted-foreground hover:bg-secondary sm:max-w-md sm:flex-1 lg:ml-0"><Search size={18} className="shrink-0" aria-hidden="true" /><span className="truncate whitespace-nowrap text-left">Search products, quotes, clients…</span><kbd className="type-caption ml-auto hidden shrink-0 whitespace-nowrap border border-border bg-background px-ds-sm 2xl:inline">⌘ / Ctrl K</kbd></button>
        <div className="owner-header-actions flex shrink-0 items-center gap-ds-sm lg:gap-ds-lg">
          <button type="button" aria-label="Open workspace Compass" aria-haspopup="dialog" aria-expanded={showContext} aria-controls="workspace-guidance" onClick={toggleGuidance} disabled={!canOpenCompass} className="type-label flex min-h-12 items-center gap-ds-sm border border-border px-ds-sm hover:bg-secondary aria-expanded:bg-secondary disabled:opacity-50 sm:px-ds-md"><BrainCircuit size={18} className="shrink-0" aria-hidden="true" /><span>Compass</span></button>
          <Link to={preview.to} target="_blank" rel="noopener noreferrer" aria-label={`${preview.label} (opens in a new tab)`} className="type-label hidden min-h-11 items-center gap-ds-sm whitespace-nowrap text-muted-foreground hover:text-foreground hover:underline lg:flex"><span>{preview.label}</span><ArrowUpRight size={16} aria-hidden="true" /></Link>
        </div>
      </header>
      <p role="status" aria-atomic="true" className="sr-only">{`Studio workspace: ${page.label}`}</p>
      <WorkspaceConnectionState />
      {!locked && <StudioWebsiteStatus />}
      <StudioPageBoundary resetKey={location.key}>
      <div className="min-w-0 flex-1">
        <div id="owner-content" tabIndex={-1} className="min-w-0 focus:outline-none">
          {locked ? <main className="min-h-screen bg-background p-ds-xl lg:p-ds-2xl"><LockKeyhole size={28} aria-hidden="true" /><h1 className="owner-page-title mt-ds-xl">{studio.authInitializing ? "Checking your studio session" : "Sign in to continue your work"}</h1><p className="type-body mt-ds-lg max-w-2xl text-muted-foreground">{studio.authInitializing ? "We’re checking access before opening private workspace records. Please wait; no action is needed yet." : "Sign in with Google to open your private studio workspace and live Firestore sync."}</p>{studio.error && <p role="alert" className="type-caption mt-ds-md text-destructive">{studio.error}</p>}{!studio.authInitializing && <div className="mt-ds-xl flex flex-wrap gap-ds-md"><button type="button" onClick={() => { void studio.login().catch(() => {}); }} className="ds-button ds-button-primary">Sign in with Google<ArrowUpRight size={16} aria-hidden="true" /></button><Link to="/dashboard/data" className="ds-button ds-button-secondary">Data &amp; access</Link></div>}</main> : <PageTransition />}
        </div>
      </div>
      </StudioPageBoundary>
      <footer className="flex flex-wrap items-center justify-between gap-ds-md border-t border-border px-ds-xl py-ds-md"><Link to="/dashboard/data" className="type-caption flex min-h-11 items-center gap-ds-sm text-muted-foreground"><HardDrive size={14} />{syncStatus}</Link><Link to="/dashboard/connections" className="type-label flex min-h-11 items-center gap-ds-sm">Connections & launch<ArrowUpRight size={14} /></Link></footer>
      <MobileWorkspaceNavigation open={mobileOpen} onOpen={() => setMobileOpen(true)} onClose={() => setMobileOpen(false)} onSearch={openSearch} onCompass={toggleGuidance} onWelcome={openWelcome} compassDisabled={!canOpenCompass} fresh={fresh} recents={recents} onClearRecents={clearRecents} />
    </div>
    <WorkspaceSearch open={searchOpen} onClose={() => setSearchOpen(false)} allowRecords={!locked && (!studio.cloud || !!studio.user)} />
    <WorkspaceIntelligenceBar expanded={showContext} onToggle={toggleGuidance} />
    <AdminOnboarding />
    <OperationReview />
    <ModelRequestDialog />
  </div>;
}

export function OwnerLayout() {
  return <AdminWorkspaceProvider><OperationsProvider><OwnerWorkspace /></OperationsProvider></AdminWorkspaceProvider>;
}
