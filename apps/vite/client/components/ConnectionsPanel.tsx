import { useId, useState, type KeyboardEvent } from "react";
import { CreditCard, Mail, Radio } from "lucide-react";
import { useRentals } from "../lib/rental-store";
import { EmailSettingsPanel } from "./EmailSettingsPanel";
import { StripeSetupPanel } from "./StripeSetupPanel";
import { confirmAction } from "./ConfirmDialog";

export function ConnectionsPanel() {
  const { notifications, setNotifications } = useRentals();
  const [tab, setTab] = useState("stripe");
  const id = useId();
  const navigateTabs = (event: KeyboardEvent<HTMLDivElement>) => {
    const keys = ["ArrowLeft", "ArrowRight", "Home", "End"];
    if (!keys.includes(event.key)) return;
    event.preventDefault();
    const tabs = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]'));
    const index = tabs.indexOf(document.activeElement as HTMLButtonElement);
    const next = event.key === "Home" ? 0 : event.key === "End" ? tabs.length - 1 : (index + (event.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length;
    tabs[next]?.focus(); tabs[next]?.click();
  };
  return <section className="mt-ds-xl border border-border" aria-labelledby={`${id}-heading`}>
    <div className="flex flex-wrap items-start justify-between gap-ds-lg border-b border-border bg-secondary/50 p-ds-lg md:p-ds-xl">
      <div><p className="type-caption mb-ds-sm text-muted-foreground">CHECKOUT & CORRESPONDENCE</p><h2 id={`${id}-heading`} className="type-label">A considered experience, behind the scenes.</h2><p className="type-body mt-ds-md max-w-3xl text-muted-foreground">Manage payment handoffs, studio email preferences and submission activity. Every service status is explicit; nothing is silently simulated.</p></div>
      <span className="type-caption border border-border bg-background px-ds-md py-ds-sm">Local configuration · not an authenticated owner account</span>
    </div>
    <div className="ds-tabs p-ds-lg md:p-ds-xl">
      <div role="tablist" aria-label="Checkout and communication settings" className="ds-tab-list flex flex-wrap" onKeyDown={navigateTabs}>
        <button type="button" role="tab" id={`${id}-stripe`} aria-controls={`${id}-stripe-panel`} aria-selected={tab === "stripe"} tabIndex={tab === "stripe" ? 0 : -1} onClick={() => setTab("stripe")} className="ds-tab min-h-12 gap-ds-sm"><CreditCard size={16} />Stripe & reservations</button>
        <button type="button" role="tab" id={`${id}-email`} aria-controls={`${id}-email-panel`} aria-selected={tab === "email"} tabIndex={tab === "email" ? 0 : -1} onClick={() => setTab("email")} className="ds-tab min-h-12 gap-ds-sm"><Mail size={16} />Email settings & templates</button>
        <button type="button" role="tab" id={`${id}-activity`} aria-controls={`${id}-activity-panel`} aria-selected={tab === "activity"} tabIndex={tab === "activity" ? 0 : -1} onClick={() => setTab("activity")} className="ds-tab min-h-12 gap-ds-sm"><Radio size={16} />Submission activity</button>
      </div>
      <div role="tabpanel" id={`${id}-stripe-panel`} aria-labelledby={`${id}-stripe`} hidden={tab !== "stripe"} tabIndex={0} className="ds-tab-panel"><StripeSetupPanel /></div>
      <div role="tabpanel" id={`${id}-email-panel`} aria-labelledby={`${id}-email`} hidden={tab !== "email"} tabIndex={0} className="ds-tab-panel"><EmailSettingsPanel /></div>
      <div role="tabpanel" id={`${id}-activity-panel`} aria-labelledby={`${id}-activity`} hidden={tab !== "activity"} tabIndex={0} className="ds-tab-panel py-ds-lg">
        <div className="flex flex-wrap items-center justify-between gap-ds-md"><h3 className="type-label">Recent submissions & connection tests</h3><button type="button" disabled={!notifications.length} className="type-caption min-h-11 underline disabled:opacity-50" onClick={() => { void confirmAction("Clear the local notification log? This does not recall emails or clear the provider’s history.").then(confirmed => { if (confirmed) setNotifications([]); }); }}>Clear local log</button></div>
        <p className="type-caption mt-ds-sm text-muted-foreground">Service acceptance is not inbox delivery. This log contains no customer email addresses or message bodies. A pending test after refresh has unknown delivery; check the provider before retrying.</p>
        {!notifications.length ? <p className="type-body my-ds-xl border border-dashed border-border p-ds-xl text-muted-foreground">No submissions yet. Inquiry submissions and real template tests will appear here.</p> : <ul className="mt-ds-lg divide-y divide-border">{notifications.map((entry, index) => <li key={entry.id} className="notification-entry py-ds-lg"><div className="flex flex-wrap justify-between gap-ds-md"><p className="type-label">{`${entry.kind} · ${entry.reference}`}</p><span data-status={entry.state} className="type-caption border border-border bg-secondary px-ds-sm py-ds-xs data-[status=failed]:text-destructive data-[status=accepted]:text-success-foreground">{entry.state === "sending" ? "Pending / delivery unknown" : entry.state === "accepted" ? "Service accepted" : "Not confirmed"}</span></div><p className="type-caption mt-ds-sm text-muted-foreground">{entry.detail}</p><time dateTime={entry.created} className="type-caption mt-ds-sm block text-muted-foreground">{new Date(entry.created).toLocaleString()}</time></li>)}</ul>}
      </div>
    </div>
  </section>;
}
