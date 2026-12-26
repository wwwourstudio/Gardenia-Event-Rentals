import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { ArrowUpRight, ChevronDown, ChevronRight, CircleHelp, MoreHorizontal, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { ownerNavigationGroups as navigationGroups, ownerNavigationGroupFor } from "../../lib/owner-navigation";
import { useAdminWorkspace } from "../../lib/admin-workspace";
import { useOperations } from "../../lib/operations-context";
import { useStudio } from "../../lib/studio-store";
import { BrandLogo } from "../BrandLogo";
import "./owner-sidebar.css";

type Props = {
  collapsed: boolean;
  onToggle: () => void;
  /** Kept for OwnerLayout compatibility; the single desktop search lives in the header. */
  onSearch: () => void;
  onWelcome: () => void;
  fresh: number;
};

export function OwnerSidebar({ collapsed, onToggle, onWelcome, fresh }: Props) {
  const { pathname } = useLocation();
  const studio = useStudio();
  const operations = useOperations();
  const { preferences } = useAdminWorkspace();
  const navigation = useRef<HTMLElement>(null);
  const activeGroup = ownerNavigationGroupFor(pathname);
  const [moreOpen, setMoreOpen] = useState(activeGroup === "more");
  // Active deep routes remain discoverable. Returning to everyday work
  // restores the compact list; manual expansion does not clutter future pages.
  useEffect(() => { setMoreOpen(activeGroup === "more"); }, [pathname, activeGroup]);
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const nav = navigation.current;
      const active = nav?.querySelector<HTMLElement>('[aria-current="page"]');
      if (!nav || !active?.getClientRects().length) return;
      const bounds = nav.getBoundingClientRect();
      const item = active.getBoundingClientRect();
      if (item.top < bounds.top) nav.scrollBy({ top: item.top - bounds.top, behavior: "auto" });
      else if (item.bottom > bounds.bottom) nav.scrollBy({ top: item.bottom - bounds.bottom, behavior: "auto" });
    });
    return () => cancelAnimationFrame(frame);
  }, [pathname, collapsed, moreOpen]);
  const displayName = preferences.name || studio.user?.displayName || "Gardenia studio";

  return <aside id="owner-sidebar" aria-label="Gardenia studio navigation" data-compact={collapsed} className="owner-sidebar group/sidebar hidden h-dvh flex-col overflow-hidden border-r border-primary-foreground/15 bg-primary text-primary-foreground xl:sticky xl:top-0 xl:flex">
    <div className="shrink-0 px-ds-md pb-ds-md pt-ds-lg group-data-[compact=true]/sidebar:px-ds-sm">
      <div className="flex items-center justify-between gap-ds-sm px-ds-xs group-data-[compact=true]/sidebar:flex-col">
        <Link to="/dashboard" aria-label="Gardenia studio overview" title="Gardenia overview" className="flex min-h-12 min-w-0 items-center">
          <BrandLogo white className="h-16 w-32 object-contain group-data-[compact=true]/sidebar:hidden" />
          <span aria-hidden="true" className="type-label hidden size-11 items-center justify-center border border-primary-foreground/40 text-primary-foreground group-data-[compact=true]/sidebar:flex">G</span>
        </Link>
        <button type="button" onClick={onToggle} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} aria-expanded={!collapsed} aria-controls="studio-navigation" title={collapsed ? "Expand sidebar" : "Collapse sidebar"} className="ds-button ds-button-secondary sidebar-icon-button size-11 shrink-0 border-transparent p-ds-sm text-primary-foreground/70 hover:border-primary-foreground/30 hover:bg-primary-foreground/10 hover:text-primary-foreground">
          {collapsed ? <PanelLeftOpen size={18} aria-hidden="true" /> : <PanelLeftClose size={18} aria-hidden="true" />}
        </button>
      </div>
    </div>

    <nav ref={navigation} id="studio-navigation" aria-label="Studio workspace" className="owner-sidebar-scroll px-ds-sm pb-ds-md">
      {navigationGroups.map((group, index) => {
        const expanded = group.id === "everyday" || moreOpen;
        return <section key={group.id} aria-labelledby={`sidebar-group-${group.id}`} className={group.className}>
          {group.id === "everyday" ? <h2 id="sidebar-group-everyday" className="type-caption flex min-h-11 items-center px-ds-md text-primary-foreground/65 group-data-[compact=true]/sidebar:sr-only">Everyday work</h2> :
            <button type="button" id={`sidebar-group-${group.id}`} title="More tools" aria-label="More tools" aria-expanded={expanded} aria-controls={`sidebar-links-${group.id}`} onClick={() => setMoreOpen(value => !value)} className="type-caption flex min-h-11 w-full items-center justify-between gap-ds-sm px-ds-md text-primary-foreground/65 hover:text-primary-foreground group-data-[compact=true]/sidebar:justify-center group-data-[compact=true]/sidebar:px-ds-sm">
              <span className="group-data-[compact=true]/sidebar:sr-only">{group.label}</span>
              <MoreHorizontal size={20} className="hidden shrink-0 group-data-[compact=true]/sidebar:block" aria-hidden="true" />
              <ChevronDown size={14} data-expanded={expanded} className="shrink-0 -rotate-90 data-[expanded=true]:rotate-0 group-data-[compact=true]/sidebar:hidden" aria-hidden="true" />
            </button>}
          <ul id={`sidebar-links-${group.id}`} hidden={!expanded} className="space-y-ds-xs pb-ds-md group-data-[compact=true]/sidebar:mb-ds-sm group-data-[compact=true]/sidebar:border-b group-data-[compact=true]/sidebar:border-primary-foreground/15 group-data-[compact=true]/sidebar:pb-ds-sm">
            {group.items.map((item, itemIndex) => {
              const linked = operations.signals.filter(signal => (signal.to.split(/[?#]/)[0] === item.to || signal.to.startsWith(`${item.to}/`) || signal.related.some(link => link.to.split(/[?#]/)[0] === item.to)) && (!operations.decisionFor(signal) || signal.priority === "Critical"));
              const critical = linked.some(signal => signal.priority === "Critical");
              return <li key={item.to} className={item.className}>
                <NavLink to={item.to} end={item.to === "/dashboard"} title={item.label} className="sidebar-nav-link group/nav type-label relative flex min-h-11 items-center gap-ds-sm border-l-2 border-transparent px-ds-md py-ds-sm text-primary-foreground/80 hover:bg-primary-foreground/10 hover:text-primary-foreground aria-[current=page]:border-secondary aria-[current=page]:bg-secondary aria-[current=page]:text-primary group-data-[compact=true]/sidebar:justify-center group-data-[compact=true]/sidebar:px-ds-sm">
                  <item.icon size={18} strokeWidth={1.5} className="shrink-0" aria-hidden="true" />
                  <span className="min-w-0 flex-1 group-data-[compact=true]/sidebar:sr-only">{item.label}</span>
                  {item.to === "/dashboard/quotes" && fresh > 0 ? <span aria-label={`${fresh} new requests`} className="type-caption shrink-0 bg-primary-foreground/15 px-ds-sm text-primary-foreground group-aria-[current=page]/nav:bg-primary/10 group-aria-[current=page]/nav:text-primary group-data-[compact=true]/sidebar:hidden">{fresh > 99 ? "99+" : fresh}</span> : critical && item.to !== "/dashboard" ? <span data-critical={critical} aria-label={`${linked.length} linked checks${critical ? ", includes critical issues" : ""}`} className="type-caption shrink-0 bg-primary-foreground/10 px-ds-xs text-primary-foreground/80 group-aria-[current=page]/nav:bg-primary/10 group-aria-[current=page]/nav:text-primary data-[critical=true]:bg-warning data-[critical=true]:text-warning-foreground group-data-[compact=true]/sidebar:hidden">{`${linked.length}${critical ? " !" : ""}`}</span> : <ChevronRight size={14} aria-hidden="true" className="hidden shrink-0 group-aria-[current=page]/nav:block group-data-[compact=true]/sidebar:hidden" />}
                  {collapsed && ((item.to === "/dashboard/quotes" && fresh > 0) || critical) && <span aria-label={critical ? "Critical checks to review" : `${fresh} new requests`} className="type-caption absolute right-0 top-0 bg-warning px-ds-xs text-warning-foreground">!</span>}
                </NavLink>
              </li>;
            })}
          </ul>
        </section>;
      })}
    </nav>

    <div className="shrink-0 border-t border-primary-foreground/15 px-ds-md pb-ds-md pt-ds-md group-data-[compact=true]/sidebar:px-ds-sm">
      <div className="flex items-center gap-ds-xs group-data-[compact=true]/sidebar:flex-col">
        <Link to="/" title="View Gardenia website" aria-label="View Gardenia website" className="type-label flex min-h-11 min-w-0 flex-1 items-center gap-ds-sm px-ds-sm text-primary-foreground/70 hover:bg-primary-foreground/10 hover:text-primary-foreground group-data-[compact=true]/sidebar:w-full group-data-[compact=true]/sidebar:justify-center"><ArrowUpRight size={18} className="shrink-0" aria-hidden="true" /><span className="group-data-[compact=true]/sidebar:sr-only">View website</span></Link>
        <button type="button" onClick={onWelcome} title="Welcome guide" aria-label="Open admin welcome guide" className="ds-button ds-button-secondary sidebar-icon-button size-11 shrink-0 border-transparent p-ds-sm text-primary-foreground/70 hover:border-primary-foreground/30 hover:bg-primary-foreground/10 hover:text-primary-foreground"><CircleHelp size={18} aria-hidden="true" /></button>
      </div>
      <div title={displayName} className="mt-ds-sm flex min-h-12 items-center gap-ds-sm border-t border-primary-foreground/15 pt-ds-md text-primary-foreground group-data-[compact=true]/sidebar:justify-center">
        <span aria-hidden="true" className="type-label flex size-10 shrink-0 items-center justify-center rounded-full border border-primary-foreground/30 bg-primary-foreground/10 text-primary-foreground">{displayName.charAt(0).toUpperCase()}</span>
        <div className="min-w-0 flex-1 group-data-[compact=true]/sidebar:hidden"><p className="type-label truncate text-primary-foreground">{displayName}</p><p className="type-caption truncate text-primary-foreground/65">{studio.user?.email || "Local · not signed in"}</p></div>
      </div>
    </div>
  </aside>;
}
