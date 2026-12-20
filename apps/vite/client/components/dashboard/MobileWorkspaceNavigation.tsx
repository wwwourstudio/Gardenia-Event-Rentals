import { useEffect, useRef, useState } from "react";
import { lockPageScroll } from "../../lib/page-scroll-lock";
import { Link, NavLink, useLocation } from "react-router-dom";
import { ArrowUpRight, BrainCircuit, CalendarDays, ChevronRight, CircleHelp, Clock3, FileText, LayoutDashboard, Menu, Search, X } from "lucide-react";
import { adminNavigation } from "../../lib/admin-navigation";
import type { WorkspaceRecent } from "../../lib/workspace-recents";
import "./mobile-workspace-navigation.css";

type Group = "work" | "content" | "studio" | "recent";
const groups = {
  work: { title: "Daily operations", source: "DAILY OPERATIONS" },
  content: { title: "Collection & content", source: "COLLECTION & CONTENT" },
  studio: { title: "Insights & studio settings", source: "" },
  recent: { title: "Recent actions", source: "" },
};
type Props = {
  open: boolean;
  onOpen: () => void;
  onClose: () => void;
  onSearch: () => void;
  onCompass: () => void;
  onWelcome: () => void;
  compassDisabled: boolean;
  fresh: number;
  recents: WorkspaceRecent[];
  onClearRecents: () => void;
};

