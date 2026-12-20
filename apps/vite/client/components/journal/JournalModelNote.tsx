import { Link } from "react-router-dom";
import { ChevronDown } from "lucide-react";
import { useJournalGuidance } from "../../lib/use-journal-guidance";

export function JournalModelNote({ useModel = true }: { useModel?: boolean }) {
  const guidance = useJournalGuidance(undefined, useModel);
  return <details className="journal-model-note group border-t border-border pt-ds-sm">
    <summary className="type-caption flex min-h-11 cursor-pointer list-none items-center justify-between gap-ds-sm text-muted-foreground underline underline-offset-4"><span>How JEPA guidance works</span><ChevronDown size={16} aria-hidden="true" className="shrink-0 group-open:rotate-180" /></summary>
    <div className="max-w-prose pb-ds-md">
      <p className="type-label">JEPA · Prototype guidance</p>
      <p className="type-caption mt-ds-sm text-muted-foreground">{guidance.status}</p>
      <p className="type-body mt-ds-md text-muted-foreground">Published Journal titles, topics and headings join public gallery descriptions in the browser-local metadata model. When an eligible model is active, its similarity score is a small tie-breaker alongside topic and direction matches. Otherwise, the same reading tools use text matching.</p>
      <p className="type-body mt-ds-md text-muted-foreground">JEPA does not read photographs, write these articles, verify advice or check rental availability. Drafts and private event details are excluded from its training corpus. Recommendation quality is not validated; you choose what to read and save.</p>
      <Link to="/inspiration#atelier-settings" className="type-label mt-ds-md inline-flex min-h-12 items-center underline underline-offset-4">Manage browser-local guidance</Link>
      {guidance.issue && <p role="status" className="type-caption mt-ds-md text-muted-foreground">The local model needs attention. Text matching remains available; no article or quote has been changed.</p>}
    </div>
  </details>;
}
