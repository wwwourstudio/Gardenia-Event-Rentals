import type { MouseEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowUpRight, History } from "lucide-react";
import { displayDate, useRentals } from "../../lib/rental-store";
import { confirmAction } from "../ConfirmDialog";

export function RelatedCustomerRecords({ email, excludeOrderId, hasUnsaved }: { email: string; excludeOrderId?: string; hasUnsaved: boolean }) {
  const { orders } = useRentals();
  const navigate = useNavigate();
  const contact = email.trim().toLowerCase();
  const related = orders.filter(order => !order.sample && order.id !== excludeOrderId && !!contact && order.email.trim().toLowerCase() === contact).sort((a, b) => b.date.localeCompare(a.date));
  if (!contact) return null;
  const confirmNavigation = (event: MouseEvent<HTMLAnchorElement>) => {
    if (!hasUnsaved) return;
    event.preventDefault();
    const target = new URL(event.currentTarget.href, window.location.href);
    void confirmAction({ title: "Discard unsaved drafts?", message: "Leave this request and discard unsaved notes and reply edits?", confirmLabel: "Leave request", cancelLabel: "Stay here", destructive: true }).then((ok) => {
      if (ok) navigate(`${target.pathname}${target.search}${target.hash}`);
    });
  };
  return <details className="border-b border-border bg-secondary/40">
    <summary className="type-label min-h-12 cursor-pointer p-ds-lg"><span className="inline-flex items-center gap-ds-sm"><History size={16} aria-hidden="true" /><span>{`Client context · ${related.length} related ${related.length === 1 ? "order" : "orders"}`}</span></span></summary>
    <div className="px-ds-lg pb-ds-lg"><p className="type-body text-muted-foreground">Same-email records can inform a personal reply. Confirm the contact and occasion; records are never merged automatically.</p>
      {related.length > 0 && <ul className="mt-ds-md divide-y divide-border border-y border-border">{related.slice(0, 4).map((order, index) => <li key={order.id} className="related-customer-order"><Link to={`/dashboard/orders?order=${encodeURIComponent(order.id)}`} onClick={confirmNavigation} className="group flex min-h-16 items-center justify-between gap-ds-md py-ds-md"><div><span className="type-label block group-hover:underline">{order.id}</span><span className="type-caption mt-ds-xs block text-muted-foreground">{`${displayDate(order.date)} · ${order.status}`}</span></div><ArrowUpRight size={15} className="shrink-0" aria-hidden="true" /></Link></li>)}</ul>}
      <Link to={`/dashboard/clients?q=${encodeURIComponent(email)}`} onClick={confirmNavigation} className="type-label mt-ds-sm inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4">Find this contact in the client book<ArrowUpRight size={15} aria-hidden="true" /></Link>
    </div>
  </details>;
}
