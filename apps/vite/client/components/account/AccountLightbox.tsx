import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { lockPageScroll } from "../../lib/page-scroll-lock";
import { createPortal } from "react-dom";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight, ArrowUpRight, Eye, EyeOff, LoaderCircle, LockKeyhole, LogOut, ShieldCheck, UserRound, X } from "lucide-react";
import { accountError, useCustomerAuth } from "../../lib/customer-auth";
import { accountEntryUrl, canUseAccountRedirect } from "../../lib/account-connection";
import { AccountFeedback, type AccountNotice } from "./AccountFeedback";
import { ProfileSettings, type ProfileSection } from "./ProfileSettings";
import { confirmAction } from "../ConfirmDialog";
import "./AccountLightbox.css";

export type AccountMode = "login" | "signup";
type Busy = "email" | "google" | "reset" | "logout" | null;
type Field = "name" | "email" | "password";
const progressCopy = { email: "Signing you in…", google: "Finish signing in with Google", reset: "Requesting your reset link…", logout: "Ending your session…" };

export function AccountLightbox({ initialMode, onClose }: { initialMode: AccountMode; onClose: () => void }) {
  const auth = useCustomerAuth();
  const navigate = useNavigate();
  const dialog = useRef<HTMLDialogElement>(null);
  const titleElement = useRef<HTMLHeadingElement>(null);
  const loginTab = useRef<HTMLButtonElement>(null);
  const signupTab = useRef<HTMLButtonElement>(null);
  const [mode, setMode] = useState<AccountMode | "reset">(initialMode);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  const [profileSection, setProfileSection] = useState<ProfileSection>("details");
  const [profileDirty, setProfileDirty] = useState(false);
  const [profileBusy, setProfileBusy] = useState(false);
  const [sessionEnded, setSessionEnded] = useState(false);
  const lastAccount = useRef<string | null>(null);
  const [busy, setBusy] = useState<Busy>(null);
  const [notice, setNotice] = useState<AccountNotice | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<Field, string>>>({});
  const [resetSent, setResetSent] = useState(false);
  const [resetCooldown, setResetCooldown] = useState(0);
  const [takingLonger, setTakingLonger] = useState(false);
  const [googleRecovery, setGoogleRecovery] = useState(false);
  const active = useRef(true);
  const pending = useRef(false);
  const disabled = Boolean(busy) || profileBusy || auth.initializing || !auth.ready;
  const accessAvailable = auth.ready && !auth.initializing;

  function requestClose() {
    if (profileBusy) return;
    if (!profileDirty) { onClose(); return; }
    void confirmAction({ title: "Discard profile changes?", message: "Discard your unsaved profile changes and close?", confirmLabel: "Discard & close", cancelLabel: "Keep editing", destructive: true }).then((ok) => { if (ok) onClose(); });
  }
  useEffect(() => {
    if (lastAccount.current && !auth.account && !auth.initializing) {
      setSessionEnded(true); setProfileDirty(false); setProfileBusy(false); setPassword("");
      setProfileSection("details"); setMode("login");
    }
    if (auth.account) { setSessionEnded(false); setGoogleRecovery(false); }
    lastAccount.current = auth.account?.uid ?? null;
  }, [auth.account?.uid, auth.initializing]);
  useEffect(() => {
    if (!auth.signInError) return;
    setNotice({ tone: "error", title: "Google sign-in needs another try", detail: auth.signInError, recovery: "email" });
    setGoogleRecovery(true); auth.clearSignInError();
  }, [auth.signInError]);
  useEffect(() => {
    if (!profileDirty && !profileBusy) return;
    const protect = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ""; };
    window.addEventListener("beforeunload", protect);
    return () => window.removeEventListener("beforeunload", protect);
  }, [profileDirty, profileBusy]);
  useEffect(() => {
    active.current = true;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const element = dialog.current;
    element?.showModal();
    titleElement.current?.focus({ preventScroll: true });
    const releaseScroll = lockPageScroll();
    return () => {
      active.current = false; element?.close(); releaseScroll();
      if (previous?.isConnected) previous.focus({ preventScroll: true });
    };
  }, []);
  useEffect(() => {
    if (!resetCooldown) return;
    const timer = window.setTimeout(() => setResetCooldown(value => Math.max(0, value - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [resetCooldown]);
  useEffect(() => {
    setTakingLonger(false);
    if (!busy && !auth.initializing) return;
    const timer = window.setTimeout(() => setTakingLonger(true), 12000);
    return () => window.clearTimeout(timer);
  }, [busy, auth.initializing]);

  function clearField(field: Field) { setFieldErrors(current => ({ ...current, [field]: undefined })); }
  function showFieldErrors(errors: Partial<Record<Field, string>>) {
    setFieldErrors(errors); setNotice(null);
    const first = Object.keys(errors)[0];
    requestAnimationFrame(() => dialog.current?.querySelector<HTMLInputElement>(`[name="${first}"]`)?.focus());
  }
  function switchMode(next: AccountMode | "reset") {
    if (busy || pending.current) return;
    setMode(next); setNotice(null); setFieldErrors({}); setPassword(""); setShowPassword(false); setResetSent(false); setCapsLock(false); setGoogleRecovery(false);
  }
  function tabKey(event: KeyboardEvent<HTMLButtonElement>) {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key) || busy) return;
    event.preventDefault();
    const next = event.key === "Home" ? "login" : event.key === "End" ? "signup" : mode === "login" ? "signup" : "login";
    switchMode(next); (next === "login" ? loginTab : signupTab).current?.focus();
  }
  async function run(action: Exclude<Busy, null>, task: () => Promise<void>) {
    if ((disabled && action !== "logout") || pending.current || profileBusy) return;
    pending.current = true; setBusy(action); setNotice(null); setFieldErrors({});
    try { await task(); }
    catch (failure) {
      if (!active.current) return;
      const code = typeof failure === "object" && failure !== null && "code" in failure ? String(failure.code) : "";
      if (action === "google") setGoogleRecovery(["auth/popup-blocked", "auth/web-storage-unsupported", "auth/operation-not-supported-in-this-environment", "auth/network-request-failed"].includes(code));
      const recovery = code === "auth/email-already-in-use" ? "login" : action === "google" ? "email" : ["auth/invalid-credential", "auth/wrong-password", "auth/user-not-found"].includes(code) && mode === "login" ? "reset" : undefined;
      const titles = { email: mode === "signup" ? "Account couldn’t be created" : "You’re not logged in yet", google: "Google sign-in didn’t finish", reset: "Reset link couldn’t be requested", logout: "You’re still logged in" };
      setNotice({ tone: "error", title: titles[action], detail: accountError(failure), recovery });
    } finally { pending.current = false; if (active.current) setBusy(null); }
  }
  function googleSignIn() {
    setGoogleRecovery(false);
    void run("google", async () => {
      await auth.google();
      if (active.current) { setPassword(""); setNotice({ tone: "success", title: "You’re logged in with Google", detail: "Manage your profile, review your quote, or select Done to keep exploring." }); }
    });
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (disabled || pending.current || (mode === "reset" && resetCooldown > 0)) return;
    const errors: Partial<Record<Field, string>> = {};
    if (mode === "signup" && !name.trim()) errors.name = "Enter your name.";
    const emailInput = event.currentTarget.elements.namedItem("email") as HTMLInputElement | null;
    if (!email.trim()) errors.email = "Enter your email address.";
    else if (emailInput?.validity.typeMismatch) errors.email = "Enter a valid email, such as you@example.com.";
    if (mode !== "reset" && !password) errors.password = mode === "signup" ? "Create a password with at least 8 characters." : "Enter your password, or select Forgot password.";
    else if (mode === "signup" && password.length < 8) errors.password = "Use at least 8 characters for your password.";
    if (Object.keys(errors).length) { showFieldErrors(errors); return; }
    if (mode === "reset") {
      void run("reset", async () => {
        try { await auth.resetPassword(email); }
        catch (failure) {
          const code = typeof failure === "object" && failure !== null && "code" in failure ? String(failure.code) : "";
          if (code !== "auth/user-not-found") throw failure;
        }
        if (active.current) {
          setResetSent(true); setResetCooldown(60);
          setNotice({ tone: "success", title: "Check your inbox", detail: "If this address has an email account, a reset link will arrive shortly. Check spam and use the newest link. Your password hasn’t changed yet." });
        }
      });
    } else if (mode === "signup") {
      void run("email", async () => {
        const result = await auth.signup(name, email, password);
        if (!active.current) return;
        setPassword("");
        const details = [result.verificationSent ? "Open the verification link in your inbox, then check your status in Security." : "The verification email wasn’t sent. Open Security to try again."];
        if (!result.profileSaved) details.push("Your name wasn’t saved; add it in Profile.");
        setNotice({ tone: result.profileSaved && result.verificationSent ? "success" : "warning", title: "Your account is created", detail: details.join(" ") });
      });
    } else {
      void run("email", async () => {
        await auth.login(email, password);
        if (active.current) { setPassword(""); setNotice({ tone: "success", title: "You’re logged in", detail: "Manage your profile, review your quote, or select Done to keep exploring." }); }
      });
    }
  }
  function recover() {
    const recovery = notice?.recovery;
    switchMode(recovery === "reset" ? "reset" : "login");
    requestAnimationFrame(() => dialog.current?.querySelector<HTMLInputElement>(recovery === "reset" || recovery === "email" ? "#account-email" : "#account-password")?.focus());
  }

  const title = auth.account ? "Your Gardenia" : mode === "signup" ? "A lovely beginning" : mode === "reset" ? "Let’s get you back in" : "Welcome back";
  const description = auth.account ? "Your details, preferences and plans, all in one place." : !accessAvailable ? "A place for your details and plans. You’re always welcome to explore without an account." : mode === "signup" ? "Create an account with Google or email. Your next occasion starts here." : mode === "reset" ? "We’ll send a secure link to your email so you can choose a new password." : "A little closer to your next occasion. Log in with Google or your email.";
  const submitLabel = busy === "email" ? mode === "signup" ? "Creating account…" : "Logging in…" : busy === "reset" ? "Requesting reset link…" : mode === "signup" ? "Create account" : mode === "reset" ? resetCooldown ? `Send again in ${resetCooldown}s` : resetSent ? "Send another link" : "Send reset link" : "Log in";
  const progress = busy === "email" && mode === "signup" ? "Creating your account…" : busy ? progressCopy[busy] : "Checking your account…";

  return createPortal(<dialog ref={dialog} id="gardenia-account-dialog" aria-labelledby="gardenia-account-title" aria-describedby="gardenia-account-description"
    onCancel={event => { event.preventDefault(); requestClose(); }} onClose={onClose}
    onClick={event => {
      if (event.target !== event.currentTarget) return;
      const rect = event.currentTarget.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) requestClose();
    }} data-account-state={auth.initializing ? "checking" : auth.connectionError ? "error" : !auth.ready ? "disconnected" : auth.account ? "signed-in" : "signed-out"} className="gardenia-account-dialog bg-background font-body text-foreground">
    <header className="flex items-center justify-between gap-ds-md border-b border-border px-ds-lg py-ds-sm sm:px-ds-xl">
      <p className="type-caption inline-flex items-center gap-ds-sm text-muted-foreground"><UserRound size={16} strokeWidth={1.4} aria-hidden="true" />GARDENIA ACCOUNT</p>
      <button type="button" onClick={requestClose} disabled={profileBusy} aria-label="Close account window" className="type-label inline-flex min-h-11 shrink-0 items-center justify-center gap-ds-sm px-ds-sm text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-50"><span className="hidden sm:inline">Close</span><X size={20} strokeWidth={1.3} aria-hidden="true" /></button>
    </header>
    <div className="account-dialog-body" data-modal-body>
      <div className="account-horizontal-layout grid">
        <section aria-labelledby="gardenia-account-title" className="account-introduction flex min-w-0 flex-col bg-secondary p-ds-lg sm:p-ds-xl lg:p-ds-2xl">
          <p className="type-caption mb-ds-lg text-secondary-foreground">THOUGHTFULLY YOURS</p>
          <h2 ref={titleElement} tabIndex={-1} id="gardenia-account-title" className="account-title type-heading text-3xl text-balance sm:text-4xl lg:text-heading">{title}</h2>
          <p id="gardenia-account-description" className="type-body mt-ds-md max-w-sm text-muted-foreground">{description}</p>
          {auth.account ? <div className="mt-ds-xl border-t border-border pt-ds-lg">
            <p className="type-label break-words">{auth.account.name || "Add your name in Profile"}</p>
            <p className="type-body mt-ds-xs break-words text-muted-foreground">{auth.account.email || "No sign-in email shared"}</p>
            <button type="button" disabled={disabled} onClick={() => setProfileSection("security")} className="type-label mt-ds-sm min-h-11 text-left underline underline-offset-4 disabled:opacity-50">{auth.account.verified ? "Email verified · Manage security" : "Verify your email in Security"}</button>
            <nav aria-label="Account destinations" className="mt-ds-md grid gap-ds-sm border-t border-border pt-ds-md">
              <Link to="/quote" onClick={event => { if (profileBusy) { event.preventDefault(); return; } if (!profileDirty) { onClose(); return; } event.preventDefault(); void confirmAction({ title: "Discard profile changes?", message: "Discard unsaved profile changes and review your quote?", confirmLabel: "Open quote", cancelLabel: "Keep editing", destructive: true }).then((ok) => { if (ok) { onClose(); navigate("/quote"); } }); }} className="type-label inline-flex min-h-11 items-center justify-between gap-ds-sm underline underline-offset-4">My rental quote<ArrowUpRight size={16} aria-hidden="true" /></Link>
              <Link to="/dashboard" onClick={event => { if (profileBusy) { event.preventDefault(); return; } if (!profileDirty) { onClose(); return; } event.preventDefault(); void confirmAction({ title: "Discard profile changes?", message: "Discard unsaved profile changes and open the studio?", confirmLabel: "Open studio", cancelLabel: "Keep editing", destructive: true }).then((ok) => { if (ok) { onClose(); navigate("/dashboard"); } }); }} className="type-label inline-flex min-h-11 items-center justify-between gap-ds-sm underline underline-offset-4">Studio dashboard<ArrowUpRight size={16} aria-hidden="true" /></Link>
              <p className="type-caption text-muted-foreground">For the Gardenia team. Studio sign-in and permissions are separate.</p>
            </nav>
          </div> : <div className="mt-ds-xl border-t border-border pt-ds-lg">
            <h3 className="type-label">Just looking? Make yourself at home.</h3>
            <p className="type-body mt-ds-sm text-muted-foreground">Browse the collection and build your rental quote. No account required.</p>
            <nav aria-label="Continue without an account" className="mt-ds-md flex flex-col gap-ds-xs">
              <Link to="/rentals" onClick={onClose} className="type-label flex min-h-12 items-center justify-between gap-ds-md border-b border-border">Explore rentals<ArrowUpRight size={17} aria-hidden="true" /></Link>
              <Link to="/quote" onClick={onClose} className="type-label flex min-h-12 items-center justify-between gap-ds-md">Review my quote<ArrowUpRight size={17} aria-hidden="true" /></Link>
            </nav>
          </div>}
        </section>
        <div className="account-form-column min-w-0 p-ds-lg sm:p-ds-xl lg:p-ds-2xl">
          {notice && <AccountFeedback notice={notice}>
            {notice.recovery && accessAvailable && !auth.account && <button type="button" disabled={Boolean(busy)} onClick={recover} className="type-label mt-ds-sm min-h-11 underline underline-offset-4 disabled:opacity-50">{notice.recovery === "login" ? "Log in instead" : notice.recovery === "reset" ? "Reset password" : "Use email instead"}</button>}
          </AccountFeedback>}
          {googleRecovery && accessAvailable && !auth.account && <div className="mb-ds-lg border border-border bg-secondary p-ds-md">
            <p className="type-body text-muted-foreground">Having trouble with the Google window?</p>
            <a href={accountEntryUrl()} target="_blank" rel="noopener noreferrer" className="type-label mt-ds-sm inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4">Open sign-in in a new tab<ArrowUpRight size={15} aria-hidden="true" /></a>
            {canUseAccountRedirect() && <button type="button" disabled={disabled} onClick={() => void run("google", auth.googleRedirect)} className="type-label flex min-h-11 items-center text-left underline underline-offset-4 disabled:opacity-50">Continue with Google in this tab</button>}
            <p className="type-caption mt-ds-xs text-muted-foreground">Your browser’s storage and Firebase’s authorized domains must allow sign-in. This does not bypass access controls.</p>
          </div>}
          {auth.initializing ? <div className="space-y-ds-md py-ds-xl" role="status">
            <LoaderCircle size={24} strokeWidth={1.4} className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
            <h3 className="type-label">Checking your account…</h3>
            <p className="type-body text-muted-foreground">{takingLonger ? "This is taking longer than usual. You can close this window and keep browsing." : "We’re checking for an existing session. You don’t need to sign in again just yet."}</p>
          </div> : !auth.ready ? <section aria-labelledby="account-connection-title" className="space-y-ds-lg">
            <span className="type-caption inline-flex items-center gap-ds-sm border border-border bg-muted px-ds-sm py-ds-xs"><LockKeyhole size={14} aria-hidden="true" />{auth.connectionError ? "CONNECTION NEEDS ATTENTION" : "NOT CONNECTED"}</span>
            <h3 id="account-connection-title" className="type-heading text-3xl sm:text-4xl">{auth.connectionError ? "Let’s reconnect" : "An account can wait"}</h3>
            <p role={auth.connectionError ? "alert" : "status"} className="type-body text-muted-foreground">{auth.connectionError || "Google sign-in, email accounts and password reset aren’t connected on this site yet. You can still plan with Gardenia without signing in."}</p>
            {auth.connectionError && <button type="button" onClick={() => { setNotice(null); auth.retryConnection(); }} className="ds-button ds-button-primary min-h-12 w-full">Try connection again</button>}
            <Link to="/contact" onClick={onClose} className="ds-button ds-button-secondary min-h-12 w-full gap-ds-sm">Contact the studio<ArrowUpRight size={16} aria-hidden="true" /></Link>
            <details className="border-t border-border pt-ds-md">
              <summary className="type-caption min-h-11 cursor-pointer text-muted-foreground">Setting up Gardenia?</summary>
              <p className="type-body mt-ds-sm text-muted-foreground">Add the public Firebase web configuration, enable Google and Email/Password, and authorize this site’s domain.</p>
              <Link to="/dashboard/data#customer-access" onClick={onClose} className="type-label mt-ds-sm inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4">Open account setup<ArrowUpRight size={15} aria-hidden="true" /></Link>
            </details>
          </section> : auth.account ? <ProfileSettings key={auth.account.uid} section={profileSection} onSectionChange={setProfileSection} onDirtyChange={setProfileDirty} onBusyChange={setProfileBusy} disabled={disabled} /> : <div className="ds-tabs">
            {sessionEnded && !notice && <AccountFeedback focus={false} notice={{ tone: "info", title: "You’re signed out", detail: "Log in again to edit your profile, or keep browsing without an account. Unsaved profile changes were not saved." }} />}
            {mode !== "reset" ? <div role="tablist" aria-label="Account access" className="ds-tab-list mb-ds-lg">
              <button ref={loginTab} type="button" role="tab" id="account-login-tab" aria-selected={mode === "login"} aria-controls="account-form-panel" tabIndex={mode === "login" ? 0 : -1} disabled={Boolean(busy)} onKeyDown={tabKey} onClick={() => switchMode("login")} className="ds-tab min-h-12 flex-1">Log in</button>
              <button ref={signupTab} type="button" role="tab" id="account-signup-tab" aria-selected={mode === "signup"} aria-controls="account-form-panel" tabIndex={mode === "signup" ? 0 : -1} disabled={Boolean(busy)} onKeyDown={tabKey} onClick={() => switchMode("signup")} className="ds-tab min-h-12 flex-1">Create account</button>
            </div> : <button type="button" disabled={Boolean(busy)} onClick={() => { switchMode("login"); requestAnimationFrame(() => loginTab.current?.focus()); }} className="type-label mb-ds-lg inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4 disabled:opacity-50"><ArrowLeft size={16} aria-hidden="true" />Back to log in</button>}
            <div id="account-form-panel" role={mode === "reset" ? undefined : "tabpanel"} aria-labelledby={mode === "reset" ? "gardenia-account-title" : mode === "login" ? "account-login-tab" : "account-signup-tab"} aria-busy={Boolean(busy)} className="ds-tab-panel">
              {mode !== "reset" && <>
                <button type="button" disabled={disabled} data-loading={busy === "google"} onClick={googleSignIn} className="ds-button ds-button-secondary min-h-12 w-full gap-ds-sm">
                  {busy === "google" ? <LoaderCircle size={18} className="animate-spin motion-reduce:animate-none" aria-hidden="true" /> : <UserRound size={18} strokeWidth={1.5} aria-hidden="true" />}<span>{busy === "google" ? "Connecting to Google…" : "Continue with Google"}</span>
                </button>
                <div className="my-ds-lg flex items-center gap-ds-md"><span aria-hidden="true" className="h-px flex-1 bg-border" /><p className="type-caption shrink-0 text-muted-foreground">or continue with email</p><span aria-hidden="true" className="h-px flex-1 bg-border" /></div>
              </>}
              <form id="gardenia-account-form" onSubmit={submit} noValidate className="grid gap-ds-lg">
                {mode === "signup" && <div className="ds-field min-w-0">
                  <label htmlFor="account-name" className="ds-field-label">Full name</label>
                  <input id="account-name" name="name" autoComplete="name" required maxLength={100} value={name} onChange={event => { setName(event.target.value); clearField("name"); }} disabled={disabled} aria-invalid={Boolean(fieldErrors.name)} aria-describedby={fieldErrors.name ? "account-name-error" : undefined} placeholder="Your name" className="ds-input min-h-12 w-full aria-invalid:border-destructive" />
                  {fieldErrors.name && <p id="account-name-error" className="type-caption text-destructive">{fieldErrors.name}</p>}
                </div>}
                <div className="ds-field min-w-0">
                  <label htmlFor="account-email" className="ds-field-label">Email address</label>
                  <input id="account-email" name="email" type="email" inputMode="email" autoComplete="email" autoCapitalize="none" spellCheck={false} required maxLength={254} value={email} onChange={event => { setEmail(event.target.value); clearField("email"); if (mode === "reset") { setResetSent(false); setNotice(null); } }} disabled={disabled} aria-invalid={Boolean(fieldErrors.email)} aria-describedby={fieldErrors.email ? "account-email-error" : undefined} placeholder="you@example.com" className="ds-input min-h-12 w-full aria-invalid:border-destructive" />
                  {fieldErrors.email && <p id="account-email-error" className="type-caption text-destructive">{fieldErrors.email}</p>}
                </div>
                {mode !== "reset" && <div className="ds-field min-w-0">
                  <div className="flex flex-wrap items-center justify-between gap-ds-sm"><label htmlFor="account-password" className="ds-field-label">Password</label>
                    {mode === "login" && <button type="button" disabled={Boolean(busy)} onClick={() => { switchMode("reset"); requestAnimationFrame(() => dialog.current?.querySelector<HTMLInputElement>("#account-email")?.focus()); }} className="type-caption min-h-11 text-muted-foreground underline underline-offset-4 hover:text-foreground disabled:opacity-50">Forgot password?</button>}
                  </div>
                  <div className="relative">
                    <input id="account-password" name="password" type={showPassword ? "text" : "password"} autoComplete={mode === "signup" ? "new-password" : "current-password"} required minLength={mode === "signup" ? 8 : undefined} maxLength={128} value={password} onChange={event => { setPassword(event.target.value); clearField("password"); }} onKeyUp={event => setCapsLock(event.getModifierState("CapsLock"))} onBlur={() => setCapsLock(false)} disabled={disabled} aria-invalid={Boolean(fieldErrors.password)} aria-describedby={[fieldErrors.password ? "account-password-error" : mode === "signup" ? "account-password-help" : "", capsLock ? "account-caps-lock" : ""].filter(Boolean).join(" ") || undefined} className="ds-input account-password-input min-h-12 w-full aria-invalid:border-destructive" />
                    <button type="button" disabled={disabled} onClick={() => setShowPassword(value => !value)} aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword} aria-controls="account-password" className="absolute inset-y-0 right-0 flex min-h-11 w-12 items-center justify-center text-muted-foreground hover:text-foreground disabled:opacity-50">{showPassword ? <EyeOff size={18} strokeWidth={1.4} aria-hidden="true" /> : <Eye size={18} strokeWidth={1.4} aria-hidden="true" />}</button>
                  </div>
                  {capsLock && <p id="account-caps-lock" role="status" className="type-caption text-warning-foreground">Caps Lock is on.</p>}
                  {fieldErrors.password ? <p id="account-password-error" className="type-caption text-destructive">{fieldErrors.password}</p> : mode === "signup" && <p id="account-password-help" className="type-caption text-muted-foreground">At least 8 characters. Choose a unique password.</p>}
                </div>}
                <button type="submit" disabled={disabled || (mode === "reset" && resetCooldown > 0)} data-loading={busy === "email" || busy === "reset"} className="ds-button ds-button-primary min-h-12 w-full gap-ds-sm">
                  {(busy === "email" || busy === "reset") ? <LoaderCircle size={16} className="animate-spin motion-reduce:animate-none" aria-hidden="true" /> : <ArrowRight size={17} aria-hidden="true" />}<span>{submitLabel}</span>
                </button>
              </form>
              {busy && <div role="status" aria-live="polite" aria-atomic="true" className="mt-ds-md">
                <p className="type-label">{progress}</p>
                <p className="type-caption mt-ds-xs text-muted-foreground">{takingLonger ? "Still waiting. You can close this window; closing it won’t cancel a request already sent." : busy === "google" ? "Check the Google window, including behind your browser." : "Please wait while your request finishes."}</p>
              </div>}
              {mode === "signup" && <p className="type-caption mt-ds-md text-muted-foreground">No event is booked and no marketing subscription is added when you create an account.</p>}
            </div>
          </div>}
        </div>
      </div>
    </div>
    <footer className="account-dialog-footer flex flex-wrap items-center justify-between gap-ds-md border-t border-border bg-background px-ds-lg py-ds-md sm:px-ds-xl">
      <Link to="/contact" onClick={event => { if (profileBusy) { event.preventDefault(); return; } if (!profileDirty) { onClose(); return; } event.preventDefault(); void confirmAction({ title: "Discard profile changes?", message: "Discard unsaved profile changes and contact Gardenia?", confirmLabel: "Open contact", cancelLabel: "Keep editing", destructive: true }).then((ok) => { if (ok) { onClose(); navigate("/contact"); } }); }} className="type-caption inline-flex min-h-11 items-center gap-ds-sm text-muted-foreground underline underline-offset-4 hover:text-foreground">Need a hand? Contact Gardenia<ArrowUpRight size={14} aria-hidden="true" /></Link>
      {auth.account && !auth.initializing ? <div className="account-profile-actions flex flex-wrap gap-ds-sm">
        <button type="button" disabled={Boolean(busy) || profileBusy} data-loading={busy === "logout"} onClick={() => {
          const doLogout = () => {
            void run("logout", async () => {
              await auth.logout();
              if (active.current) { setMode("login"); setEmail(""); setName(""); setPassword(""); setProfileDirty(false); setNotice({ tone: "success", title: "You’re logged out", detail: "Your customer session has ended. Device-only details remain in this browser. You can keep browsing without an account." }); }
            });
          };
          if (!profileDirty) { doLogout(); return; }
          void confirmAction({ title: "Log out and discard changes?", message: "Discard unsaved profile changes and log out?", confirmLabel: "Log out", cancelLabel: "Keep editing", destructive: true }).then((ok) => { if (ok) doLogout(); });
        }} className="ds-button ds-button-secondary min-h-12 gap-ds-sm">{busy === "logout" ? <LoaderCircle size={16} className="animate-spin motion-reduce:animate-none" aria-hidden="true" /> : <LogOut size={16} aria-hidden="true" />}<span>{busy === "logout" ? "Logging out…" : "Log out"}</span></button>
        {profileDirty ? <button type="submit" form="gardenia-profile-form" disabled={disabled} className="ds-button ds-button-primary min-h-12 gap-ds-sm">{profileBusy && <LoaderCircle size={16} className="animate-spin motion-reduce:animate-none" aria-hidden="true" />}<span>{profileBusy ? "Saving changes…" : "Save profile changes"}</span></button> : <button type="button" disabled={profileBusy} onClick={requestClose} className="ds-button ds-button-primary min-h-12">Done</button>}
      </div> : <p className="type-caption inline-flex items-center gap-ds-sm text-muted-foreground"><ShieldCheck size={16} strokeWidth={1.4} aria-hidden="true" /><span>{auth.ready ? "Secure sign-in with Firebase" : "Your quote doesn’t require an account"}</span></p>}
    </footer>
  </dialog>, document.body);
}