export function MobileWorkspaceNavigation({ open, onOpen, onClose, onSearch, onCompass, onWelcome, compassDisabled, fresh, recents, onClearRecents }: Props) {
  const { pathname } = useLocation();
  const dialog = useRef<HTMLDialogElement>(null);
  const scrollArea = useRef<HTMLDivElement>(null);
  const [group, setGroup] = useState<Group>("work");
  const [announcement, setAnnouncement] = useState("");
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    if (!open || !dialog.current) return;
    const element = dialog.current;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const route = adminNavigation.find(item => item.to === pathname || (item.to !== "/dashboard" && pathname.startsWith(`${item.to}/`)));
    setGroup(route?.group === "COLLECTION & CONTENT" ? "content" : route && route.group !== "DAILY OPERATIONS" ? "studio" : "work");
    setAnnouncement("");
    if (!element.open) element.showModal();
    const releaseScroll = lockPageScroll();
    const desktop = window.matchMedia("(min-width: 1280px)");
    const resize = () => { if (desktop.matches) close.current(); };
    desktop.addEventListener("change", resize);
    return () => {
      if (element.open) element.close();
      releaseScroll();
      desktop.removeEventListener("change", resize);
      if (previous?.isConnected && previous.getClientRects().length) previous.focus({ preventScroll: true });
    };
  }, [open, pathname]);
  useEffect(() => { scrollArea.current?.scrollTo(0, 0); }, [group, open]);
  const handoff = (action: () => void) => { onClose(); requestAnimationFrame(action); };
  const moreActive = !["/dashboard", "/dashboard/quotes", "/dashboard/calendar"].includes(pathname);
  const shortcuts = adminNavigation.filter(item => group === "studio" ? ["INSIGHTS & GUIDANCE", "STUDIO SETTINGS"].includes(item.group) : item.group === groups[group].source);

  return <>
    <nav aria-label="Mobile workspace quick access" className="mobile-workspace-dock fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-input bg-background px-ds-xs xl:hidden">
      <NavLink to="/dashboard" end className="type-caption flex min-w-0 flex-col items-center justify-center gap-ds-xs border-t-2 border-transparent text-muted-foreground hover:bg-secondary aria-[current=page]:border-primary aria-[current=page]:bg-secondary aria-[current=page]:text-foreground"><LayoutDashboard size={20} aria-hidden="true" />Today</NavLink>
      <NavLink to="/dashboard/quotes" className="type-caption relative flex min-w-0 flex-col items-center justify-center gap-ds-xs border-t-2 border-transparent text-muted-foreground hover:bg-secondary aria-[current=page]:border-primary aria-[current=page]:bg-secondary aria-[current=page]:text-foreground"><FileText size={20} aria-hidden="true" /><span>Requests</span>{fresh > 0 && <span aria-label={`${fresh} new requests`} className="type-caption absolute right-0 top-0 bg-primary px-ds-xs text-primary-foreground">{fresh > 99 ? "99+" : fresh}</span>}</NavLink>
      <NavLink to="/dashboard/calendar" className="type-caption flex min-w-0 flex-col items-center justify-center gap-ds-xs border-t-2 border-transparent text-muted-foreground hover:bg-secondary aria-[current=page]:border-primary aria-[current=page]:bg-secondary aria-[current=page]:text-foreground"><CalendarDays size={20} aria-hidden="true" />Calendar</NavLink>
      <button type="button" onClick={onSearch} aria-haspopup="dialog" className="type-caption flex min-w-0 flex-col items-center justify-center gap-ds-xs border-t-2 border-transparent text-muted-foreground hover:bg-secondary"><Search size={20} aria-hidden="true" />Search</button>
      <button type="button" onClick={onOpen} aria-haspopup="dialog" aria-expanded={open} aria-controls="mobile-workspace-menu" data-active={moreActive} className="type-caption flex min-w-0 flex-col items-center justify-center gap-ds-xs border-t-2 border-transparent text-muted-foreground hover:bg-secondary data-[active=true]:border-primary data-[active=true]:bg-secondary data-[active=true]:text-foreground aria-expanded:bg-secondary"><Menu size={20} aria-hidden="true" />Menu</button>
    </nav>
    <dialog ref={dialog} id="mobile-workspace-menu" aria-labelledby="mobile-workspace-menu-title" onCancel={event => { event.preventDefault(); onClose(); }} onClick={event => {
      if (event.target !== event.currentTarget) return;
      const rect = event.currentTarget.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) onClose();
    }} className="mobile-workspace-menu fixed overflow-hidden border border-border bg-background p-0 text-foreground">
      <header className="flex shrink-0 items-center justify-between gap-ds-md border-b border-border px-ds-md py-ds-md">
        <div><p className="type-caption text-muted-foreground">GARDENIA / OWNER WORKSPACE</p><h2 id="mobile-workspace-menu-title" className="workspace-section-title mt-ds-xs">Your studio, one tap away</h2></div>
        <button type="button" onClick={onClose} aria-label="Close workspace menu" className="flex size-11 shrink-0 items-center justify-center border border-input hover:bg-secondary"><X size={20} aria-hidden="true" /></button>
      </header>
      <div className="grid shrink-0 grid-cols-2 gap-ds-sm px-ds-md py-ds-md">
        <button type="button" onClick={() => handoff(onSearch)} className="ds-button ds-button-primary"><Search size={18} aria-hidden="true" />Search studio</button>
        <button type="button" onClick={() => handoff(onCompass)} disabled={compassDisabled} className="ds-button ds-button-secondary"><BrainCircuit size={18} aria-hidden="true" />Compass</button>
      </div>
      <div className="ds-tabs min-h-0 flex-1 overflow-hidden">
        <div role="tablist" aria-label="Shortcut groups" className="ds-tab-list mx-ds-md grid shrink-0 grid-cols-4 gap-ds-xs" onKeyDown={event => {
          if (!["ArrowRight", "ArrowLeft", "Home", "End"].includes(event.key)) return;
          event.preventDefault();
          const tabs = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]'));
          const current = tabs.indexOf(document.activeElement as HTMLButtonElement);
          const next = event.key === "Home" ? 0 : event.key === "End" ? tabs.length - 1 : (current + (event.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length;
          tabs[next]?.focus(); tabs[next]?.click();
        }}>
          <button type="button" role="tab" id="mobile-nav-work" aria-selected={group === "work"} tabIndex={group === "work" ? 0 : -1} aria-controls="mobile-shortcut-panel" onClick={() => setGroup("work")} className="ds-tab">Work</button>
          <button type="button" role="tab" id="mobile-nav-content" aria-selected={group === "content"} tabIndex={group === "content" ? 0 : -1} aria-controls="mobile-shortcut-panel" onClick={() => setGroup("content")} className="ds-tab">Content</button>
          <button type="button" role="tab" id="mobile-nav-studio" aria-selected={group === "studio"} tabIndex={group === "studio" ? 0 : -1} aria-controls="mobile-shortcut-panel" onClick={() => setGroup("studio")} className="ds-tab">Studio</button>
          <button type="button" role="tab" id="mobile-nav-recent" aria-selected={group === "recent"} tabIndex={group === "recent" ? 0 : -1} aria-controls="mobile-shortcut-panel" onClick={() => setGroup("recent")} className="ds-tab">Recent</button>
        </div>
        <div ref={scrollArea} role="tabpanel" id="mobile-shortcut-panel" aria-labelledby={`mobile-nav-${group}`} tabIndex={0} className="mobile-shortcut-panel ds-tab-panel min-h-0 flex-1 overflow-y-auto px-ds-md pb-ds-md">
          <div className="flex items-center justify-between gap-ds-sm"><h3 className="type-label py-ds-md text-foreground">{groups[group].title}</h3>{group === "recent" && recents.length > 0 && <button type="button" onClick={() => { onClearRecents(); setAnnouncement("Recent actions cleared for this tab."); }} className="type-label min-h-11 px-ds-sm text-muted-foreground underline underline-offset-4">Clear</button>}</div>
          {group === "recent" ? <>
            <p className="type-caption mb-ds-sm text-muted-foreground">Reopen a workspace or tool. This tab only; no customer details or search terms.</p>
            {recents.length ? <ol className="divide-y divide-border border-y border-border">{recents.map((recent, index) => {
              const route = adminNavigation.find(item => item.to === recent.id);
              const Icon = route?.icon ?? (recent.id === "search" ? Search : recent.id === "compass" ? BrainCircuit : CircleHelp);
              const label = route ? `Opened ${route.label}` : recent.id === "search" ? "Used studio search" : recent.id === "compass" ? "Opened Compass" : "Opened welcome guide";
              const action = recent.id === "search" ? onSearch : recent.id === "compass" ? onCompass : onWelcome;
              return <li key={recent.id} className={route?.className ?? "recent-workspace-tool"}>{route ? <Link to={route.to} onClick={onClose} className="flex min-h-16 items-center gap-ds-md py-ds-sm text-foreground hover:bg-secondary"><Icon size={19} className="shrink-0" aria-hidden="true" /><span className="min-w-0 flex-1"><span className="type-label block">{label}</span><time dateTime={new Date(recent.at).toISOString()} className="type-caption block text-muted-foreground">{new Date(recent.at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</time></span><ChevronRight size={16} className="shrink-0" aria-hidden="true" /></Link> : <button type="button" disabled={recent.id === "compass" && compassDisabled} onClick={() => handoff(action)} className="flex min-h-16 w-full items-center gap-ds-md py-ds-sm text-left text-foreground hover:bg-secondary disabled:opacity-50"><Icon size={19} className="shrink-0" aria-hidden="true" /><span className="min-w-0 flex-1"><span className="type-label block">{label}</span><time dateTime={new Date(recent.at).toISOString()} className="type-caption block text-muted-foreground">{new Date(recent.at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</time></span><ChevronRight size={16} className="shrink-0" aria-hidden="true" /></button>}</li>;
            })}</ol> : <div className="border border-border bg-secondary p-ds-lg"><Clock3 size={20} aria-hidden="true" /><p className="type-body mt-ds-sm text-foreground">Your next steps will appear here.</p><p className="type-caption mt-ds-sm text-muted-foreground">Open a workspace, search, or Compass to build your recent actions.</p></div>}
          </> : <nav aria-label={groups[group].title} className="divide-y divide-border border-y border-border">{shortcuts.map((item, index) => <NavLink key={item.to} to={item.to} end={item.to === "/dashboard"} onClick={onClose} className={`mobile-group-shortcut type-label flex min-h-14 items-center gap-ds-md border-l-2 border-transparent px-ds-sm py-ds-md text-foreground hover:bg-secondary aria-[current=page]:border-primary aria-[current=page]:bg-secondary ${item.className}`}><item.icon size={20} className="shrink-0" aria-hidden="true" /><span className="flex-1">{item.label}</span>{item.to === "/dashboard/quotes" && fresh > 0 && <span className="type-caption bg-primary px-ds-sm text-primary-foreground">{`${fresh} new`}</span>}<ChevronRight size={16} className="shrink-0" aria-hidden="true" /></NavLink>)}</nav>}
          <p role="status" className="type-caption mt-ds-sm text-muted-foreground">{announcement}</p>
        </div>
      </div>
      <footer className="flex shrink-0 flex-wrap items-center justify-between gap-ds-sm border-t border-border px-ds-md py-ds-sm">
        <button type="button" onClick={() => handoff(onWelcome)} className="type-label flex min-h-11 items-center gap-ds-sm text-muted-foreground hover:underline"><CircleHelp size={17} aria-hidden="true" />Welcome guide</button>
        <Link to="/" onClick={onClose} className="type-label flex min-h-11 items-center gap-ds-sm text-muted-foreground hover:underline">View website<ArrowUpRight size={17} aria-hidden="true" /></Link>
      </footer>
    </dialog>
  </>;
}
