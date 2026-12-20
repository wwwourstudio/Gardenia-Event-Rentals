import { Link } from "react-router-dom";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { PublicPageState } from "../components/PublicPageState";

export default function NotFound() {
  return <main className="min-h-screen bg-background text-foreground">
    <PublicPageState
      eyebrow="GARDENIA EVENT DECOR / 404"
      title="A little off the path."
      description="This page may have moved, but there’s still something beautiful to discover. Return home or explore the rental collection."
    >
      <Link to="/" className="ds-button ds-button-primary"><ArrowLeft size={17} aria-hidden="true" />Back to Gardenia</Link>
      <Link to="/rentals" className="ds-button ds-button-secondary">Explore rentals<ArrowUpRight size={17} aria-hidden="true" /></Link>
      <Link to="/contact" className="type-label inline-flex min-h-12 items-center underline underline-offset-4">Contact the studio</Link>
    </PublicPageState>
  </main>;
}
