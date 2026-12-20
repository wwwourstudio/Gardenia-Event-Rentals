import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useStudio } from "../../lib/studio-store";
import { WorkflowNotice } from "./WorkflowState";

export function WorkspaceConnectionState() {
  const studio = useStudio();
  const [offline, setOffline] = useState(() => !navigator.onLine);
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const update = () => setOffline(!navigator.onLine);
    window.addEventListener("online", update); window.addEventListener("offline", update);
    return () => { window.removeEventListener("online", update); window.removeEventListener("offline", update); };
  }, []);
  useEffect(() => {
    setSlow(false);
    if (!studio.loading) return;
    const timer = window.setTimeout(() => setSlow(true), 12000);
    return () => window.clearTimeout(timer);
  }, [studio.loading]);
  if (!offline && !studio.loading && !studio.error) return null;
  return <section aria-label="Workspace connection status" className="owner-connection-state grid gap-ds-sm border-b border-border px-ds-md py-ds-md lg:px-ds-xl">
    {offline && <WorkflowNotice title="Your browser is offline" detail="Device-local rental tools remain available. Cloud records may be out of date; online saves and sign-in need a connection. Keep unsaved drafts open." />}
    {studio.loading && <WorkflowNotice tone="loading" title={studio.authInitializing ? "Checking studio access…" : "Loading client & correspondence records…"} detail={slow ? "This is taking longer than usual. Keep drafts open and check your connection. Rental inventory and orders are stored separately on this device." : "Previously displayed cloud records may be out of date until loading finishes. Device-local rentals are not being synced."} />}
    {studio.error && <WorkflowNotice tone="error" title="Studio connection needs attention" detail={studio.error}>
      <button type="button" disabled={studio.loading} onClick={studio.retryConnection} className="ds-button ds-button-secondary min-h-12">{studio.loading ? "Retrying…" : "Retry connection"}</button>
      <Link to="/dashboard/connections" className="type-label inline-flex min-h-11 items-center px-ds-sm underline underline-offset-4">Review sign-in & connections</Link>
    </WorkflowNotice>}
  </section>;
}
