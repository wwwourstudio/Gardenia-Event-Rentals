import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { getApps, initializeApp } from "firebase/app";
import { createUserWithEmailAndPassword, getAuth, getRedirectResult, GoogleAuthProvider, onAuthStateChanged, sendEmailVerification, sendPasswordResetEmail, signInWithEmailAndPassword, signInWithPopup, signInWithRedirect, signOut, updateProfile, type User } from "firebase/auth";
import { accountConnection, accountEntryUrl, canUseAccountRedirect, customerAppName } from "./account-connection";
import { useStudio } from "./studio-store";

type Account = { uid: string; name: string; email: string; verified: boolean; providers: string[] };
const snapshot = (user: User | null): Account | null => user ? { uid: user.uid, name: user.displayName ?? "", email: user.email ?? "", verified: user.emailVerified, providers: user.providerData.map(provider => provider.providerId) } : null;
const codedError = (code: string) => Object.assign(new Error(code), { code });

export function accountError(error: unknown): string {
  const code = typeof error === "object" && error !== null && "code" in error ? String(error.code) : "";
  switch (code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found": return "Check your email and password, or request a password reset. Your details have been kept here.";
    case "auth/email-already-in-use": return "An account already uses this email. Log in or reset your password instead.";
    case "auth/weak-password": return "Choose a stronger password with at least 8 characters.";
    case "auth/password-does-not-meet-requirements": return "Try a longer password with uppercase, lowercase, numbers and symbols.";
    case "auth/invalid-email": return "Enter a valid email address.";
    case "auth/missing-password": return "Enter your password, or use Forgot password.";
    case "auth/requires-recent-login": return "For your security, log out and log in again, then retry this change.";
    case "auth/user-token-expired":
    case "auth/invalid-user-token":
    case "auth/session-expired": return "Your session has ended. Log in again to continue. Keep any unsaved details open until you’re ready to leave.";
    case "auth/expired-action-code": return "This email link has expired. Request a new link and use only the newest email.";
    case "auth/invalid-action-code": return "This link has already been used or is no longer valid. Check your verification status, or request a new link.";
    case "auth/popup-closed-by-user":
    case "auth/cancelled-popup-request": return "The Google window was closed before sign-in finished. Try again or use email.";
    case "auth/popup-pending": return "A Google sign-in is already open. Finish or close that window before trying again.";
    case "auth/popup-blocked": return "Your browser blocked the Google window. Allow pop-ups, or open this site in a new tab and sign in there.";
    case "auth/web-storage-unsupported": return "Your browser is blocking the storage needed for sign-in. Allow site storage, or try a regular browser tab.";
    case "auth/operation-not-supported-in-this-environment": return "Sign-in isn’t supported in this browser view. Open this site in a new tab and try again.";
    case "auth/account-exists-with-different-credential": return "This email already uses another sign-in method. Use your original method to log in; accounts have not been linked.";
    case "auth/network-request-failed": return "We couldn’t connect. Check your internet connection and try again.";
    case "auth/too-many-requests": return "Too many attempts. Please wait a little before trying again.";
    case "auth/user-disabled": return "This account is unavailable. Contact Gardenia for help.";
    case "auth/unauthorized-domain": return "This site’s domain is not authorized for sign-in. Gardenia needs to allow it in Firebase Authentication settings.";
    case "auth/operation-not-allowed": return "This sign-in method hasn’t been enabled by Gardenia yet. Try another method or contact the studio.";
    case "auth/unauthorized-continue-uri":
    case "auth/invalid-continue-uri": return "The return address for account emails needs to be authorized in Firebase. Contact Gardenia; your details have been kept.";
    case "auth/invalid-api-key":
    case "auth/app-not-authorized":
    case "auth/configuration-not-found": return "The site’s account connection needs attention. Contact Gardenia; you can still browse and build a quote.";
    case "auth/not-configured": return "Account access is not connected yet. You can continue without an account.";
    default: return "We couldn’t complete that request. Try again, or contact Gardenia if it continues.";
  }
}

