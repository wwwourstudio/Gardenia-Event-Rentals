import { CircleAlert } from "lucide-react";

type FieldIssue = { fieldId: string; message: string | undefined };

export function QuoteValidationSummary({ id, issues }: { id: string; issues: FieldIssue[] }) {
  const visible = issues.filter((issue): issue is { fieldId: string; message: string } => Boolean(issue.message));
  if (!visible.length) return null;
  return <div id={id} tabIndex={-1} role="alert" aria-labelledby={`${id}-heading`} className="mb-ds-xl border-l-2 border-destructive bg-background p-ds-lg">
    <h3 id={`${id}-heading`} className="type-label flex items-center gap-ds-sm text-destructive"><CircleAlert size={18} className="shrink-0" aria-hidden="true" /><span>{`Fix ${visible.length} ${visible.length === 1 ? "field" : "fields"} to continue`}</span></h3>
    <p className="type-body mt-ds-sm text-muted-foreground">Your entries are kept. Select an item to jump to that field.</p>
    <ul className="mt-ds-sm space-y-ds-xs">
      {visible.map((issue, index) => <li key={issue.fieldId} data-error-order={index} className="quote-validation-issue">
        <a href={`#${issue.fieldId}`} onClick={event => { event.preventDefault(); const field = document.getElementById(issue.fieldId); field?.focus({ preventScroll: true }); field?.scrollIntoView({ block: "center" }); }} className="type-body inline-flex min-h-11 items-center text-destructive underline underline-offset-4">{issue.message}</a>
      </li>)}
    </ul>
  </div>;
}
