import { Link } from "react-router-dom";
import { ArrowLeft, Search } from "lucide-react";

export default function StudioNotFound() {
  return <main className="owner-page min-h-screen bg-background p-ds-lg lg:p-ds-2xl">
    <header className="owner-page-header">
      <p className="type-caption mb-ds-sm text-muted-foreground">STUDIO / PAGE NOT FOUND</p>
      <h1 className="owner-page-title">That workspace isn’t here</h1>
      <p className="type-body mt-ds-md max-w-2xl text-muted-foreground">This Studio link may be out of date. Choose a workspace from the navigation or use Search studio to find a product, request, order, or client.</p>
    </header>
    <div className="mt-ds-xl flex flex-wrap gap-ds-sm">
      <Link to="/dashboard" className="ds-button ds-button-primary"><ArrowLeft size={16} aria-hidden="true" />Return to overview</Link>
      <Link to="/dashboard/quotes" className="ds-button ds-button-secondary"><Search size={16} aria-hidden="true" />Open quote desk</Link>
    </div>
  </main>;
}
