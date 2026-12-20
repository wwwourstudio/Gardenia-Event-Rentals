import { useRef, useState, type ChangeEvent } from "react";
import { ArrowDownToLine, Upload } from "lucide-react";
import { useRentals } from "../../lib/rental-store";
import { parsePreferencesBackup } from "../../lib/studio-preferences";

type Backup = ReturnType<typeof parsePreferencesBackup>;

export function PreferencesBackup({ hasDrafts, busy, onRestored }: { hasDrafts: boolean; busy: boolean; onRestored: (settings: Backup["settings"]) => void }) {
  const { settings, connections, restorePreferences } = useRentals();
  const [pending, setPending] = useState<Backup | null>(null);
  const [fileName, setFileName] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [reading, setReading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const exportBackup = () => {
    setError(""); setMessage("");
    try {
      const blob = new Blob([JSON.stringify({ app: "gardenia-studio", version: 1, exportedAt: new Date().toISOString(), settings, connections }, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob); const anchor = document.createElement("a");
      anchor.href = url; anchor.download = `gardenia-studio-settings-${new Date().toISOString().slice(0, 10)}.json`;
      anchor.click(); window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setMessage("Settings backup prepared. It contains saved preferences only, not unsaved drafts or customer records.");
    } catch { setError("The backup could not be prepared. Please try again."); }
  };
  const chooseFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]; event.target.value = "";
    setPending(null); setError(""); setMessage("");
    if (!file) return;
    if (file.size > 1024 * 1024) { setError("Choose a settings JSON file smaller than 1 MB."); return; }
    setReading(true);
    try { const backup = parsePreferencesBackup(await file.text()); setPending(backup); setFileName(file.name); }
    catch (failure) { setError(failure instanceof SyntaxError ? "This file is not valid JSON. Choose a Gardenia settings backup." : failure instanceof Error ? failure.message : "The backup could not be read."); }
    finally { setReading(false); }
  };
  const restore = () => {
    if (!pending || hasDrafts || busy) return;
    setError("");
    try {
      restorePreferences(pending);
      onRestored(pending.settings); setPending(null); setMessage("Payment, delivery and email preferences restored on this device. Existing orders are unchanged. Test the restored email endpoint before relying on submissions.");
    } catch (failure) {
      setError(failure instanceof Error && failure.message.includes("rollback") ? failure.message : "Restore could not finish because browser storage is unavailable or full. Your open preferences have not been replaced. Free space and try again.");
    }
  };
  return <section className="border border-border bg-card p-ds-lg" aria-labelledby="preferences-backup-title">
    <ArrowDownToLine size={23} className="text-muted-foreground" aria-hidden="true" />
    <h3 id="preferences-backup-title" className="type-body mt-ds-lg font-bold">Back up & restore</h3>
    <p className="type-caption mt-ds-md text-muted-foreground">Move saved payment rules, delivery charges, origin and email templates between browsers with a versioned JSON backup.</p>
    <p className="type-caption mt-ds-md text-muted-foreground">No customer records, inventory, orders, login credentials or verified payments are included. Treat the file as private studio configuration.</p>
    <div className="mt-ds-lg flex flex-col gap-ds-sm">
      <button type="button" onClick={exportBackup} className="ds-button ds-button-secondary min-h-12 gap-ds-sm"><ArrowDownToLine size={16} aria-hidden="true" />Export saved settings</button>
      <label htmlFor="settings-backup-file" className="sr-only">Gardenia settings backup JSON file</label>
      <input ref={fileRef} id="settings-backup-file" type="file" accept=".json,application/json" onChange={chooseFile} className="sr-only" tabIndex={-1} disabled={hasDrafts || busy || reading} />
      <button type="button" onClick={() => fileRef.current?.click()} disabled={hasDrafts || busy || reading} className="ds-button ds-button-secondary min-h-12 gap-ds-sm"><Upload size={16} aria-hidden="true" /><span>{reading ? "Reading backup…" : "Choose backup to restore"}</span></button>
    </div>
    {hasDrafts && <p className="type-caption mt-ds-md text-warning-foreground">Save or discard all rental and email drafts before restoring.</p>}
    {busy && <p className="type-caption mt-ds-md text-warning-foreground">Wait for the connection test to finish before restoring.</p>}
    {pending && <div className="mt-ds-lg border border-border bg-warning p-ds-md">
      <h4 className="type-label text-warning-foreground">Replace saved preferences?</h4><p className="type-caption mt-ds-sm break-all text-warning-foreground">{fileName}</p>
      <dl className="mt-ds-md space-y-ds-sm"><div><dt className="type-caption text-warning-foreground">Reservation minimum</dt><dd className="type-label text-warning-foreground">{pending.settings.depositValue ? `${pending.settings.depositValue}${pending.settings.depositType === "percent" ? "%" : " USD"}` : "Not configured"}</dd></div><div><dt className="type-caption text-warning-foreground">Email endpoint</dt><dd className="type-caption break-all text-warning-foreground">{pending.connections.formEndpoint || "Disconnected"}</dd></div></dl>
      <p className="type-caption mt-ds-md text-warning-foreground">This overwrites saved preferences on this device only. Export the current settings first if you want to keep them.</p>
      <div className="mt-ds-md flex flex-col gap-ds-sm"><button type="button" onClick={restore} disabled={hasDrafts || busy} className="ds-button ds-button-primary min-h-11">Replace & restore settings</button><button type="button" onClick={() => setPending(null)} className="ds-button ds-button-secondary min-h-11">Cancel restore</button></div>
    </div>}
    {error && <p role="alert" className="type-caption mt-ds-lg text-destructive">{error}</p>}
    {message && <p role="status" className="type-caption mt-ds-lg text-success-foreground">{message}</p>}
  </section>;
}
