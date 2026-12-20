import { useState } from "react";
import { Link } from "react-router-dom";
import { Check, CircleAlert, Clock3, GitBranch, History, Pause, Play, RotateCcw, SlidersHorizontal } from "lucide-react";
import { useBrowserJepa } from "../../lib/browser-jepa";
import type { JepaEventKind } from "../../lib/jepa-review";

const eventIcons = { run: Play, checkpoint: Check, preference: SlidersHorizontal, pause: Pause, reset: RotateCcw, recommendation: GitBranch, error: CircleAlert };
const eventLabels = { run: "Training run", checkpoint: "Checkpoint", preference: "Preference update", pause: "Paused period", reset: "Reset", recommendation: "Recommendation change", error: "Error" };
export function JepaTrainingTimeline() {
  const model = useBrowserJepa();
  const [filter, setFilter] = useState<"all" | JepaEventKind>("all");
  const [limit, setLimit] = useState(4);
  const events = [...model.timeline].reverse().filter(event => filter === "all" || event.kind === filter);
  const checkpoints = model.timeline.filter(event => event.kind === "checkpoint").length;
  const changes = model.timeline.filter(event => event.kind === "recommendation").length;
  return <section id="jepa-timeline" aria-labelledby="jepa-timeline-title" className="min-w-0 scroll-mt-ds-3xl border border-border bg-card">
    <header className="border-b border-border bg-secondary/40 p-ds-md sm:p-ds-lg lg:p-ds-xl">
      <p className="type-caption flex items-center gap-ds-sm text-muted-foreground"><History size={16} aria-hidden="true" />YOUR INSPIRATION ACTIVITY</p>
      <h3 id="jepa-timeline-title" className="type-heading mt-ds-md">Your choices, over time.</h3>
      <p className="type-body mt-ds-sm text-muted-foreground">See what changed in this browser, newest first.</p>
      {model.timeline.length > 0 && <><dl className="mt-ds-lg grid grid-cols-2 gap-ds-lg border-t border-border pt-ds-lg"><div><dt className="type-caption text-muted-foreground">Saved model updates</dt><dd className="type-body mt-ds-xs tabular-nums">{checkpoints}</dd></div><div><dt className="type-caption text-muted-foreground">Suggestion changes</dt><dd className="type-body mt-ds-xs tabular-nums">{changes}</dd></div></dl><p className="type-caption mt-ds-sm text-muted-foreground">Retained activity only; not a measure of recommendation quality.</p></>}
    </header>
    <div className="p-ds-md sm:p-ds-lg lg:p-ds-xl">
      {model.checkpoint && <div className="mb-ds-lg border-l-2 border-primary pl-ds-md"><p className="type-label">Current checkpoint</p><p className="type-caption mt-ds-xs text-muted-foreground"><time dateTime={model.checkpoint.trainedAt}>{new Date(model.checkpoint.trainedAt).toLocaleString()}</time></p><p className="type-caption mt-ds-xs text-muted-foreground">{model.stale ? "Gallery changed · retrain before use" : model.active ? "Learned ordering enabled" : "Not used for learned ordering"}</p></div>}
      <div className="ds-field"><label htmlFor="jepa-timeline-filter" className="ds-field-label">Activity type</label><select id="jepa-timeline-filter" className="ds-input min-h-12 w-full" value={filter} onChange={event => { setFilter(event.target.value as typeof filter); setLimit(4); }}><option value="all">All activity</option><option value="checkpoint">Checkpoints</option><option value="preference">Preference updates</option><option value="pause">Paused periods</option><option value="reset">Resets</option><option value="recommendation">Recommendation changes</option><option value="run">Training runs</option><option value="error">Errors</option></select><p role="status" className="type-caption text-muted-foreground">{`Showing ${Math.min(limit, events.length)} of ${events.length} events · newest first`}</p></div>
      {!events.length ? <div className="mt-ds-lg border-t border-border pt-ds-lg"><Clock3 size={23} strokeWidth={1.3} aria-hidden="true" /><h4 className="type-label mt-ds-md">{model.timeline.length ? "No activity of this type" : "Nothing to track just yet"}</h4><p className="type-body mt-ds-sm text-muted-foreground">{model.timeline.length ? "Try another activity type to see recorded changes." : "Like a photo or change a preference. Your choices and automatic model updates will appear here—no training steps to manage."}</p>{model.timeline.length ? <button type="button" onClick={() => setFilter("all")} className="ds-button ds-button-secondary mt-ds-md">Show all activity</button> : <Link to="/inspiration#inspiration-photo" className="ds-button ds-button-secondary mt-ds-md">Explore photos</Link>}<p className="type-caption mt-ds-sm text-muted-foreground">Only recorded activity appears. Earlier history cannot be reconstructed.</p></div> : <ol aria-label="Browser JEPA activity, newest first" className="mt-ds-xl">{events.slice(0, limit).map((event, index) => {
        const Icon = eventIcons[event.kind];
        const duration = event.endedAt ? Math.max(0, Math.round((Date.parse(event.endedAt) - Date.parse(event.at)) / 1000)) : null;
        return <li key={event.id} data-kind={event.kind} className="jepa-timeline-event relative ml-ds-md min-w-0 border-l border-border pb-ds-xl pl-ds-lg last:pb-ds-sm sm:pl-ds-xl">
          <span data-kind={event.kind} className="pointer-events-none absolute left-0 top-0 flex size-8 -translate-x-1/2 items-center justify-center rounded-full border border-input bg-background text-foreground data-[kind=checkpoint]:border-primary data-[kind=checkpoint]:bg-primary data-[kind=checkpoint]:text-primary-foreground data-[kind=error]:border-destructive data-[kind=error]:text-destructive"><Icon size={15} strokeWidth={1.6} aria-hidden="true" /></span>
          <p className="type-caption pt-ds-xs text-muted-foreground">{eventLabels[event.kind]}</p>
          <h4 className="type-label mt-ds-sm">{event.title}</h4>
          <p className="type-caption mt-ds-xs text-muted-foreground"><time dateTime={event.at}>{new Date(event.at).toLocaleString()}</time></p>
          <details className="mt-ds-sm" open={event.kind === "error" ? true : undefined}><summary className="type-label min-h-12 cursor-pointer py-ds-sm underline underline-offset-4">Event detail & outcome</summary><p className="type-body break-words text-muted-foreground">{event.detail}</p></details>
          {event.kind === "pause" && <p className="type-caption mt-ds-sm inline-flex items-center gap-ds-sm border border-border bg-secondary px-ds-sm py-ds-xs"><Pause size={13} className="shrink-0" aria-hidden="true" /><span>{event.interrupted ? "Tab closed or reloaded · end time unknown" : duration !== null ? `Paused for ${duration < 60 ? `${duration}s` : `${Math.floor(duration / 60)}m ${duration % 60}s`}` : model.paused ? "Paused in this tab" : "Paused period · no end recorded"}</span></p>}
        </li>;
      })}</ol>}
      {events.length > limit && <button type="button" onClick={() => setLimit(value => value + 4)} className="ds-button ds-button-secondary mt-ds-lg min-h-12 w-full">Show earlier activity</button>}
      <p className="type-caption mt-ds-lg border-t border-border pt-ds-md text-muted-foreground">The latest 120 events are kept in this browser when storage is available. Model resets retain the timeline and preference decisions. Closing a paused run loses its unfinished progress.</p>
    </div>
  </section>;
}
