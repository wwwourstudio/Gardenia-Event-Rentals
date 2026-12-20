import { useId, useRef, useState, type FormEvent } from "react";

export type FieldErrors = Record<string, string>;
export type FormNotice = { kind: "success" | "error"; message: string } | null;

export function dashboardSaveError(failure: unknown): string {
  const code = (failure as { code?: string })?.code;
  if (code?.includes("unauthenticated") || code?.includes("user-token-expired") || code?.includes("requires-recent-login")) return "Your studio session needs to be renewed. Keep this draft open, sign in again through Connections in another tab, then retry. Customer sign-in does not grant studio access.";
  if (code?.includes("permission-denied")) return "Access was denied. Confirm you are signed in as the studio owner and that owner-only database rules allow this action. Your draft is retained.";
  if (code?.includes("unavailable") || code?.includes("network-request-failed")) return "The service could not be reached. Check your connection and retry. Your draft is retained.";
  if (failure instanceof DOMException && ["QuotaExceededError", "SecurityError"].includes(failure.name)) return "Browser storage is full or unavailable. Keep this draft open, free some space or enable storage, then retry. Review the record before repeating a multi-step action.";
  return failure instanceof Error ? failure.message : "The changes could not be saved. Your draft is retained; please try again.";
}

export function useDashboardForm() {
  const id = useId();
  const lock = useRef(false);
  const [pending, setPending] = useState(false);
  const [pendingMessage, setPendingMessage] = useState("Working on your request…");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [notice, setNotice] = useState<FormNotice>(null);
  const report = (message: string, fields: FieldErrors = {}) => {
    setErrors(fields); setNotice({ kind: "error", message });
    requestAnimationFrame(() => document.getElementById(Object.keys(fields)[0] || id)?.focus());
  };
  const validate = (fields: FieldErrors) => {
    const invalid = Object.fromEntries(Object.entries(fields).filter(([, message]) => !!message));
    setErrors(invalid); setNotice(null);
    if (!Object.keys(invalid).length) return true;
    report("Please check the highlighted details. Nothing has been saved.", invalid);
    return false;
  };
  const run = async (action: () => void | Promise<void>, success: string, progress = "Working on your request…") => {
    if (lock.current) return false;
    lock.current = true; setPendingMessage(progress); setPending(true); setNotice(null); setErrors({});
    try { await action(); setNotice({ kind: "success", message: success }); return true; }
    catch (failure) { report(dashboardSaveError(failure)); return false; }
    finally { lock.current = false; setPending(false); }
  };
  const editing = (event: FormEvent<HTMLElement>) => {
    setNotice(null);
    const target = event.target as HTMLInputElement;
    if (target.id) setErrors(previous => { const next = { ...previous }; delete next[target.id]; return next; });
  };
  const field = (fieldId: string, help?: string) => ({
    "aria-invalid": !!errors[fieldId],
    "aria-describedby": [help, errors[fieldId] ? `${fieldId}-error` : ""].filter(Boolean).join(" ") || undefined,
  });
  const reset = () => { setErrors({}); setNotice(null); };
  return { id, pending, pendingMessage, errors, notice, report, validate, run, editing, field, reset };
}

export type DashboardFormState = ReturnType<typeof useDashboardForm>;

export function validDashboardDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T12:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function validMoney(value: number): boolean {
  return Number.isFinite(value) && value >= 0 && value <= 1000000 && Math.abs(value * 100 - Math.round(value * 100)) < 0.000001;
}
