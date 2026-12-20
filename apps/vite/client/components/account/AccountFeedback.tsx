import { useEffect, useRef, type ReactNode } from "react";
import { AlertCircle, CheckCircle2, Info } from "lucide-react";

export type AccountNotice = {
  tone: "error" | "success" | "warning" | "info";
  title: string;
  detail: string;
  recovery?: "login" | "reset" | "email";
};

export function AccountFeedback({ notice, children, focus = true }: { notice: AccountNotice; children?: ReactNode; focus?: boolean }) {
  const surface = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (focus) {
      surface.current?.focus({ preventScroll: true });
      surface.current?.scrollIntoView({ block: "nearest", inline: "nearest" });
    }
  }, [notice, focus]);
  const Icon = notice.tone === "success" ? CheckCircle2 : notice.tone === "info" ? Info : AlertCircle;
  return <div
    ref={surface}
    tabIndex={-1}
    role={notice.tone === "error" ? "alert" : "status"}
    aria-atomic="true"
    data-tone={notice.tone}
    className="account-feedback mb-ds-md flex gap-ds-sm border border-input bg-background p-ds-md data-[tone=error]:border-destructive data-[tone=success]:border-success-foreground data-[tone=success]:bg-success data-[tone=warning]:border-warning-foreground data-[tone=warning]:bg-warning data-[tone=info]:bg-secondary"
  >
    <Icon size={18} aria-hidden="true" data-tone={notice.tone} className="mt-ds-xs shrink-0 text-muted-foreground data-[tone=error]:text-destructive data-[tone=success]:text-success-foreground data-[tone=warning]:text-warning-foreground" />
    <div className="min-w-0">
      <h3 data-tone={notice.tone} className="type-label text-foreground data-[tone=error]:text-destructive data-[tone=success]:text-success-foreground data-[tone=warning]:text-warning-foreground">{notice.title}</h3>
      <p className="type-body mt-ds-xs break-words text-foreground">{notice.detail}</p>
      {children}
    </div>
  </div>;
}
