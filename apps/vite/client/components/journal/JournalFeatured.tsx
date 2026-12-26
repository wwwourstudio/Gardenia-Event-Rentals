import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { readingTime, type JournalPost } from "../../lib/journal-types";
import { JournalImage } from "./JournalImage";
import { createFeaturedCompositor } from "../../lib/journal-featured-compositor";

/** Opt-in only, with the existing photograph beneath as an accessible fallback. */
function FeaturedShaderPreview({ source, focalX, focalY }: { source: string; focalX: number; focalY: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const compositor = useRef<ReturnType<typeof createFeaturedCompositor>>();
  const [ready, setReady] = useState(false);
  useEffect(() => () => { compositor.current?.dispose(); compositor.current = undefined; }, []);
  useEffect(() => {
    const canvas = canvasRef.current, host = canvas?.parentElement;
    if (!canvas || !host || typeof IntersectionObserver === "undefined" || typeof ResizeObserver === "undefined") return;
    const image = host.querySelector("img");
    if (!image) return;
    let visible = false, last = "";
    setReady(false);
    const paint = () => {
      if (!visible || document.visibilityState !== "visible" || !image.isConnected) return;
      const bounds = host.getBoundingClientRect();
      const key = `${image.currentSrc || image.src}:${bounds.width}:${bounds.height}:${focalX}:${focalY}`;
      if (!image.complete || !image.naturalWidth || key === last) return;
      last = key;
      if (compositor.current === undefined) compositor.current = createFeaturedCompositor(canvas);
      setReady(compositor.current?.draw(image, bounds.width, bounds.height, focalX, focalY) === true);
    };
    const io = new IntersectionObserver(entries => {
      visible = entries.some(entry => entry.target === host && entry.isIntersecting);
      paint();
    }, { threshold: .01 });
    const ro = new ResizeObserver(paint);
    io.observe(host); ro.observe(host);
    image.addEventListener("load", paint);
    document.addEventListener("visibilitychange", paint);
    const lost = () => { setReady(false); };
    canvas.addEventListener("webglcontextlost", lost);
    return () => {
      io.disconnect(); ro.disconnect();
      image.removeEventListener("load", paint);
      document.removeEventListener("visibilitychange", paint);
      canvas.removeEventListener("webglcontextlost", lost);
      setReady(false);
    };
  }, [source, focalX, focalY]);
  return <canvas ref={canvasRef} aria-hidden="true" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none", visibility: ready ? "visible" : "hidden" }} />;
}
const previewFocal = (raw: string | null) => raw === null || raw.trim() === "" || !Number.isFinite(Number(raw)) ? .5 : Math.max(0, Math.min(1, Number(raw)));

export function JournalFeatured({ posts }: { posts: JournalPost[] }) {
  const location = useLocation();
  const lead = posts[0];
  const preview = new URLSearchParams(location.search);
  const shaderPreview = location.pathname === "/journal" && preview.get("shader-preview") === "1";
  if (!lead?.published) return null;
  const story = lead.published;
  const returnState = { journalReturnTo: `${location.pathname}${location.search}#journal-stories` };

  return <article aria-labelledby="journal-featured-title" data-has-cover={Boolean(story.cover)} className="journal-featured grid items-center gap-ds-lg border-b border-border py-ds-xl lg:grid-cols-12 lg:gap-ds-2xl lg:py-ds-2xl">
    {story.cover && <Link to={`/journal/${story.slug}`} state={returnState} aria-label={`Read ${story.title}`} tabIndex={-1} className="journal-featured-photo block aspect-[3/2] overflow-hidden bg-secondary lg:col-span-7" style={shaderPreview ? { position: "relative" } : undefined}>
      <JournalImage src={story.cover} alt={story.coverAlt || story.title} fetchPriority="high" decoding="async" className="h-full w-full object-cover" />
      {shaderPreview && <FeaturedShaderPreview source={story.cover} focalX={previewFocal(preview.get("shader-x"))} focalY={previewFocal(preview.get("shader-y"))} />}
    </Link>}
    <div data-has-cover={Boolean(story.cover)} className="min-w-0 py-ds-sm lg:col-span-5 data-[has-cover=false]:lg:col-span-12">
      <p className="type-label mb-ds-md text-muted-foreground">FEATURED STORY</p>
      <h2 id="journal-featured-title" tabIndex={-1} className="journal-feature-title type-heading text-balance"><Link to={`/journal/${story.slug}`} state={returnState} className="underline-offset-4 hover:underline">{story.title}</Link></h2>
      {story.excerpt && <p className="type-body mt-ds-lg max-w-prose text-pretty text-muted-foreground">{story.excerpt}</p>}
      <p className="type-caption mt-ds-lg text-muted-foreground">{`${story.category} · ${readingTime(story.content)}`}</p>
      <Link to={`/journal/${story.slug}`} state={returnState} className="type-label mt-ds-lg inline-flex min-h-12 items-center gap-ds-md underline underline-offset-4">Read story <ArrowUpRight size={18} aria-hidden="true" /></Link>
    </div>
  </article>;
}
