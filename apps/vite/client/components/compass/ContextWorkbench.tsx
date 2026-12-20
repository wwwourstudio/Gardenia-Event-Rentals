import { Link } from "react-router-dom";
import { ArrowRight, BookmarkCheck, BookmarkPlus, CornerDownRight } from "lucide-react";
import { useGardeniaEdit } from "../../lib/gardenia-edit";
import { useRentals } from "../../lib/rental-store";
import { useGallery } from "../../lib/gallery-store";
import { useJournal } from "../../lib/journal-store";
import { moodFromText } from "../../lib/gardenia-matching";
import type { Keepsake } from "../../lib/celebration-notebook";
import { useCompass } from "./CompassProvider";
import { NotebookSummary, InquiryComposer, SupportFinder } from "./ContextTools";
import { PieceComparison } from "./PieceComparison";
import { VenueLens } from "./VenueLens";
import { useCompassSourcePath } from "./useCompassSourcePath";

export function ContextWorkbench() {
  const pathname = useCompassSourcePath();
  const { products, cart, address } = useRentals();
  const { publicAlbums } = useGallery();
  const { publicPosts } = useJournal();
  const { ideas, keep, chooseAlbum, chooseMood, validDate } = useGardeniaEdit();
  const { setView } = useCompass();
  let id = "";
  try { id = decodeURIComponent(pathname.split("/")[2] || ""); } catch { /* A malformed URL is not a source. */ }
  const product = pathname.startsWith("/rentals/") ? products.find(item => item.id === id && item.active) : undefined;
  const album = pathname.startsWith("/gallery/") ? publicAlbums.find(item => item.id === id) : undefined;
  const story = pathname.startsWith("/journal/") ? publicPosts.find(post => post.published?.slug === id)?.published : undefined;
  const source: Keepsake | null = product ? { kind: "product", id: product.id, title: product.name, text: `${product.name} ${product.category} ${product.description}` } : album ? { kind: "gallery", id: album.id, title: album.title, text: `${album.title} ${album.category} ${album.description}` } : story ? { kind: "story", id: story.slug, title: story.title, text: `${story.title} ${story.excerpt} ${story.tags.join(" ")}` } : null;
  const saved = source && ideas.some(idea => idea.id === source.id && idea.kind === source.kind);
  const commerce = pathname.startsWith("/rentals");
  const editorial = pathname.startsWith("/gallery") || pathname.startsWith("/journal") || pathname === "/inspiration";
  const preparation = ["/quote", "/checkout", "/contact", "/request-quote", "/planner"].includes(pathname);
  const title = commerce ? "Consider the whole setting." : editorial ? "Keep the feeling. Connect the details." : preparation ? "A clearer path to your celebration." : "One occasion. Every connection.";
  const description = commerce ? "Compare real catalog details, then catch the venue questions that beautiful photographs cannot answer." : editorial ? "Carry inspiration into your plan. Saved captions connect to rental suggestions through shared design terms—not visual AI recognition." : preparation ? "Bring the practical details and the inspiration together before you take the next step." : "Find your starting point, keep the ideas that resonate, and carry one thoughtful brief from inspiration to inquiry.";
  return <div className="space-y-ds-xl">
    <header><span className="type-caption text-muted-foreground">HERE & NOW / PAGE-SPECIFIC TOOLS</span><h3 className="type-heading mt-ds-sm text-balance">{title}</h3><p className="type-body mt-ds-md max-w-3xl text-pretty text-muted-foreground">{description}</p></header>
    <div className="grid items-start gap-ds-xl lg:grid-cols-12">
      <div className="min-w-0 space-y-ds-xl lg:col-span-8">
        {source && <section className="border-l border-primary bg-secondary/50 p-ds-lg lg:p-ds-xl" aria-label="Current page inspiration"><span className="type-caption text-muted-foreground">FROM THIS PAGE</span><h4 className="type-heading mt-ds-sm text-balance">{source.title}</h4><p className="type-body mt-ds-md text-muted-foreground">{source.kind === "product" ? "Keep this piece for comparison. Saving is separate from adding it to your quote." : "Keep this public story or collection as a design reference. No photographed objects are assumed rentable."}</p><div className="mt-ds-lg flex flex-wrap gap-ds-sm"><button type="button" onClick={() => keep(source)} disabled={!!saved} className="ds-button ds-button-primary min-h-12 gap-ds-sm disabled:opacity-60">{saved ? <BookmarkCheck size={16} aria-hidden="true" /> : <BookmarkPlus size={16} aria-hidden="true" />}{saved ? "Kept in your notebook" : "Keep this idea"}</button>{source.kind !== "product" && <button type="button" onClick={() => { if (album) chooseAlbum(album.id); else chooseMood(moodFromText(source.text)); setView("discover"); }} className="ds-button ds-button-secondary min-h-12 gap-ds-sm">Explore this direction<ArrowRight size={16} aria-hidden="true" /></button>}</div></section>}
        {commerce && <PieceComparison />}
        {editorial && <section className="border border-border p-ds-lg lg:p-ds-xl" aria-labelledby="inspiration-bridge-title"><span className="type-caption text-muted-foreground">INSPIRATION INTO INTENTION</span><h4 id="inspiration-bridge-title" className="type-heading mt-ds-sm">Follow a beautiful thread.</h4><p className="type-body mt-ds-md text-muted-foreground">Explore a collection or story, save its point of view, then see the real catalog pieces that share its language.</p><div className="mt-ds-lg flex flex-wrap gap-ds-sm"><Link to="/gallery" className="ds-button ds-button-secondary min-h-12">Explore collections</Link><Link to="/journal" className="ds-button ds-button-secondary min-h-12">Read the Journal</Link><button type="button" onClick={() => setView("discover")} className="ds-button ds-button-primary min-h-12">Find related pieces</button></div></section>}
        {!commerce && !editorial && !preparation && <SupportFinder />}
        {(commerce || preparation) && <VenueLens />}
        {preparation && <InquiryComposer />}
        <section className="flex flex-col justify-between gap-ds-lg border-y border-border py-ds-lg sm:flex-row sm:items-center" aria-labelledby="context-next-title"><div><h4 id="context-next-title" className="type-label flex items-center gap-ds-sm"><CornerDownRight size={16} aria-hidden="true" />Your next useful step</h4><p className="type-body mt-ds-sm text-muted-foreground">{!validDate ? "Choose a date before relying on any availability cue." : !cart.length ? "A date is in place. Find the pieces that belong in your setting." : !address.trim() ? "Add your venue so the studio can review location and access." : "Your ideas and pieces are gathered. Review the quote before sharing."}</p></div>{!validDate || (cart.length > 0 && !address.trim()) ? <button type="button" onClick={() => setView("prepare")} className="ds-button ds-button-secondary min-h-12 shrink-0">Refine event details</button> : <Link to={cart.length ? "/quote" : "/rentals"} className="ds-button ds-button-secondary min-h-12 shrink-0">{cart.length ? "Review my quote" : "Explore rentals"}</Link>}</section>
      </div>
      <div className="min-w-0 lg:col-span-4"><NotebookSummary /></div>
    </div>
  </div>;
}
