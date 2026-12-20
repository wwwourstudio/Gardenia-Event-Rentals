import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowDown, ArrowUpRight, Heart, RotateCw } from "lucide-react";
import { useGardeniaEdit } from "../../lib/gardenia-edit";
import { useGalleryCuration } from "../../lib/gallery-curation";
import { editMoods } from "../../lib/gardenia-matching";
import { useBrowserJepa } from "../../lib/browser-jepa";

export function InspirationHero() {
  const { mood, ideas } = useGardeniaEdit();
  const { photos, loading: photosLoading, taste, like, next, notice, reason, hide } = useGalleryCuration();
  const model = useBrowserJepa();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  // Keep the current photo under the user's controls when a like updates ranking.
  const photo = photos.find(item => item.id === selectedId) || photos[0];
  useEffect(() => { if (photo?.id !== selectedId) setSelectedId(photo?.id || null); }, [photo?.id, selectedId]);
  const direction = editMoods[mood];
  const explanation = photo ? reason(photo) : "A studio mood reference is shown while published gallery photographs are unavailable.";
  const feedbackHelp = photosLoading ? "Gathering published photos…" : !photo ? "No gallery photos are available right now. Choose a mood below to explore styling ideas." : notice || (taste.enabled ? "A like uses this photo’s category for future suggestions. Undo anytime." : "Personal suggestions are off. Turn them on in settings to use your likes.");
  return <header className="atelier-introduction public-hero editorial-shell">
    <div className="grid items-center gap-ds-xl lg:grid-cols-12 lg:gap-ds-2xl">
      <div className="min-w-0 lg:col-span-6">
        <p className="type-caption text-muted-foreground">GARDENIA / INSPIRATION, WITHOUT THE EFFORT</p>
        <h1 className="public-hero-title type-display mt-ds-lg">Your taste.<br /><em>Our starting point.</em></h1>
        <p className="type-body mt-ds-lg max-w-xl text-muted-foreground">Choose a feeling. Like what catches your eye. We’ll bring together gallery inspiration and pieces to consider for your celebration.</p>
        <div className="public-hero-actions mt-ds-xl flex flex-wrap items-center gap-ds-lg"><a href="#edit-mood-heading" className="ds-button ds-button-primary min-h-12 px-ds-lg">Explore your inspiration<ArrowDown size={17} aria-hidden="true" /></a><Link to="/quote" className="type-label inline-flex min-h-12 items-center gap-ds-md border-b border-border hover:border-foreground">Your quote<ArrowUpRight size={16} aria-hidden="true" /></Link></div>
        <p className="type-caption mt-ds-lg max-w-xl text-muted-foreground">No account or model setup needed. You decide what goes into your quote.</p>
        <a href="#saved-inspiration" className="type-label mt-ds-sm inline-flex min-h-11 items-center underline underline-offset-4">{`Your saved ideas (${ideas.length})`}</a>
      </div>
      <figure id="inspiration-photo" className="min-w-0 scroll-mt-ds-3xl lg:col-span-6">
        <div className="relative aspect-[7/5] overflow-hidden bg-secondary"><img key={photo?.image || direction.image} src={photo?.image || direction.image} alt={photo?.alt || direction.alt} {...({ fetchpriority: "high" } as Record<string, string>)} className="h-full w-full object-cover" onError={event => { event.currentTarget.hidden = true; }} /><span className="type-caption pointer-events-none absolute left-ds-md top-ds-md bg-background px-ds-md py-ds-sm text-foreground">{photo ? "FROM THE GARDENIA GALLERIES" : "STUDIO MOOD REFERENCE"}</span></div>
        <figcaption className="type-caption mt-ds-sm text-muted-foreground">{photo?.title || direction.title}</figcaption>
        <div className="mt-ds-md flex flex-wrap gap-ds-sm">
          {photo && <button type="button" aria-pressed={taste.liked.includes(photo.id)} aria-describedby="inspiration-feedback-help" onClick={() => like(photo)} className="ds-button ds-button-secondary min-h-12 gap-ds-sm aria-pressed:bg-primary aria-pressed:text-primary-foreground"><Heart size={15} aria-hidden="true" />{taste.liked.includes(photo.id) ? "Liked · undo" : "More like this"}</button>}
          {photos.length > 1 && <button type="button" onClick={() => { next(); setSelectedId(null); }} className="ds-button ds-button-secondary min-h-12 gap-ds-sm"><RotateCw size={15} aria-hidden="true" />Show another</button>}
          {!photosLoading && !photo && <Link to="/gallery" className="ds-button ds-button-secondary min-h-12 gap-ds-sm">Browse galleries<ArrowUpRight size={15} aria-hidden="true" /></Link>}
        </div>
        <p id="inspiration-feedback-help" role="status" className="type-caption mt-ds-sm text-muted-foreground">{feedbackHelp}</p>
        {photo && <details className="jepa-explanation mt-ds-sm border-b border-border">
          <summary className="type-label flex min-h-12 cursor-pointer items-center justify-between gap-ds-md">Why this photo?<ArrowDown size={15} aria-hidden="true" /></summary>
          <p className="type-body mt-ds-sm text-muted-foreground">{explanation}</p>
          <p className="type-caption mt-ds-sm text-muted-foreground">Room for discovery, not a guaranteed match. JEPA uses descriptions, not image recognition.</p>
          {photo && <div className="mt-ds-sm flex flex-wrap gap-x-ds-lg">
            <button type="button" onClick={() => { hide(photo); setSelectedId(null); }} className="type-label inline-flex min-h-12 items-center underline underline-offset-4">Hide this photo</button>
            <button type="button" onClick={() => model.setReportTarget({ id: photo.id, kind: "photo", title: photo.title || "Gallery photograph", reasons: [explanation, "Published-photo exploration. Local metadata similarity is experimental, not validated match confidence."] })} className="type-label inline-flex min-h-12 items-center underline underline-offset-4">Report a concern</button>
          </div>}
        </details>}
      </figure>
    </div>
  </header>;
}
