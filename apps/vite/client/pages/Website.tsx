import { Link } from "react-router-dom";
import { ArrowUpRight, Globe2 } from "lucide-react";
import { WebsiteRoutes } from "../components/dashboard/WebsiteRoutes";
import { WebsitePublishing } from "../components/dashboard/WebsitePublishing";
import { WebsitePhotoLocations } from "../components/dashboard/WebsitePhotoLocations";

export default function Website() {
  return <main className="owner-page min-h-screen bg-background px-ds-md py-ds-xl sm:px-ds-lg lg:p-ds-xl">
    <div className="space-y-ds-xl">
      <header className="owner-page-header flex flex-wrap items-end justify-between gap-ds-lg">
        <div><p className="type-caption flex items-center gap-ds-sm text-muted-foreground"><Globe2 size={16} aria-hidden="true" />COLLECTION & CONTENT / WEBSITE</p><h1 className="owner-page-title mt-ds-md">Studio to website</h1><p className="type-body mt-ds-sm max-w-3xl text-muted-foreground">One place to see what visitors see, find its editor, and take your saved work from this browser to your published website.</p></div>
        <Link to="/?studioPreview=1" target="_blank" rel="noopener noreferrer" className="ds-button ds-button-primary gap-ds-sm">Preview saved website<ArrowUpRight size={16} aria-hidden="true" /></Link>
      </header>
      <WebsiteRoutes />
      <WebsitePublishing />
      <WebsitePhotoLocations />
    </div>
  </main>;
}
