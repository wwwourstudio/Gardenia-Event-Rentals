import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { analyticsAllowed, configureAnalytics, consentKey, trackPage } from "../lib/site-analytics";

export function VisitorConsent() {
  const { pathname } = useLocation();
  const [choice, setChoice] = useState<string | null>(() => { try { return localStorage.getItem(consentKey); } catch { return "denied"; } });
  const [show, setShow] = useState(!choice);
  const [expanded, setExpanded] = useState(false);
  const returnFocus = useRef<HTMLElement | null>(null);
  useEffect(() => {
    const reopen = () => {
      returnFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      setShow(true); setExpanded(true);
      requestAnimationFrame(() => document.getElementById("privacy-preferences-title")?.focus());
    };
    window.addEventListener("gardenia-privacy", reopen);
    return () => window.removeEventListener("gardenia-privacy", reopen);
  }, []);
  useEffect(() => { const timer = window.setTimeout(() => { if (analyticsAllowed()) trackPage(pathname); }, 50); return () => window.clearTimeout(timer); }, [pathname, choice]);
  function choose(value: "granted" | "denied") {
    try { localStorage.setItem(consentKey, value); setChoice(value); } catch { setChoice("denied"); }
    configureAnalytics(); setShow(false);
    const trigger = returnFocus.current;
    returnFocus.current = null;
    if (trigger?.isConnected) requestAnimationFrame(() => trigger.focus({ preventScroll: true }));
  }
  if (!show || pathname.startsWith("/dashboard")) return null;
  return <section aria-labelledby="privacy-preferences-title" data-expanded={expanded} className="mobile-consent fixed bottom-ds-lg left-ds-lg right-ds-lg z-50 max-w-lg border border-border bg-background p-ds-lg lg:bottom-ds-xl lg:left-ds-xl lg:right-auto lg:max-w-sm">
    <div className="flex items-center justify-between gap-ds-md">
      <h2 id="privacy-preferences-title" tabIndex={-1} className="type-label">Your privacy, your choice.</h2>
      <button type="button" onClick={() => setExpanded(value => !value)} aria-expanded={expanded} aria-controls="privacy-preferences-description" className="type-caption shrink-0 underline underline-offset-4 sm:hidden">{expanded ? "Less detail" : "Details"}</button>
    </div>
    <p className="type-caption text-muted-foreground sm:hidden">Optional analytics. Rentals work without them.</p>
    <p id="privacy-preferences-description" className="mobile-consent-description type-body mt-ds-sm text-muted-foreground">Google Analytics may use cookies to measure site visits. Your form details aren’t included. Rentals work without analytics.</p>
    <div className="mobile-consent-actions mt-ds-md flex flex-wrap gap-ds-md">
      <button type="button" onClick={() => choose("denied")} className="ds-button ds-button-secondary min-h-11">Essential only</button>
      <button type="button" onClick={() => choose("granted")} className="ds-button ds-button-primary min-h-11">Allow analytics</button>
    </div>
  </section>;
}
