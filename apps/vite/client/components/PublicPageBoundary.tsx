import { Component, type ReactNode } from "react";
import { Link } from "react-router-dom";

/** Keep the public header and footer reachable if a routed page fails. */
export class PublicPageBoundary extends Component<{ resetKey: string; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }

  componentDidUpdate(previous: Readonly<{ resetKey: string; children: ReactNode }>) {
    if (this.state.failed && previous.resetKey !== this.props.resetKey) this.setState({ failed: false });
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return <main className="min-h-screen bg-background text-foreground">
      <section aria-labelledby="public-recovery-title" className="editorial-shell py-ds-2xl">
        <p className="type-caption text-muted-foreground">GARDENIA / PAGE RECOVERY</p>
        <h1 id="public-recovery-title" className="type-heading mt-ds-lg">This page couldn’t open.</h1>
        <p role="alert" className="type-body mt-ds-md max-w-prose text-muted-foreground">Something interrupted this view. You can still use the menu, return home, or contact the studio. Unsaved changes on this page may need to be re-entered.</p>
        <div className="mt-ds-xl flex flex-wrap gap-ds-md">
          <Link to="/" onClick={() => this.setState({ failed: false })} className="ds-button ds-button-primary">Return home</Link>
          <Link to="/contact" className="ds-button ds-button-secondary">Contact the studio</Link>
          <button type="button" onClick={() => window.location.reload()} className="ds-button ds-button-secondary">Reload this page</button>
        </div>
      </section>
    </main>;
  }
}
