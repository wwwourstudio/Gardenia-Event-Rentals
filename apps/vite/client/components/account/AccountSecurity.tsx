import { useEffect, useRef, useState } from "react";
import { CheckCircle2, LoaderCircle, Mail, ShieldCheck } from "lucide-react";
import { accountError, useCustomerAuth } from "../../lib/customer-auth";
import { AccountFeedback, type AccountNotice } from "./AccountFeedback";

export function AccountSecurity({ onBusyChange }: { onBusyChange: (busy: boolean) => void }) {
  const auth = useCustomerAuth();
  const [busy, setBusy] = useState<"verify" | "check" | "reset" | null>(null);
  const [notice, setNotice] = useState<AccountNotice | null>(null);
  const [verifyUntil, setVerifyUntil] = useState(0);
  const [resetUntil, setResetUntil] = useState(0);
  const [now, setNow] = useState(Date.now());
  const lock = useRef(false);
  const mounted = useRef(true);
  const account = auth.account;
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  useEffect(() => {
    if (verifyUntil <= now && resetUntil <= now) return;
    const timer = window.setTimeout(() => setNow(Date.now()), 1000);
    return () => window.clearTimeout(timer);
  }, [now, verifyUntil, resetUntil]);
  const verifyWait = Math.max(0, Math.ceil((verifyUntil - now) / 1000));
  const resetWait = Math.max(0, Math.ceil((resetUntil - now) / 1000));
  const disabled = !!busy || !auth.ready || auth.initializing;
  async function run(action: "verify" | "check" | "reset") {
    if (disabled || lock.current || !account || (action === "verify" && verifyWait) || (action === "reset" && resetWait)) return;
    lock.current = true; setBusy(action); onBusyChange(true); setNotice(null);
    try {
      if (action === "verify") {
        await auth.verifyEmail();
        if (mounted.current) {
          setVerifyUntil(Date.now() + 60000); setNow(Date.now());
          setNotice({ tone: "success", title: "Verification email sent", detail: `Check ${account.email}, including spam. Open the newest verification link, return here, then select Check verification. Sending an email does not verify your address.` });
        }
      } else if (action === "check") {
        const verified = await auth.refreshAccount();
        if (mounted.current) setNotice({ tone: verified ? "success" : "info", title: verified ? "Email verification complete" : "Still waiting for verification", detail: verified ? "Your email address is verified. No further action is needed." : "Open the newest link in your inbox first. If you just verified, wait a moment and check again, or resend the email below." });
      } else {
        await auth.resetPassword(account.email);
        if (mounted.current) {
          setResetUntil(Date.now() + 60000); setNow(Date.now());
          setNotice({ tone: "success", title: "Password reset requested", detail: `If email sign-in is available for ${account.email}, a reset link will arrive there. Check spam, use the newest link, then log in with your new password. Your password has not changed yet.` });
        }
      }
    } catch (failure) {
      if (mounted.current) setNotice({ tone: "error", title: action === "check" ? "Verification couldn’t be checked" : action === "reset" ? "Reset request didn’t finish" : "Verification email wasn’t sent", detail: accountError(failure) });
    } finally {
      lock.current = false;
      if (mounted.current) { setBusy(null); onBusyChange(false); }
    }
  }
  if (!account) return null;
  return <section aria-labelledby="account-security-title" aria-busy={!!busy} className="space-y-ds-md">
    <div><h3 id="account-security-title" className="type-label flex items-center gap-ds-sm"><ShieldCheck size={18} aria-hidden="true" />Sign-in & security</h3><p className="type-body mt-ds-xs text-muted-foreground">Use the newest email link. Never share your password or a reset link.</p></div>
    {notice && <AccountFeedback notice={notice} />}
    <div className="border border-border p-ds-md">
      <h4 className="type-label">Sign-in email</h4>
      <p className="type-body mt-ds-xs break-words">{account.email || "No sign-in email shared"}</p>
      <p className="type-caption mt-ds-xs text-muted-foreground">Your contact email in Profile does not change this address. Contact Gardenia if you no longer have access.</p>
      <p data-verified={account.verified} className="type-label mt-ds-md flex items-center gap-ds-sm text-muted-foreground data-[verified=true]:text-success-foreground">{account.verified ? <CheckCircle2 size={17} aria-hidden="true" /> : <Mail size={17} aria-hidden="true" />}<span>{account.verified ? "Email verified" : "Email verification needed"}</span></p>
      {!account.verified && account.email && <div className="mt-ds-sm flex flex-wrap items-center gap-ds-sm">
        <button type="button" disabled={disabled || verifyWait > 0} onClick={() => void run("verify")} className="ds-button ds-button-secondary min-h-12 gap-ds-sm">{busy === "verify" && <LoaderCircle size={16} className="animate-spin motion-reduce:animate-none" aria-hidden="true" />}<span>{busy === "verify" ? "Sending verification…" : verifyWait ? `Resend in ${verifyWait}s` : "Send verification email"}</span></button>
        <button type="button" disabled={disabled} onClick={() => void run("check")} className="type-label min-h-11 underline underline-offset-4 disabled:opacity-50">{busy === "check" ? "Checking…" : "Check verification"}</button>
      </div>}
    </div>
    <div className="border border-border p-ds-md">
      <h4 className="type-label">Password & sign-in method</h4>
      <p className="type-body mt-ds-xs text-muted-foreground">{account.providers.includes("password") ? "We’ll email a secure link to your sign-in address. Your current password is never shown or requested here." : "You use a provider such as Google. Manage that password with your provider; resetting a Gardenia password does not change your Google password."}</p>
      {account.email && account.providers.includes("password") && <button type="button" disabled={disabled || resetWait > 0} onClick={() => void run("reset")} className="ds-button ds-button-secondary mt-ds-md min-h-12 gap-ds-sm">{busy === "reset" && <LoaderCircle size={16} className="animate-spin motion-reduce:animate-none" aria-hidden="true" />}<span>{busy === "reset" ? "Requesting reset…" : resetWait ? `Request again in ${resetWait}s` : "Email a password reset link"}</span></button>}
    </div>
    <p className="type-caption text-muted-foreground">Customer sign-in and the studio dashboard have separate sessions and permissions. Logging out here ends only your customer session.</p>
  </section>;
}
