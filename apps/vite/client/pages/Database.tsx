import { useState } from "react";
import { Link } from "react-router-dom";
import { Cloud, Check, ExternalLink, LockKeyhole, LogIn, LogOut, RefreshCw, Upload } from "lucide-react";
import { useStudio } from "../lib/studio-store";
import { useDashboardForm } from "../lib/use-dashboard-form";
import { DashboardFormFeedback } from "../components/dashboard/DashboardFormFeedback";
import { confirmAction } from "../components/ConfirmDialog";

export default function Database() {
  const studio = useStudio();
  const feedback = useDashboardForm();
  const [syncCount, setSyncCount] = useState<number | null>(null);

  const signIn = async () => {
    await feedback.run(async () => {
      await studio.login();
    }, "Signed in with Google. Your private studio records are now syncing.");
  };

  const signOut = async () => {
    if (
      !(await confirmAction({
        title: "Sign out of studio?",
        message: "Sign out of this browser? Your synced cloud records remain safe in Firestore.",
        confirmLabel: "Sign out",
        cancelLabel: "Stay signed in",
      }))
    ) {
      return;
    }
    await feedback.run(async () => {
      await studio.logout();
    }, "Signed out on this browser.");
  };

  const uploadLocal = async () => {
    if (
      !(await confirmAction({
        title: "Sync device records to cloud?",
        message: "Upload your saved device-local clients, drafts, and quote requests into your private Firestore workspace?",
        confirmLabel: "Upload to cloud",
      }))
    ) {
      return;
    }
    await feedback.run(async () => {
      const count = await studio.importLocalToCloud();
      setSyncCount(count);
    }, "Device records synced to your private Firestore database.");
  };

  return (
    <main className="owner-page min-h-screen bg-background px-ds-md py-ds-xl sm:px-ds-lg lg:p-ds-2xl">
      <div className="mx-auto max-w-5xl space-y-ds-xl">
        <header className="owner-page-header flex flex-wrap items-end justify-between gap-ds-lg border-b border-border pb-ds-xl">
          <div>
            <p className="type-caption text-muted-foreground">Studio settings · Data &amp; access</p>
            <h1 className="owner-page-title mt-ds-sm">Cloud sync &amp; access</h1>
            <p className="type-body mt-ds-md max-w-2xl text-muted-foreground">
              Private client contacts, correspondence drafts, and quote requests sync across devices through Google sign-in and owner-only Firestore security rules.
            </p>
          </div>
          <div className="flex items-center gap-ds-sm border border-border bg-secondary px-ds-md py-ds-sm">
            <Cloud size={16} aria-hidden="true" />
            <span className="type-caption whitespace-nowrap">
              {studio.authInitializing
                ? "Checking session…"
                : !studio.user
                  ? "Sign-in required"
                  : studio.isOffline
                    ? studio.pendingSyncCount > 0
                      ? `Offline · ${studio.pendingSyncCount} queued`
                      : "Offline · Cached"
                    : studio.pendingSyncCount > 0
                      ? `Syncing ${studio.pendingSyncCount} pending…`
                      : studio.fromCache
                        ? "Connected · Cached"
                        : "Connected · Live sync"}
            </span>
          </div>
        </header>

        <DashboardFormFeedback form={feedback} />
        {studio.error && (
          <p role="alert" className="type-body border border-destructive p-ds-lg text-destructive">
            {studio.error}
          </p>
        )}

        <div className="grid gap-ds-xl lg:grid-cols-2">
          <section className="border border-border bg-card p-ds-xl">
            <h2 className="type-label flex items-center gap-ds-sm">
              <LockKeyhole size={18} aria-hidden="true" />
              Studio owner account
            </h2>
            {studio.user ? (
              <div className="mt-ds-lg space-y-ds-md">
                <div>
                  <p className="type-label">{studio.user.displayName || "Studio Owner"}</p>
                  <p className="type-body text-muted-foreground">{studio.user.email}</p>
                </div>
                <p className="type-caption text-muted-foreground tabular-nums">
                  {`${studio.clients.length} clients · ${studio.messages.length} messages · ${studio.syncedQuotes.length} quotes · ${studio.syncedProducts.length} rentals · ${studio.syncedBlocks.length} holds · ${studio.syncedOrders.length} bookings`}
                </p>
                <div className="flex flex-wrap gap-ds-sm pt-ds-sm">
                  <button
                    type="button"
                    disabled={feedback.pending}
                    onClick={() => void uploadLocal()}
                    className="ds-button ds-button-primary min-h-11 gap-ds-sm whitespace-nowrap"
                  >
                    <Upload size={15} aria-hidden="true" />
                    Sync local records
                  </button>
                  <button
                    type="button"
                    disabled={feedback.pending}
                    onClick={studio.retryConnection}
                    className="ds-button ds-button-secondary min-h-11 gap-ds-sm whitespace-nowrap"
                  >
                    <RefreshCw size={15} aria-hidden="true" />
                    Refresh sync
                  </button>
                  <button
                    type="button"
                    disabled={feedback.pending}
                    onClick={() => void signOut()}
                    className="ds-button ds-button-secondary min-h-11 gap-ds-sm whitespace-nowrap"
                  >
                    <LogOut size={15} aria-hidden="true" />
                    Sign out
                  </button>
                </div>
                {syncCount !== null && (
                  <p role="status" className="type-caption text-muted-foreground">
                    {syncCount === 0
                      ? "No unsynced device-local records were found."
                      : `Uploaded ${syncCount} local records into your Firestore workspace.`}
                  </p>
                )}
              </div>
            ) : (
              <div className="mt-ds-lg space-y-ds-md">
                <p className="type-body text-muted-foreground">
                  Sign in with Google to unlock private studio records and keep them synchronized across browsers.
                </p>
                <button
                  type="button"
                  disabled={feedback.pending || studio.authInitializing}
                  onClick={() => void signIn()}
                  className="ds-button ds-button-primary min-h-12 gap-ds-sm whitespace-nowrap"
                >
                  <LogIn size={16} aria-hidden="true" />
                  {feedback.pending ? "Opening Google sign-in…" : "Sign in with Google"}
                </button>
              </div>
            )}
          </section>

          <section className="border border-border bg-secondary/40 p-ds-xl">
            <h2 className="type-label flex items-center gap-ds-sm">
              <Check size={18} aria-hidden="true" />
              Database &amp; security
            </h2>
            <dl className="mt-ds-lg space-y-ds-md">
              <div className="flex items-baseline justify-between gap-ds-md border-b border-border pb-ds-sm">
                <dt className="type-caption text-muted-foreground">Project</dt>
                <dd className="type-caption font-mono">{studio.config?.projectId || "Provisioned"}</dd>
              </div>
              <div className="flex items-baseline justify-between gap-ds-md border-b border-border pb-ds-sm">
                <dt className="type-caption text-muted-foreground">Access control</dt>
                <dd className="type-caption">Owner-only verified email rules</dd>
              </div>
              <div className="flex items-baseline justify-between gap-ds-md border-b border-border pb-ds-sm">
                <dt className="type-caption text-muted-foreground">Synced collections</dt>
                <dd className="type-caption">Clients, messages, quotes, rentals, holds, bookings</dd>
              </div>
            </dl>
            <div className="mt-ds-xl flex flex-wrap gap-ds-md">
              <Link to="/dashboard/clients" className="ds-button ds-button-secondary min-h-11 whitespace-nowrap">
                Open client book
              </Link>
              <a
                href={`https://console.firebase.google.com/project/${studio.config?.projectId || ""}/firestore`}
                target="_blank"
                rel="noopener noreferrer"
                className="ds-button ds-button-secondary min-h-11 gap-ds-sm whitespace-nowrap"
              >
                Firebase Console
                <ExternalLink size={14} aria-hidden="true" />
              </a>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
