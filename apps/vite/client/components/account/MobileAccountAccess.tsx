import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, CircleAlert, LoaderCircle, LogOut, UserRound } from "lucide-react";
import { accountError, useCustomerAuth } from "../../lib/customer-auth";
import type { AccountMode } from "./AccountLightbox";

type Props = { onOpenAccount: (mode: AccountMode) => void; onNavigate: () => void };

export function MobileAccountAccess({ onOpenAccount, onNavigate }: Props) {
  const { account, initializing, ready, connectionError, retryConnection, logout } = useCustomerAuth();
  const [signingOut, setSigningOut] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [failed, setFailed] = useState(false);
  const pending = useRef(false);
  const mounted = useRef(true);
  const profileButton = useRef<HTMLButtonElement>(null);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  useEffect(() => { if (account) { setFeedback(""); setFailed(false); } }, [account?.uid]);

  const signOut = async () => {
    if (pending.current) return;
    pending.current = true; setSigningOut(true); setFeedback(""); setFailed(false);
    try {
      await logout();
      if (mounted.current) {
        setFeedback("You’re signed out. You can keep browsing and review your rental quote.");
        requestAnimationFrame(() => document.getElementById("mobile-account-login")?.focus({ preventScroll: true }));
      }
    } catch (error) {
      if (mounted.current) { setFailed(true); setFeedback(accountError(error)); profileButton.current?.focus({ preventScroll: true }); }
    } finally {
      pending.current = false;
      if (mounted.current) setSigningOut(false);
    }
  };

  return <section aria-labelledby="mobile-account-title" aria-busy={initializing || signingOut} className="navigation-account mt-ds-lg border-t border-border pt-ds-lg">
    <div className="mb-ds-sm flex items-center gap-ds-sm">
      {initializing ? <LoaderCircle size={18} className="shrink-0 animate-spin motion-reduce:animate-none" aria-hidden="true" /> : connectionError ? <CircleAlert size={18} className="shrink-0 text-destructive" aria-hidden="true" /> : <UserRound size={18} className="shrink-0" aria-hidden="true" />}
      <h3 id="mobile-account-title" className="type-label">Your Gardenia account</h3>
    </div>
    {initializing ? <>
      <p role="status" className="type-body text-muted-foreground">Checking your account…</p>
      <p className="type-caption mt-ds-xs text-muted-foreground">You can keep browsing while we check your session.</p>
      <button type="button" onClick={() => onOpenAccount("login")} className="ds-button ds-button-secondary mt-ds-md min-h-12 w-full">View account status</button>
    </> : connectionError ? <>
      <p role="alert" className="type-body text-destructive">We couldn’t check your session.</p>
      <p className="type-caption mt-ds-xs text-muted-foreground">Check your connection and try again. Your sign-in status is unknown.</p>
      <button type="button" onClick={retryConnection} className="ds-button ds-button-primary mt-ds-md min-h-12 w-full">Try connection again</button>
      <Link to="/contact" onClick={onNavigate} className="type-label mt-ds-sm inline-flex min-h-12 items-center gap-ds-sm underline underline-offset-4">Get account help<ArrowUpRight size={15} aria-hidden="true" /></Link>
    </> : !ready ? <>
      <p className="type-body text-muted-foreground">Account access is not connected.</p>
      <p className="type-caption mt-ds-xs text-muted-foreground">You can browse, build a rental quote, and contact the studio without signing in.</p>
      <Link to="/contact" onClick={onNavigate} className="ds-button ds-button-secondary mt-ds-md min-h-12 w-full">Contact the studio</Link>
    </> : account ? <>
      <p className="type-body break-words">{account.name || "Welcome to Gardenia"}</p>
      <p className="type-caption mt-ds-xs break-words text-muted-foreground">{account.email || "Manage your details in Profile & settings."}</p>
      <p className="type-caption mt-ds-sm text-muted-foreground">{account.verified ? "Email verified" : "Email not verified · Review in profile settings"}</p>
      <div className="mt-ds-md grid gap-ds-sm">
        <button ref={profileButton} type="button" disabled={signingOut} onClick={() => onOpenAccount("login")} className="ds-button ds-button-primary min-h-12 w-full">Profile & settings</button>
        <button type="button" disabled={signingOut} onClick={() => void signOut()} className="ds-button ds-button-secondary min-h-12 w-full gap-ds-sm">{signingOut ? <LoaderCircle size={16} className="shrink-0 animate-spin motion-reduce:animate-none" aria-hidden="true" /> : <LogOut size={16} aria-hidden="true" />}<span>{signingOut ? "Signing out…" : failed ? "Try signing out again" : "Sign out"}</span></button>
      </div>
    </> : <>
      <p className="type-caption text-muted-foreground">You’re browsing signed out. Log in to manage your profile, or continue without an account.</p>
      <div className="mt-ds-md grid grid-cols-2 gap-ds-sm">
        <button id="mobile-account-login" type="button" onClick={() => onOpenAccount("login")} className="ds-button ds-button-primary min-h-12 w-full">Log in</button>
        <button type="button" onClick={() => onOpenAccount("signup")} className="ds-button ds-button-secondary min-h-12 w-full">Sign up</button>
      </div>
    </>}
    {feedback && <p role={failed ? "alert" : "status"} data-error={failed} className="type-body mt-ds-md text-muted-foreground data-[error=true]:text-destructive">{feedback}</p>}
    <Link to="/quote" onClick={onNavigate} className="type-label mt-ds-sm flex min-h-12 items-center justify-between gap-ds-md underline underline-offset-4">Review my rental quote<ArrowUpRight size={16} className="shrink-0" aria-hidden="true" /></Link>
    <div className="mt-ds-md border-t border-border pt-ds-sm">
      <Link to="/dashboard" onClick={onNavigate} className="type-caption flex min-h-12 items-center justify-between gap-ds-sm text-muted-foreground underline underline-offset-4">Team dashboard<ArrowUpRight size={14} className="shrink-0" aria-hidden="true" /></Link>
      <p className="type-caption text-muted-foreground">For the Gardenia team. Studio access is separate.</p>
    </div>
  </section>;
}
