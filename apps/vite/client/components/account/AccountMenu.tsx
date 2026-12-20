import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowUpRight, ChevronDown, LayoutDashboard, LoaderCircle, UserRound } from "lucide-react";
import { useCustomerAuth } from "../../lib/customer-auth";
import type { AccountMode } from "./AccountLightbox";
import "./AccountMenu.css";

export function AccountMenu({ onOpenAccount }: { onOpenAccount: (mode: AccountMode) => void }) {
  const { account, initializing, ready, connectionError } = useCustomerAuth();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const { pathname } = useLocation();
  useEffect(() => { setOpen(false); }, [pathname]);
  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);
  const access = (mode: AccountMode) => { setOpen(false); trigger.current?.focus({ preventScroll: true }); onOpenAccount(mode); };
  return <div ref={root} className="account-menu ds-menu relative" onBlur={event => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOpen(false);
  }} onKeyDown={event => {
    if (event.key === "Escape" && open) { event.preventDefault(); event.stopPropagation(); setOpen(false); trigger.current?.focus(); }
    if (event.key === "ArrowDown" && event.target === trigger.current) {
      event.preventDefault(); setOpen(true);
      requestAnimationFrame(() => root.current?.querySelector<HTMLElement>("nav button, nav a")?.focus());
    }
  }}>
    <button ref={trigger} type="button" onClick={() => setOpen(value => !value)} aria-expanded={open} aria-controls="gardenia-account-menu" className="ds-menu-trigger type-caption inline-flex min-h-11 items-center gap-ds-sm hover:underline hover:underline-offset-4">
      {initializing ? <LoaderCircle size={15} className="animate-spin motion-reduce:animate-none" aria-hidden="true" /> : <UserRound size={15} strokeWidth={1.5} aria-hidden="true" />}<span>{initializing ? "Checking account…" : account ? "My account" : "Account"}</span><ChevronDown size={13} aria-hidden="true" />
    </button>
    {open && <div id="gardenia-account-menu" className="account-menu-popover ds-menu-popover absolute right-0 top-full z-50 border border-border bg-popover p-ds-lg text-popover-foreground">
      <p className="type-label break-words">{account ? account.name || "Your Gardenia account" : "Your Gardenia account"}</p>
      <p className="type-caption mt-ds-xs break-words text-muted-foreground">{initializing ? "Checking your sign-in status. You can keep browsing." : account ? account.email || "No email address shared." : connectionError ? "We couldn’t check your session. View account status to retry." : !ready ? "Account access is not connected. You can still browse rentals and contact us." : "Log in or create a customer account."}</p>
      <nav aria-label="Customer account" className="mt-ds-md grid gap-ds-sm">
        {initializing || !ready ? <>
          <button type="button" onClick={() => access("login")} className="ds-button ds-button-primary min-h-12 w-full">View account status</button>
          <Link to="/quote" onClick={() => setOpen(false)} className="ds-button ds-button-secondary min-h-12 w-full">Review my rental quote</Link>
        </> : account ? <>
          <button type="button" onClick={() => access("login")} className="ds-button ds-button-primary w-full gap-ds-sm"><UserRound size={16} aria-hidden="true" />Profile & settings</button>
          <Link to="/quote" onClick={() => setOpen(false)} className="ds-button ds-button-secondary w-full">Review my rental quote</Link>
        </> : <>
          <button type="button" onClick={() => access("login")} className="ds-button ds-button-primary w-full">Log in</button>
          <button type="button" onClick={() => access("signup")} className="ds-button ds-button-secondary w-full">Create an account</button>
        </>}
      </nav>
      <div className="mt-ds-lg border-t border-border pt-ds-md">
        <Link to="/dashboard" onClick={() => setOpen(false)} className="ds-menu-item type-label flex min-h-11 items-center justify-between gap-ds-md"><span className="inline-flex items-center gap-ds-sm"><LayoutDashboard size={16} aria-hidden="true" />Studio dashboard</span><ArrowUpRight size={15} aria-hidden="true" /></Link>
        <p className="type-caption mt-ds-xs text-muted-foreground">For the Gardenia team. Studio access is separate from customer sign-in.</p>
      </div>
    </div>}
  </div>;
}
