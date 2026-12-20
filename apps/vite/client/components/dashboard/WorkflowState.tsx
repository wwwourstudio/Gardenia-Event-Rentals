import type { ReactNode } from "react";
import { AlertCircle, CheckCircle2, Inbox, Info, LoaderCircle } from "lucide-react";

export function WorkflowNotice({ tone = "info", title, detail, children, id }: {
  tone?: "error" | "success" | "info" | "loading"; title: string; detail?: string; children?: ReactNode; id?: string;
}) {
  const Icon = tone === "error" ? AlertCircle : tone === "success" ? CheckCircle2 : tone === "loading" ? LoaderCircle : Info;
  return <div id={id} tabIndex={-1} role={tone === "error" ? "alert" : "status"} aria-atomic="true" data-tone={tone} className="flex min-w-0 items-start gap-ds-md border border-l-2 border-border bg-secondary p-ds-lg text-foreground data-[tone=error]:border-destructive data-[tone=error]:bg-background data-[tone=success]:border-success-foreground data-[tone=success]:bg-success">
    <Icon size={20} aria-hidden="true" data-tone={tone} className="mt-ds-xs shrink-0 text-muted-foreground data-[tone=error]:text-destructive data-[tone=success]:text-success-foreground data-[tone=loading]:motion-safe:animate-spin" />
    <div className="min-w-0 flex-1"><p data-tone={tone} className="type-label text-foreground data-[tone=error]:text-destructive data-[tone=success]:text-success-foreground">{title}</p>{detail && <p className="type-body mt-ds-xs break-words text-foreground">{detail}</p>}{children && <div className="mt-ds-sm flex flex-wrap items-center gap-ds-sm">{children}</div>}</div>
  </div>;
}

export function WorkflowEmpty({ title, detail, children }: { title: string; detail: string; children?: ReactNode }) {
  return <div className="flex min-w-0 flex-col items-start gap-ds-sm p-ds-lg sm:p-ds-xl">
    <div className="mb-ds-md flex size-12 items-center justify-center border border-border bg-muted"><Inbox size={24} strokeWidth={1.4} aria-hidden="true" className="text-muted-foreground" /></div>
    <h3 className="type-label text-xl text-foreground">{title}</h3>
    <p className="type-body max-w-xl text-muted-foreground">{detail}</p>
    {children && <div className="mt-ds-sm flex flex-wrap gap-ds-sm">{children}</div>}
  </div>;
}
