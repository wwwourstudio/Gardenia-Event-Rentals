import { Link, useLocation } from "react-router-dom";
import { ChevronRight, Compass } from "lucide-react";
import { useStickyHeader } from "../../lib/use-sticky-header";
import { useCompass } from "./CompassProvider";

const names: Record<string, string> = { "/about": "Our story", "/services": "Services", "/gallery": "Gallery", "/inspiration": "Inspiration", "/journal": "Journal", "/planner": "Planning desk", "/compass-tools": "Compass planning tools", "/contact": "Contact", "/request-quote": "Design inquiry", "/rentals": "Rentals", "/quote": "Your rental quote", "/custom-pieces": "Custom pieces", "/checkout": "Request review" };
export function CompassBar() {
  const bar = useStickyHeader<HTMLElement>("--gardenia-compass-height");
  const { pathname } = useLocation();
  const { launch } = useCompass();
  const parent = pathname.startsWith("/gallery/") ? "/gallery" : pathname.startsWith("/journal/") ? "/journal" : pathname.startsWith("/rentals/") ? "/rentals" : "";
  return <aside ref={bar} aria-label="Page navigation" hidden={pathname === "/"} className="public-page-navigation border-b border-border bg-background">
    {pathname !== "/" && <div className="editorial-shell editorial-shell-wide flex min-h-12 items-center justify-between gap-ds-md">
      <nav aria-label="Breadcrumb" className="min-w-0"><ol className="flex min-w-0 items-center gap-ds-sm"><li><Link to="/" className="type-caption inline-flex min-h-11 items-center text-muted-foreground hover:underline">Home</Link></li>{parent && <li className="hidden items-center gap-ds-sm sm:flex"><ChevronRight size={12} aria-hidden="true" /><Link to={parent} className="type-caption text-muted-foreground hover:underline">{names[parent]}</Link></li>}<li className="flex min-w-0 items-center gap-ds-sm"><ChevronRight size={12} className="shrink-0" aria-hidden="true" /><span aria-current="page" className="type-caption truncate text-muted-foreground">{names[pathname] || (parent === "/gallery" ? "The collection" : parent === "/journal" ? "Story" : "The details")}</span></li></ol></nav>
      <button type="button" onClick={() => launch()} className="type-caption inline-flex min-h-11 shrink-0 items-center gap-ds-sm text-muted-foreground hover:text-foreground"><Compass size={15} aria-hidden="true" /><span>Planning help</span></button>
    </div>}
  </aside>;
}