function useCustomerAuthState() {
  const studio = useStudio();
  const connection = useMemo(() => accountConnection(studio.config), [studio.config]);
  // Separate named apps mean a customer session never signs in the owner workspace.
  const serviceState = useMemo(() => {
    if (!connection.config) return { auth: null, error: "" };
    try {
      const config = connection.config;
      const name = customerAppName(config);
      const app = getApps().find(item => item.name === name) ?? initializeApp(config, name);
      return { auth: getAuth(app), error: "" };
    } catch (failure) { return { auth: null, error: accountError(failure) }; }
  }, [connection]);
  const services = serviceState.auth;
  const [account, setAccount] = useState<Account | null>(null);
  const [initializing, setInitializing] = useState(Boolean(services));
  const [connectionError, setConnectionError] = useState("");
  const [signInError, setSignInError] = useState("");
  const [googleReturn, setGoogleReturn] = useState(false);
  const [sessionAttempt, setSessionAttempt] = useState(0);
  const googlePending = useRef(false);

  useEffect(() => {
    setAccount(null); setConnectionError(serviceState.error); setSignInError("");
    if (!services) { setInitializing(false); return; }
    let active = true;
    setInitializing(true);
    const timer = window.setTimeout(() => {
      if (active) { setInitializing(false); setConnectionError("The account check timed out. Check your connection and try again."); }
    }, 15000);
    const stop = onAuthStateChanged(services, user => {
      if (!active) return;
      window.clearTimeout(timer);
      setAccount(snapshot(user)); setInitializing(false); setConnectionError("");
    }, failure => {
      if (!active) return;
      window.clearTimeout(timer); setInitializing(false); setConnectionError(accountError(failure));
    });
    // Firebase consumes the hosted OAuth callback; never infer a session from
    // query parameters or accept tokens from a URL ourselves.
    void getRedirectResult(services).then(result => {
      if (active && result) setGoogleReturn(true);
    }).catch(failure => {
      if (active) setSignInError(accountError(failure));
    });
    return () => { active = false; window.clearTimeout(timer); stop(); };
  }, [services, serviceState.error, sessionAttempt]);

  const retryConnection = () => {
    setConnectionError(""); setSignInError("");
    setSessionAttempt(value => value + 1);
  };
  const auth = () => {
    if (!services) throw codedError("auth/not-configured");
    return services;
  };
  const login = async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth(), email.trim(), password);
  };
  const google = async () => {
    if (googlePending.current) throw codedError("auth/popup-pending");
    googlePending.current = true;
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });
    // Start in the original click gesture: awaiting persistence or discovery
    // before opening the popup causes browsers to block Google sign-in.
    try { await signInWithPopup(auth(), provider); }
    finally { googlePending.current = false; }
  };
  const googleRedirect = async () => {
    if (!canUseAccountRedirect()) throw codedError("auth/operation-not-supported-in-this-environment");
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });
    await signInWithRedirect(auth(), provider);
  };
  const emailSettings = () => ({ url: accountEntryUrl(), handleCodeInApp: false });
  const signup = async (name: string, email: string, password: string) => {
    const result = await createUserWithEmailAndPassword(auth(), email.trim(), password);
    let profileSaved = true;
    let verificationSent = true;
    try { await updateProfile(result.user, { displayName: name.trim() }); } catch { profileSaved = false; }
    try { await sendEmailVerification(result.user, emailSettings()); } catch { verificationSent = false; }
    setAccount(snapshot(result.user));
    return { profileSaved, verificationSent };
  };
  const resetPassword = (email: string) => sendPasswordResetEmail(auth(), email.trim(), emailSettings());
  const logout = async () => { await signOut(auth()); };
  const currentUser = () => {
    const user = auth().currentUser;
    if (!user) throw codedError("auth/session-expired");
    return user;
  };
  const verifyEmail = () => sendEmailVerification(currentUser(), emailSettings());
  const refreshAccount = async () => {
    const user = currentUser();
    await user.reload(); setAccount(snapshot(user));
    return user.emailVerified;
  };
  const saveName = async (name: string) => {
    const user = currentUser();
    const trimmed = name.trim();
    if (!trimmed || trimmed.length > 100) throw new Error("Enter a name between 1 and 100 characters.");
    await updateProfile(user, { displayName: trimmed });
    setAccount(snapshot(user));
  };
  return { account, initializing, configured: Boolean(connection.config), configurationSource: connection.source, ready: Boolean(services) && !connectionError && !serviceState.error, connectionError: connectionError || serviceState.error, signInError, clearSignInError: () => setSignInError(""), googleReturn, clearGoogleReturn: () => setGoogleReturn(false), retryConnection, login, google, googleRedirect, signup, resetPassword, logout, verifyEmail, refreshAccount, saveName };
}

const CustomerAuthContext = createContext<ReturnType<typeof useCustomerAuthState> | null>(null);
export function CustomerAuthProvider({ children }: { children: ReactNode }) {
  const value = useCustomerAuthState();
  return <CustomerAuthContext.Provider value={value}>{children}</CustomerAuthContext.Provider>;
}
export function useCustomerAuth() {
  const value = useContext(CustomerAuthContext);
  if (!value) throw new Error("CustomerAuthProvider is required.");
  return value;
}
