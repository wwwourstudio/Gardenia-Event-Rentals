import { useState } from "react";
import { JournalDialog } from "./JournalDialog";
import { MAX_JOURNAL_TITLE_LENGTH, titleComparisonError } from "../../lib/journal-title-comparison";

export function JournalTitleComparison({ original, blocked, onClose, onApprove }: {
  original: string;
  blocked: boolean;
  onClose: () => void;
  onApprove: (candidate: string) => boolean;
}) {
  const [candidate, setCandidate] = useState(original);
  const [saveError, setSaveError] = useState(false);
  const validation = titleComparisonError(original, candidate);
  const approve = () => {
    if (blocked || validation) return;
    if (onApprove(candidate)) onClose();
    else setSaveError(true);
  };
  return <JournalDialog title="Compare story titles" onClose={onClose} wide actions={<>
    <button type="button" onClick={onClose} className="ds-button ds-button-secondary min-h-12">Keep original</button>
    <button type="button" disabled={blocked || !!validation} onClick={approve} className="ds-button ds-button-primary min-h-12">Approve title &amp; save draft</button>
  </>}>
    <div className="space-y-ds-lg p-ds-lg lg:p-ds-xl">
      <p className="type-body text-muted-foreground">Type an alternative and compare it with your current draft title in the Journal’s display typography. Nothing changes until approval. Publishing remains a separate step.</p>
      <div className="ds-field"><label htmlFor="journal-title-alternative" className="ds-field-label">Proposed title</label><input id="journal-title-alternative" className="ds-input" value={candidate} onChange={event => { setCandidate(event.target.value); setSaveError(false); }} maxLength={MAX_JOURNAL_TITLE_LENGTH} aria-describedby="journal-title-comparison-hint" /><p id="journal-title-comparison-hint" className="type-caption text-muted-foreground">{validation || "Ready to save the proposed title to your draft."}</p></div>
      <div className="grid min-w-0 gap-ds-lg md:grid-cols-2">
        <section aria-label="Original title" className="min-w-0 border border-border bg-card p-ds-lg"><h3 className="type-caption text-muted-foreground">A · Original draft</h3><p className="journal-essay-title type-display mt-ds-md break-words text-balance">{original || "Untitled story"}</p></section>
        <section aria-label="Proposed title" className="min-w-0 border border-border bg-card p-ds-lg"><h3 className="type-caption text-muted-foreground">B · Proposed draft</h3><p className="journal-essay-title type-display mt-ds-md break-words text-balance">{candidate.trim() || "Untitled story"}</p></section>
      </div>
      <p className="type-caption text-muted-foreground">Approval saves a checkpoint of the original in the existing story revisions. No article, design or deployed website is published by this action.</p>
      {(blocked || saveError) && <p role="alert" className="type-body text-destructive">The draft could not be safely saved. Keep the original, or close this comparison and resolve the writer’s storage or version conflict first. The proposed title has not been approved.</p>}
    </div>
  </JournalDialog>;
}
