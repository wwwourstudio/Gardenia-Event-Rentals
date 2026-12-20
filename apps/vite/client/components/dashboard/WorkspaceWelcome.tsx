import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight, Check, PlugZap } from "lucide-react";
import { useAdminWorkspace } from "../../lib/admin-workspace";
import { useStudio } from "../../lib/studio-store";

export function WorkspaceWelcome() {
  const { preferences, setOnboardingOpen } = useAdminWorkspace();
  const studio = useStudio();
  return <section className="grid border border-border bg-card lg:grid-cols-[1.2fr_1fr]" aria-label="Workspace setup and connections">
    <div className="flex items-center gap-ds-lg p-ds-lg"><span className="flex size-12 shrink-0 items-center justify-center bg-secondary text-secondary-foreground">{preferences.onboarded ? <Check size={21} strokeWidth={1.4} /> : <PlugZap size={21} strokeWidth={1.4} />}</span><div className="min-w-0 flex-1"><h2 className="type-label">{preferences.onboarded ? "A workspace shaped around you" : "A warm welcome to your studio"}</h2><p className="type-body mt-ds-xs text-muted-foreground">{preferences.onboarded ? "Your preferences are saved on this browser." : "Set your focus with a short, guided welcome."}</p></div><button type="button" onClick={() => setOnboardingOpen(true)} className="type-label flex min-h-11 shrink-0 items-center gap-ds-sm underline underline-offset-4"><span>{preferences.onboarded ? "Revisit" : "Begin"}</span><ArrowRight size={15} /></button></div>
    <div className="flex items-center justify-between gap-ds-md border-t border-border bg-secondary/40 p-ds-lg lg:border-l lg:border-t-0"><div><h2 className="type-label">Connections & launch</h2><p className="type-body mt-ds-xs text-muted-foreground">{studio.user ? "Google signed in · deployment not connected" : "Google · GitHub · GoDaddy"}</p></div><Link to="/dashboard/connections" aria-label="Open connections and launch desk" className="flex size-11 shrink-0 items-center justify-center border border-border hover:bg-secondary"><ArrowUpRight size={18} /></Link></div>
  </section>;
}
