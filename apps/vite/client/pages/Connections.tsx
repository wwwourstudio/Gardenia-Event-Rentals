import { useEffect, type KeyboardEvent } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { PlugZap, ShieldCheck } from "lucide-react";
import { useAdminWorkspace } from "../lib/admin-workspace";
import { ProviderConnections } from "../components/dashboard/ProviderConnections";
import { LaunchPlan } from "../components/dashboard/LaunchPlan";
import { OperationsConnections } from "../components/dashboard/OperationsConnections";
import { RuntimeDiagnostics } from "../components/dashboard/RuntimeDiagnostics";
import { JepaRuntimeWorkflow } from "../components/intelligence/JepaRuntimeWorkflow";

type ConnectionView = "adapter" | "registry" | "launch";
export default function Connections() {
  const { setOnboardingOpen } = useAdminWorkspace();
  const location = useLocation();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const view: ConnectionView = location.hash.startsWith("#runtime-registry") ? "registry" : location.hash === "#launch" ? "launch" : location.hash === "#intelligence-endpoint" || location.hash === "#runtime-diagnostics" || location.hash === "#jepa-runtime-workflow" ? "adapter" : params.get("view") === "adapter" ? "adapter" : params.get("view") === "launch" ? "launch" : "registry";
  useEffect(() => {
    if (!location.hash) return;
    const frame = requestAnimationFrame(() => document.getElementById(location.hash.slice(1))?.scrollIntoView({ block: "start", behavior: "auto" }));
    return () => cancelAnimationFrame(frame);
  }, [location.hash, view]);
  const switchView = (next: ConnectionView) => navigate({ pathname: "/dashboard/connections", search: `?view=${next}`, hash: "" }, { replace: true, preventScrollReset: true });
  const navigateTabs = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const tabs = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]'));
    const index = tabs.indexOf(document.activeElement as HTMLButtonElement);
    const next = event.key === "Home" ? 0 : event.key === "End" ? tabs.length - 1 : (index + (event.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length;
    tabs[next]?.click(); tabs[next]?.focus();
  };
  return <main className="owner-page min-h-screen bg-muted/30 p-ds-md py-ds-xl sm:p-ds-lg lg:p-ds-xl">
    <div className="w-full min-w-0 space-y-ds-xl">
      <header className="owner-page-header flex flex-wrap items-end justify-between gap-ds-lg"><div><p className="type-caption flex items-center gap-ds-sm text-muted-foreground"><PlugZap size={15} aria-hidden="true" />STUDIO SETTINGS / SERVICES</p><h1 className="owner-page-title mt-ds-md">Connections & launch</h1><p className="type-body mt-ds-md max-w-3xl text-muted-foreground">Review service readiness, test configured adapters, and follow your launch checklist. Saved settings are not verified connections.</p></div><button type="button" onClick={() => setOnboardingOpen(true)} className="ds-button ds-button-secondary">Open setup guide</button></header>
      <details className="owner-helper-details border border-border bg-card"><summary className="type-label flex min-h-12 cursor-pointer items-center gap-ds-sm p-ds-lg"><ShieldCheck size={18} className="shrink-0" aria-hidden="true" />Prototype guidance · connection limits</summary><p className="type-body max-w-3xl px-ds-lg pb-ds-lg text-muted-foreground">Compass uses local rules; Inspiration can train and run its own experimental metadata JEPA in the browser. Hosted JEPA, shared model synchronization, deployment, DNS and certificates are not provisioned by these controls. Saved configuration does not verify a live connection.</p></details>
      <div className="ds-tabs">
        <div role="tablist" aria-label="Connection workspaces" onKeyDown={navigateTabs} className="owner-view-tabs ds-tab-list gap-ds-lg overflow-x-auto border border-border bg-card px-ds-lg lg:gap-ds-xl">
          <button type="button" id="connections-tab-registry" role="tab" aria-selected={view === "registry"} tabIndex={view === "registry" ? 0 : -1} aria-controls="connections-panel" onClick={() => switchView("registry")} className="ds-tab shrink-0">Data & service registry</button>
          <button type="button" id="connections-tab-adapter" role="tab" aria-selected={view === "adapter"} tabIndex={view === "adapter" ? 0 : -1} aria-controls="connections-panel" onClick={() => switchView("adapter")} className="ds-tab shrink-0">Model adapter & diagnostics</button>
          <button type="button" id="connections-tab-launch" role="tab" aria-selected={view === "launch"} tabIndex={view === "launch" ? 0 : -1} aria-controls="connections-panel" onClick={() => switchView("launch")} className="ds-tab shrink-0">Accounts & launch</button>
        </div>
        <div id="connections-panel" role="tabpanel" tabIndex={0} aria-labelledby={`connections-tab-${view}`} className="ds-tab-panel space-y-ds-xl text-foreground">
          {view === "adapter" && <><JepaRuntimeWorkflow /><OperationsConnections view="adapter" /><RuntimeDiagnostics /></>}
          {view === "registry" && <OperationsConnections view="registry" />}
          {view === "launch" && <div id="launch" className="space-y-ds-xl"><ProviderConnections /><LaunchPlan /></div>}
        </div>
      </div>
    </div>
  </main>;
}
