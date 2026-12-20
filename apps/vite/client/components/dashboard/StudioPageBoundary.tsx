import { Component, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { CircleAlert, RefreshCw } from "lucide-react";

type Props = { resetKey: string; children: ReactNode };

/** A failed panel must not take the owner's navigation and recovery links with it. */
export class StudioPageBoundary extends Component<Props, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() { return { failed: true }; }

  componentDidUpdate(previous: Props) {
    if (this.state.failed && previous.resetKey !== this.props.resetKey) this.setState({ failed: false });
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return <main className="owner-page min-h-screen bg-background p-ds-lg lg:p-ds-2xl">
      <section aria-labelledby="studio-recovery-title" className="border border-border bg-card p-ds-lg lg:p-ds-xl">
        <CircleAlert size={24} className="text-destructive" aria-hidden="true" />
        <h1 id="studio-recovery-title" className="owner-page-title mt-ds-lg">This workspace couldn’t open</h1>
        <p role="alert" className="type-body mt-ds-md max-w-2xl text-muted-foreground">A page error interrupted this view. You can still use Studio navigation. Reload to try again; unsaved changes from the interrupted view may need to be re-entered.</p>
        <div className="mt-ds-xl flex flex-wrap gap-ds-sm">
          <button type="button" onClick={() => window.location.reload()} className="ds-button ds-button-primary"><RefreshCw size={16} aria-hidden="true" />Reload studio</button>
          <Link to="/dashboard" onClick={() => this.setState({ failed: false })} className="ds-button ds-button-secondary">Return to overview</Link>
          <Link to="/dashboard/connections" className="ds-button ds-button-secondary">Review connections</Link>
        </div>
      </section>
    </main>;
  }
}
