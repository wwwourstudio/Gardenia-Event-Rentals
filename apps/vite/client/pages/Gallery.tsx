import { GalleryDirectory } from "../components/GalleryDirectory";
import { GalleryNextChapter } from "../components/GalleryNextChapter";
import { PublicPageState } from "../components/PublicPageState";
import { useGallery } from "../lib/gallery-store";
import { useWebsitePhotography } from "../lib/website-photography";
import "../components/gallery-editorial.css";

export default function Gallery() {
  const { loading, error } = useGallery();
  const { galleryAlbums, albumEntries } = useWebsitePhotography();
  if (loading) return <main className="min-h-screen bg-background text-foreground"><PublicPageState loading eyebrow="THE GARDENIA GALLERIES" title="A moment for the details." description="Gathering the Gardenia galleries…" /></main>;
  return <main className="gallery-editorial min-h-screen bg-background text-foreground">
    {error && <aside className="border-b border-border bg-secondary"><p role="status" className="type-body editorial-shell py-ds-md text-muted-foreground">Saved galleries couldn’t be loaded. Showing the collections currently available in this browser.</p></aside>}
    <GalleryDirectory albums={galleryAlbums} entries={albumEntries} />
    <GalleryNextChapter />
  </main>;
}
