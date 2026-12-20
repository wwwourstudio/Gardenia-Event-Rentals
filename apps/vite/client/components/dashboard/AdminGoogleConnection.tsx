import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, CheckCircle2, LoaderCircle } from "lucide-react";
import { useStudio } from "../../lib/studio-store";

export function AdminGoogleConnection({ compact = false, onNavigate }: { compact?: boolean; onNavigate?: () => void }) {
  const studio = useStudio();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const connect = async () => {
    if (busy) return;
    setBusy(true); setError("");
    try { if (studio.user) await studio.logout(); else await studio.login(); }
    catch (failure) { setError(failure instanceof Error ? failure.message : "Google could not be connected. Your configuration is unchanged."); }
    finally { setBusy(false); }
  };
  return <div className="min-w-0">
    <div className="flex flex-wrap items-start justify-between gap-ds-lg"><div className="min-w-0 flex-1 basis-64"><h3 className="type-label">Google / one studio identity</h3><p className="type-body mt-ds-sm max-w-2xl text-muted-foreground">Use the same Firebase Google account for owner-scoped clients and correspondence. Analytics permissions are separate; signing in does not grant access to GA4 properties.</p>{studio.user && <p className="type-body mt-ds-md flex items-center gap-ds-sm break-all"><CheckCircle2 size={16} className="shrink-0" aria-hidden="true" /><span>{studio.user.email}</span></p>}</div>
      {studio.cloud ? <button type="button" disabled={busy || studio.loading} onClick={() => void connect()} className="ds-button ds-button-primary min-h-12 gap-ds-sm">{busy && <LoaderCircle size={16} className="animate-spin motion-reduce:animate-none" aria-hidden="true" />}{busy ? "Please wait…" : studio.user ? "Sign out of Google" : "Continue with Google"}</button> : <Link to="/dashboard/data" onClick={onNavigate} className="ds-button ds-button-primary min-h-12 gap-ds-sm">Set up Google <ArrowUpRight size={16} aria-hidden="true" /></Link>}
    </div>
    <dl className="mt-ds-lg grid gap-ds-md border-y border-border py-ds-md sm:grid-cols-2"><div><dt className="type-caption text-muted-foreground">CLIENT DATABASE</dt><dd className="type-label mt-ds-xs">{studio.error ? "Connection needs attention" : studio.user ? "Signed in · access rules apply" : studio.cloud ? "Configured · sign-in required" : "Not configured"}</dd></div><div><dt className="type-caption text-muted-foreground">GOOGLE ANALYTICS REPORTING</dt><dd className="type-label mt-ds-xs">Not connected · CSV import available</dd></div></dl>
    {!compact && <p className="type-body mt-ds-md max-w-3xl text-muted-foreground">Live GA4 property discovery needs an authorized reporting service and analytics.readonly consent, linked securely to this admin session. No such service is installed. A measurement ID collects events; it cannot read reports.</p>}
    <Link to="/dashboard/analytics" onClick={onNavigate} className="type-label mt-ds-md inline-flex min-h-11 items-center gap-ds-sm underline underline-offset-4">Analytics & property reports <ArrowUpRight size={15} aria-hidden="true" /></Link>
    {(error || studio.error) && <p role="alert" className="type-body mt-ds-md text-destructive">{error || studio.error}</p>}
  </div>;
}
