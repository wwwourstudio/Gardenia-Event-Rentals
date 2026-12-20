import { useEffect, useState } from "react";
import type { DashboardFormState, FieldErrors } from "../../lib/use-dashboard-form";
import { WorkflowNotice } from "./WorkflowState";

export function DashboardFormFeedback({ form }: { form: DashboardFormState }) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    setSlow(false);
    if (!form.pending) return;
    const timer = window.setTimeout(() => setSlow(true), 12000);
    return () => window.clearTimeout(timer);
  }, [form.pending]);
  if (form.pending) return <WorkflowNotice tone="loading" title={form.pendingMessage} detail={slow ? "This is taking longer than usual. Keep this form open and check your connection; the request may still complete. Please don’t submit it again." : "Please keep this form open while the request completes."} />;
  if (!form.notice) return null;
  return <WorkflowNotice id={form.id} tone={form.notice.kind} title={form.notice.kind === "error" ? "This action needs attention" : "Action completed"} detail={form.notice.message}>
    {Object.keys(form.errors).length > 0 && <ul className="mt-ds-sm list-inside list-disc">
      {Object.entries(form.errors).map(([id, message], index) => <li key={id} className="type-caption"><button type="button" className="min-h-11 text-left underline underline-offset-4" onClick={() => document.getElementById(id)?.focus()}>{message}</button></li>)}
    </ul>}
  </WorkflowNotice>;
}

export function DashboardFieldError({ id, errors }: { id: string; errors: FieldErrors }) {
  return errors[id] ? <p id={`${id}-error`} className="type-caption mt-ds-xs text-destructive">{errors[id]}</p> : null;
}
