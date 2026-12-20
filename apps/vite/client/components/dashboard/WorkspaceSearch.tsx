import { useEffect, useRef, useState } from "react";
import { lockPageScroll } from "../../lib/page-scroll-lock";
import { Link } from "react-router-dom";
import { ArrowUpRight, Search, X } from "lucide-react";
import { adminNavigation } from "../../lib/admin-navigation";
import { useRentals } from "../../lib/rental-store";
import { useStudio } from "../../lib/studio-store";
import { useQuoteRequests } from "../../lib/quote-requests";
import { useOperations } from "../../lib/operations-context";
import { matchesSearch } from "../../lib/search";
import { useMobileViewport } from "../../lib/use-mobile-viewport";

type Scope = "All" | "Pages" | "Requests" | "Orders" | "Products" | "Clients" | "Checks" | "Services";
type SearchResult = { id: string; title: string; detail: string; kind: Exclude<Scope, "All">; to?: string; signalId?: string; className: string };

export function WorkspaceSearch({ open, onClose, allowRecords = true }: { open: boolean; onClose: () => void; allowRecords?: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const results = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState("");
  const [scope, setScope] = useState<Scope>("All");
  const { keyboardOpen, height: viewportHeight } = useMobileViewport(open);
  const { products, orders } = useRentals();
  const { clients } = useStudio();
  const requests = useQuoteRequests();
  const operations = useOperations();
  useEffect(() => {
    const element = dialog.current;
    if (!open || !element) return;
    const previous = document.activeElement as HTMLElement | null;
    setQuery(""); setScope("All");
    if (!element.open) element.showModal();
    input.current?.focus({ preventScroll: true });
    const releaseScroll = lockPageScroll();
    return () => {
      if (element.open) element.close();
      releaseScroll();
      if (previous?.isConnected && !previous.closest('[inert]')) previous.focus({ preventScroll: true });
    };
  }, [open]);
  useEffect(() => { if (results.current) results.current.scrollTop = 0; }, [query, scope]);
  const term = query.trim();
  const index: SearchResult[] = adminNavigation.filter(item => matchesSearch(term, item.label, item.keywords, item.group)).map(item => ({ id: item.to, title: item.label, detail: item.group.toLowerCase(), kind: "Pages", to: item.to, className: item.className }));
  if (allowRecords) {
    if (term || scope !== "All") {
      requests.filter(item => matchesSearch(term, item.id, item.name, item.email, item.venue, item.occasion, item.stage, ...item.items.map(piece => piece.name))).forEach(item => index.push({ id: `request-${item.id}`, title: item.name || item.id, detail: `${item.id} · ${item.stage}${item.archived ? " · Archived" : ""} · ${item.date || "Date not set"}`, kind: "Requests", to: `/dashboard/quotes?request=${encodeURIComponent(item.id)}`, className: "search-request" }));
      orders.filter(item => !item.sample && matchesSearch(term, item.id, item.customer, item.email, item.address)).forEach(item => index.push({ id: `order-${item.id}`, title: item.customer, detail: `${item.id} · ${item.status} · ${item.date}`, kind: "Orders", to: `/dashboard/orders?order=${encodeURIComponent(item.id)}`, className: "search-order" }));
      products.filter(item => matchesSearch(term, item.id, item.name, item.category)).forEach(item => index.push({ id: `product-${item.id}`, title: item.name, detail: `${item.category} · ${item.id}${item.active ? "" : " · Archived"}`, kind: "Products", to: `/dashboard/products?product=${encodeURIComponent(item.id)}`, className: "search-product" }));
      clients.filter(item => !item.sample && matchesSearch(term, item.name, item.email, item.phone, item.venue)).forEach(item => index.push({ id: `client-${item.id}`, title: item.name, detail: `${item.email} · ${item.stage}`, kind: "Clients", to: `/dashboard/clients?q=${encodeURIComponent(item.email)}`, className: "search-client" }));
      operations.signals.filter(item => matchesSearch(term, item.title, item.detail, item.area, item.sources.join(" "))).forEach(item => index.push({ id: `check-${item.id}`, title: item.title, detail: `${item.priority} · ${item.area} · Inspect source evidence`, kind: "Checks", signalId: item.id, className: item.className }));
      operations.services.filter(item => matchesSearch(term, item.label, item.flow, item.detail, item.transport)).forEach(item => index.push({ id: `service-${item.id}`, title: item.label, detail: `${item.detail} · ${item.transport}`, kind: "Services", to: item.to, className: item.className }));
    }
  }
  // Record matches lead, so Enter opens the requested record rather than a broad destination.
  const matched = index.filter(item => scope === "All" || item.kind === scope).sort((a, b) => term ? Number(a.kind === "Pages") - Number(b.kind === "Pages") : 0);
  const visible = matched.slice(0, 60);
  const openSignal = (id: string) => { onClose(); requestAnimationFrame(() => operations.inspect(id)); };
  return <dialog ref={dialog} onCancel={event => { event.preventDefault(); onClose(); }} onClick={event => {
    if (event.target !== event.currentTarget) return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) onClose();
  }} onKeyDown={event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.target instanceof HTMLSelectElement) return;
    const items = Array.from(results.current?.querySelectorAll<HTMLElement>('a[href], button:not([disabled])') ?? []);
    if (event.key === "Enter" && event.target === input.current && items[0]) { event.preventDefault(); items[0].click(); return; }
    if (!["ArrowDown", "ArrowUp"].includes(event.key) || !items.length) return;
    event.preventDefault();
    const current = items.indexOf(document.activeElement as HTMLElement);
    const next = current === -1 ? (event.key === "ArrowDown" ? 0 : items.length - 1) : (current + (event.key === "ArrowDown" ? 1 : -1) + items.length) % items.length;
    items[next]?.focus({ preventScroll: true }); items[next]?.scrollIntoView({ block: "nearest" });
  }} data-keyboard-open={keyboardOpen} style={keyboardOpen ? { height: viewportHeight, maxHeight: viewportHeight } : undefined} aria-labelledby="workspace-search-title" aria-describedby="workspace-search-help" className="workspace-dialog workspace-search m-auto w-full max-w-3xl overflow-hidden border border-border bg-background p-0 text-foreground">
    <header className="flex items-center justify-between gap-ds-md border-b border-border px-ds-lg py-ds-md"><div><h2 id="workspace-search-title" className="type-label">Search the studio</h2><p className="type-caption mt-ds-xs text-muted-foreground">Find a record, open a workspace, or inspect a connected check.</p></div><button type="button" onClick={onClose} aria-label="Close workspace search" className="flex size-11 shrink-0 items-center justify-center hover:bg-muted"><X size={18} aria-hidden="true" /></button></header>
    <div className="px-ds-lg pt-ds-lg"><label htmlFor="workspace-search" className="sr-only">Search names, references, products, and workspaces</label><div className="relative"><Search className="pointer-events-none absolute left-ds-md top-1/2 -translate-y-1/2 text-muted-foreground" size={19} aria-hidden="true" /><input ref={input} id="workspace-search" type="search" autoComplete="off" value={query} onChange={event => setQuery(event.target.value)} placeholder="Try a client name, quote ID, product, or ‘stock’" aria-controls="studio-search-results" className="ds-input min-h-12 w-full pl-ds-2xl" /></div></div>
    <div className="flex items-center gap-ds-md px-ds-lg py-ds-sm sm:hidden"><label htmlFor="workspace-search-scope" className="type-label shrink-0">Search in</label><select id="workspace-search-scope" value={scope} onChange={event => setScope(event.target.value as Scope)} className="ds-input min-w-0 flex-1"><option value="All">Everything</option><option value="Pages">Pages</option><option value="Requests" disabled={!allowRecords}>Requests</option><option value="Orders" disabled={!allowRecords}>Orders</option><option value="Products" disabled={!allowRecords}>Products</option><option value="Clients" disabled={!allowRecords}>Clients</option><option value="Checks" disabled={!allowRecords}>Checks</option><option value="Services" disabled={!allowRecords}>Services</option></select></div>
    <div role="group" aria-label="Search in" className="hidden gap-ds-xs overflow-x-auto px-ds-lg py-ds-md sm:flex">
      <button type="button" aria-pressed={scope === "All"} onClick={() => setScope("All")} className="type-label min-h-11 shrink-0 px-ds-md hover:bg-muted aria-pressed:bg-primary aria-pressed:text-primary-foreground">All</button>
      <button type="button" aria-pressed={scope === "Pages"} onClick={() => setScope("Pages")} className="type-label min-h-11 shrink-0 px-ds-md hover:bg-muted aria-pressed:bg-primary aria-pressed:text-primary-foreground">Pages</button>
      <button type="button" disabled={!allowRecords} aria-pressed={scope === "Requests"} onClick={() => setScope("Requests")} className="type-label min-h-11 shrink-0 px-ds-md hover:bg-muted aria-pressed:bg-primary aria-pressed:text-primary-foreground disabled:opacity-50">Requests</button>
      <button type="button" disabled={!allowRecords} aria-pressed={scope === "Orders"} onClick={() => setScope("Orders")} className="type-label min-h-11 shrink-0 px-ds-md hover:bg-muted aria-pressed:bg-primary aria-pressed:text-primary-foreground disabled:opacity-50">Orders</button>
      <button type="button" disabled={!allowRecords} aria-pressed={scope === "Products"} onClick={() => setScope("Products")} className="type-label min-h-11 shrink-0 px-ds-md hover:bg-muted aria-pressed:bg-primary aria-pressed:text-primary-foreground disabled:opacity-50">Products</button>
      <button type="button" disabled={!allowRecords} aria-pressed={scope === "Clients"} onClick={() => setScope("Clients")} className="type-label min-h-11 shrink-0 px-ds-md hover:bg-muted aria-pressed:bg-primary aria-pressed:text-primary-foreground disabled:opacity-50">Clients</button>
      <button type="button" disabled={!allowRecords} aria-pressed={scope === "Checks"} onClick={() => setScope("Checks")} className="type-label min-h-11 shrink-0 px-ds-md hover:bg-muted aria-pressed:bg-primary aria-pressed:text-primary-foreground disabled:opacity-50">Checks</button>
      <button type="button" disabled={!allowRecords} aria-pressed={scope === "Services"} onClick={() => setScope("Services")} className="type-label min-h-11 shrink-0 px-ds-md hover:bg-muted aria-pressed:bg-primary aria-pressed:text-primary-foreground disabled:opacity-50">Services</button>
    </div>
    <p role="status" aria-live="polite" className="type-caption border-y border-border bg-muted/30 px-ds-lg py-ds-sm text-muted-foreground">{matched.length > 60 ? `Showing 60 of ${matched.length} matches. Narrow your search to see more.` : `${matched.length} ${term ? "matches" : scope === "All" ? "workspace destinations" : scope.toLowerCase()}`}</p>
    <div id="studio-search-results" ref={results} className="min-h-0 max-h-[50dvh] flex-1 overflow-y-auto px-ds-lg py-ds-sm">
      {visible.map((item, index) => item.to ? <Link key={item.id} to={item.to} onClick={onClose} className={`workspace-search-result group grid min-h-16 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-ds-md gap-y-ds-xs border-b border-border p-ds-md hover:bg-secondary focus-visible:bg-secondary sm:grid-cols-[minmax(0,1fr)_auto_auto] ${item.className}`}><div className="min-w-0"><span className="type-label block group-hover:underline">{item.title}</span><span className="type-caption mt-ds-xs block break-words text-muted-foreground">{item.detail}</span></div><span className="type-caption col-start-1 row-start-2 text-muted-foreground sm:col-start-2 sm:row-start-1">{item.kind}</span><ArrowUpRight size={16} className="col-start-2 row-start-1 shrink-0 sm:col-start-3" aria-hidden="true" /></Link> : <button key={item.id} type="button" onClick={() => item.signalId && openSignal(item.signalId)} className={`workspace-search-result group grid min-h-16 w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-ds-md gap-y-ds-xs border-b border-border p-ds-md text-left hover:bg-secondary focus-visible:bg-secondary sm:grid-cols-[minmax(0,1fr)_auto_auto] ${item.className}`}><span className="min-w-0"><span className="type-label block group-hover:underline">{item.title}</span><span className="type-caption mt-ds-xs block text-muted-foreground">{item.detail}</span></span><span className="type-caption col-start-1 row-start-2 text-muted-foreground sm:col-start-2 sm:row-start-1">Check</span><ArrowUpRight size={16} className="col-start-2 row-start-1 shrink-0 sm:col-start-3" aria-hidden="true" /></button>)}
      {!visible.length && <div className="py-ds-2xl text-center"><Search size={24} className="mx-auto text-muted-foreground" aria-hidden="true" /><h3 className="type-label mt-ds-md">Nothing matches yet</h3><p className="type-body mt-ds-sm text-muted-foreground">Try fewer words, another reference, or a different search area.</p><button type="button" onClick={() => { setQuery(""); setScope("All"); input.current?.focus(); }} className="ds-button ds-button-secondary mt-ds-lg">Reset search</button></div>}
    </div>
    <p id="workspace-search-help" className="type-caption border-t border-border px-ds-lg py-ds-md text-muted-foreground">{allowRecords ? "Tap a result to open it. Keyboard: ↑ ↓ explore · Enter open · Esc close." : "Sign in to the configured workspace to search private records. Esc to close."}</p>
  </dialog>;
}
