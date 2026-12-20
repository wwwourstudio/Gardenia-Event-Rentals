import { Link } from "react-router-dom";
import { CalendarDays, Settings2 } from "lucide-react";
import { InventoryCalendar } from "../components/InventoryCalendar";

export default function Inventory() {
  return <main className="owner-page min-h-screen bg-background px-ds-lg py-ds-xl font-body text-foreground lg:px-ds-2xl lg:py-ds-2xl">
    <header className="owner-page-header mb-ds-xl flex flex-wrap items-start justify-between gap-ds-lg">
      <div><p className="type-caption mb-ds-md uppercase text-muted-foreground">Availability & fulfillment</p><h1 className="owner-page-title">Inventory calendar</h1><p className="type-body mt-ds-md max-w-3xl text-muted-foreground">Review availability, resolve capacity conflicts, and plan upcoming events in day, week, or month view.</p></div>
      <div className="flex items-center gap-ds-lg"><CalendarDays size={32} strokeWidth={1.1} className="hidden shrink-0 2xl:block" /><Link to="/dashboard/settings" className="ds-button ds-button-secondary min-h-12 gap-ds-sm"><Settings2 size={16} />Studio settings</Link></div>
    </header>
    <p className="type-caption mb-ds-xl border border-border bg-secondary p-ds-md">Inventory records are saved on this device, not shared live inventory. Pending requests are not holds; confirmed reservations and explicit inventory blocks reduce availability. Payment verification remains manual.</p>
    <InventoryCalendar />
  </main>;
}
