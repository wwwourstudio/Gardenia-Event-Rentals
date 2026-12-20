import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { ArrowUpRight, LockKeyhole } from "lucide-react";
import { accountConnection, accountEntryUrl } from "../../lib/account-connection";
import { useStudio } from "../../lib/studio-store";

export function CustomerAccessSetup() {
  const studio = useStudio();
  const connection = accountConnection(studio.config);
  const { hash } = useLocation();
  useEffect(() => {
    if (hash !== "#customer-access") return;
    const frame = requestAnimationFrame(() => {
      document.getElementById("customer-access")?.scrollIntoView({ block: "start" });
      document.getElementById("customer-access-title")?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [hash]);
  return <section id="customer-access" aria-labelledby="customer-access-title" className="scroll-mt-ds-xl border border-border bg-card p-ds-xl">
    <div className="flex flex-wrap items-start justify-between gap-ds-md">
      <h2 id="customer-access-title" tabIndex={-1} className="type-label inline-flex items-center gap-ds-sm"><LockKeyhole size={18} aria-hidden="true" />Customer sign-in & account emails</h2>
      <span className="type-caption border border-border bg-secondary px-ds-sm py-ds-xs">{connection.source === "deployment" ? "Public configuration present" : connection.source === "browser" ? "Browser configuration only" : "Not configured"}</span>
    </div>
    <p className="type-body mt-ds-md text-muted-foreground">Google, email sign-in, account creation, verification and password reset use Firebase Authentication directly. Customer sessions remain separate from studio sessions and never grant dashboard data access.</p>
    <ol className="type-body mt-ds-lg list-decimal space-y-ds-md pl-ds-lg text-muted-foreground">
      <li>Save the four public web configuration values on this page. This enables testing on this browser, not on every visitor’s device.</li>
      <li>In Firebase Authentication → Sign-in method, enable Google with a support email, and enable Email/Password. Use the standard hosted Firebase email action handler for verification and password reset.</li>
      <li>Under Authentication → Settings → Authorized domains, add the hostname below and your published site’s hostname. Keep API restrictions and database access rules enabled.</li>
      <li>For public launch, include the same public web configuration in the site’s deployment configuration. Never include a service-account key, client secret or password.</li>
    </ol>
    <p className="type-label mt-ds-lg">Authorize this hostname</p>
    <code className="type-body mt-ds-sm block break-all border border-border bg-secondary p-ds-md">{window.location.hostname}</code>
    {connection.config && <p className="type-caption mt-ds-sm break-all text-muted-foreground">{`Customer authentication project: ${connection.config.projectId}`}</p>}
    <div className="mt-ds-lg flex flex-wrap gap-ds-sm">
      <a href="https://console.firebase.google.com/" target="_blank" rel="noopener noreferrer" className="ds-button ds-button-secondary min-h-12 gap-ds-sm">Open Firebase Console<ArrowUpRight size={16} aria-hidden="true" /></a>
      <a href={accountEntryUrl()} target="_blank" rel="noopener noreferrer" className="ds-button ds-button-primary min-h-12 gap-ds-sm">Open customer sign-in<ArrowUpRight size={16} aria-hidden="true" /></a>
    </div>
    <p className="type-caption mt-ds-md text-muted-foreground">Test Google in a regular browser tab, then test email creation, verification, reset and sign-out. Configuration alone doesn’t prove these methods work; no live connection is claimed here.</p>
  </section>;
}
