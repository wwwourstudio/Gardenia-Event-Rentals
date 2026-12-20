import { useState } from "react";
import { ArrowRight, BrainCircuit, ChevronDown, RefreshCw } from "lucide-react";
import { useOperations } from "../../lib/operations-context";
import { useAdminWorkspace, type AdminPreferences } from "../../lib/admin-workspace";

export function DailyBrief({ onRefresh }: { onRefresh: () => void }) {
  const ops = useOperations();
  const { preferences, save } = useAdminWorkspace();
  const [error, setError] = useState("");
  const pending = ops.signals.filter(signal => ops.decisionFor(signal) !== "snoozed" && ops.decisionFor(signal) !== "reviewed");
  const next = pending[0] || ops.signals.find(signal => signal.priority === "Critical");
  const critical = ops.signals.filter(signal => signal.priority === "Critical").length;

  return <section aria-labelledby="studio-brief-title" className="operations-brief grid border border-primary bg-primary text-primary-foreground">
    <div className="p-ds-lg lg:p-ds-xl">
      <p className="type-caption flex flex-wrap items-center gap-ds-sm text-primary-foreground/80"><BrainCircuit size={16} aria-hidden="true" /><span>YOUR DAILY BRIEF</span><span aria-hidden="true">/</span><span>{critical ? `${critical} critical ${critical === 1 ? "flag" : "flags"} still open` : `${pending.length} ${pending.length === 1 ? "priority" : "priorities"} to review`}</span></p>
      <h2 id="studio-brief-title" className="workspace-section-title mt-ds-md max-w-3xl">{next?.title || "A clearer view of the day ahead."}</h2>
      <p className="type-body mt-ds-sm max-w-3xl text-primary-foreground/80">{next?.detail || (ops.signals.length ? "Your current signals have been reviewed or snoozed. Reviewed flags remain open until the underlying records are updated." : "Start with your collection or review the workspace guide. Guidance is based on the records available here.")}</p>
      <details className="group mt-ds-md max-w-3xl">
        <summary className="type-caption inline-flex min-h-11 cursor-pointer list-none items-center gap-ds-sm text-primary-foreground/80 underline-offset-4 hover:underline">How this guidance works<ChevronDown size={13} className="group-open:rotate-180" aria-hidden="true" /></summary>
        <p className="type-body pb-ds-sm text-primary-foreground/80">JEPA-inspired local rules connect saved catalog, event, and content records. This is not a trained model or a live service check. Reviewing a flag never confirms a booking or changes a payment.</p>
        <p className="type-body pb-ds-sm text-primary-foreground/80">Your studio focus breaks ties between priorities. Critical issues always stay first.</p>
      </details>
    </div>
    <div className="operations-brief-actions flex flex-wrap items-center justify-between gap-ds-lg border-t border-primary-foreground/20 px-ds-lg py-ds-md">
      <div className="ds-field">
        <label htmlFor="studio-focus" className="type-label text-primary-foreground">My studio focus</label>
        <select id="studio-focus" value={preferences.focus} onChange={event => { try { save({ focus: event.target.value as AdminPreferences["focus"] }); setError(""); } catch { setError("Your focus could not be saved. Check browser storage and try again."); } }} className="ds-input bg-background text-foreground">
          <option value="requests">Inquiries & clients</option><option value="collection">Rental collection</option><option value="editorial">Journal & galleries</option>
        </select>
        {error && <p role="alert" className="type-body text-primary-foreground">{error}</p>}
      </div>
      {next ? <button type="button" onClick={() => ops.inspect(next.id)} className="ds-button ds-button-secondary min-h-12 gap-ds-lg border-primary-foreground bg-primary text-primary-foreground hover:bg-primary-foreground hover:text-primary">Review priority<ArrowRight size={17} aria-hidden="true" /></button> : <p className="type-label text-primary-foreground">Owner-led, always.</p>}
      <div className="flex flex-col items-end gap-ds-xs lg:items-start">
        <button type="button" onClick={() => { ops.refresh(); onRefresh(); }} className="type-label inline-flex min-h-11 items-center gap-ds-sm text-primary-foreground/90 underline-offset-4 hover:underline"><RefreshCw size={14} aria-hidden="true" />Refresh guidance</button>
        <p className="type-caption text-primary-foreground/70">{`Evaluated ${new Date(ops.scan).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`}</p>
      </div>
    </div>
  </section>;
}
