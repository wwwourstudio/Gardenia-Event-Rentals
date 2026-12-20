import { focusPublicField, type PublicFieldIssues } from "../lib/public-validation";

export function PublicFormErrors({ issues }: { issues: PublicFieldIssues }) {
  const entries = Object.entries(issues).filter((entry): entry is [string, string] => Boolean(entry[1]));
  if (!entries.length) return null;
  return <div role="alert" className="my-ds-lg border-l-2 border-destructive bg-destructive/5 p-ds-lg">
    <p className="type-label text-destructive">Please check these details before continuing.</p>
    <ul className="mt-ds-sm space-y-ds-xs">
      {entries.map(([id, message], index) => <li key={id} id={`${id}-error`} className={`public-field-issue-${index}`}>
        <a href={`#${id}`} onClick={event => { event.preventDefault(); focusPublicField(id); }} className="type-body inline-flex min-h-11 items-center text-destructive underline underline-offset-4">{message}</a>
      </li>)}
    </ul>
    <p className="type-caption mt-ds-sm text-muted-foreground">Your entered details have been kept.</p>
  </div>;
}
