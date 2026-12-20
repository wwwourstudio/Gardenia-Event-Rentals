import { Link, Navigate, useLocation, useParams } from "react-router-dom";
import { useJournal } from "../lib/journal-store";
import { JournalStory } from "../components/journal/JournalStory";
import { JournalRelated } from "../components/journal/JournalRelated";
import { JournalInvitation } from "../components/journal/JournalInvitation";
import { PublicPageState } from "../components/PublicPageState";
import { useWebsitePhotography } from "../lib/website-photography";
import { usePublicWebsite } from "../lib/public-website";
import { findPublicJournalPost } from "../lib/journal-recovery";
import "../components/journal/journal.css";
import "../components/journal/journal-public.css";

export default function JournalArticle() {
  const { article } = useWebsitePhotography();
  const location = useLocation();
  const candidate = location.state?.journalReturnTo;
  const backTo = typeof candidate === "string" && /^\/journal(?:[?#]|$)/.test(candidate) ? candidate : "/journal#journal-stories";
  const { slug } = useParams();
  const { publicPosts } = useJournal();
  const { loading, error, retry } = usePublicWebsite();
  const post = findPublicJournalPost(publicPosts, slug);
  if (!post?.published && loading) return <main className="min-h-screen bg-background text-foreground"><PublicPageState eyebrow="THE GARDENIA JOURNAL" title="Opening your story." description="Loading the published Journal. Your reading link will stay in place." loading /></main>;
  if (!post?.published && error) return <main className="min-h-screen bg-background text-foreground"><PublicPageState eyebrow="THE GARDENIA JOURNAL" title="The Journal couldn’t be loaded." description="We couldn’t check this story’s published version. Please try again, or browse the available stories."><button type="button" onClick={retry} className="ds-button ds-button-primary">Try again</button><Link to="/journal" className="ds-button ds-button-secondary">Browse stories</Link></PublicPageState></main>;
  if (!post?.published) return <main className="min-h-screen bg-background text-foreground"><PublicPageState eyebrow="THE GARDENIA JOURNAL" title="This story isn’t on view." description="It may have moved or returned to the writing desk. You can still explore notes on flowers, gathering, and the details in between."><Link to="/journal" className="ds-button ds-button-primary">Explore the journal</Link></PublicPageState></main>;
  const canonical = `/journal/${encodeURIComponent(post.published.slug)}`;
  if (location.pathname !== canonical && location.pathname !== `${canonical}/`) return <Navigate to={`${canonical}${location.search}${location.hash}`} state={location.state} replace />;
  return <main className="journal-post journal-redesign min-h-screen bg-background text-foreground"><JournalStory key={slug} story={article(post.published)} backTo={backTo} /><JournalRelated key={slug} story={post.published} /><JournalInvitation article /></main>;
}
