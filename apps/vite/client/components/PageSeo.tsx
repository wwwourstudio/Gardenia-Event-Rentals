import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { useRentals } from "../lib/rental-store";
import { gardeniaBrand } from "../lib/gardenia-brand";
import { editorial } from "../lib/gardenia-editorial";
import { siteConfig } from "../lib/site-analytics";
import { galleryCover, useGallery } from "../lib/gallery-store";
import { useJournal } from "../lib/journal-store";
import { findPublicJournalPost } from "../lib/journal-recovery";
import { usePublicWebsite } from "../lib/public-website";

const pages: Record<string, { title: string; description: string; image?: string; private?: boolean }> = {
  "/": { title: "Dallas Event Rentals, Floral Design & Styling", description: "Create a celebration that feels entirely yours with Gardenia Event Decor in Dallas. Explore event rentals, expressive floral design and bespoke installations.", image: gardeniaBrand.tablescape },
  "/about": { title: "Our Dallas Floral & Event Design Studio", description: "Meet Gardenia Event Decor, a Dallas floral design and event décor studio bringing natural beauty and thoughtful details to personal celebrations.", image: gardeniaBrand.wedding },
  "/services": { title: "Floral Design, Event Styling & Rental Services in Dallas", description: "Explore Gardenia’s floral artistry, event design, curated rentals and custom installations. Plan a personal celebration with our Dallas event décor studio.", image: editorial.ceremony },
  "/gallery": { title: "Wedding & Event Design Galleries", description: "Explore Gardenia’s galleries, each with its own collection of wedding moments, candlelit celebrations, floral artistry and thoughtful details.", image: editorial.ballroom },
  "/inspiration": { title: "Inspiration — Your Personal Styling Guide", description: "Find your celebration’s direction with Gardenia Inspiration. Explore personal rental recommendations, inspiration palettes, and Gardenia galleries around your taste and setting.", image: gardeniaBrand.tablescape },
  "/journal": { title: "Journal — Notes on Flowers, Design & Gathering", description: "Stories from the Gardenia studio. Explore floral inspiration, thoughtful event planning, and the art of gathering beautifully.", image: editorial.dinner },
  "/contact": { title: "Contact Gardenia Event Decor in Dallas", description: "Tell Gardenia about your celebration. Contact our Dallas studio for floral design, event styling, rental support and custom installation inquiries.", image: editorial.contact },
  "/compass-tools": { title: "Compass — Your Planning Tools", description: "Explore design directions, organise your notebook, compare scenarios, and prepare your personal event brief.", private: true },
  "/planner": { title: "Your Event Planning Desk", description: "Gather your Gardenia event details, estimate dining tables, work through a venue checklist and download your personal event brief.", private: true },
  "/request-quote": { title: "Request a Personal Event Design & Rental Quote", description: "Plan your celebration with Gardenia in Dallas. Share your event date, venue, floral inspiration and rental needs to request a personal proposal.", image: editorial.dinner },
  "/rentals": { title: "Event & Wedding Rental Collection in Dallas", description: "Browse Gardenia’s event rental collection: arches, candleholders, pedestals, glassware and table details. Select your date and build an itemized estimate.", image: gardeniaBrand.candelabra },
  "/custom-pieces": { title: "Custom Arches, Backdrops & Event Installations", description: "Bring your vision to Gardenia. Request custom arches, backdrops, florals and bespoke event installations with your inspiration, date, venue and budget.", image: editorial.stage },
  "/checkout": { title: "Your Reservation Request", description: "Review your Gardenia rental request, event details and required minimum payment.", private: true },
  "/quote": { title: "Your Personal Rental Estimate", description: "Review and prepare your itemized Gardenia rental estimate.", private: true },
  "/dashboard/quotes": { title: "Quote Requests — Studio Workspace", description: "Review Gardenia quote requests, event details, rental selections and studio follow-up.", private: true },
};
function meta(name: string, content: string, property = false) {
  const attr = property ? "property" : "name";
  let tag = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${name}"]`);
  if (!tag) { tag = document.createElement("meta"); tag.setAttribute(attr, name); document.head.appendChild(tag); }
  tag.content = content;
}
export function PageSeo() {
  const { pathname, search } = useLocation();
  const { products } = useRentals();
  const { albums, entries, publicAlbums } = useGallery();
  const { publicPosts } = useJournal();
  const { useLocalContent } = usePublicWebsite();
  useEffect(() => {
    const product = pathname.startsWith("/rentals/") ? products.find(item => item.id === pathname.split("/")[2]) : undefined;
    const isOwner = pathname.startsWith("/dashboard");
    const preview = new URLSearchParams(search).get("preview") === "1";
    const album = pathname.startsWith("/gallery/") ? (preview ? albums : publicAlbums).find(item => item.id === pathname.split("/")[2]) : undefined;
    const cover = album ? galleryCover(album, entries, !preview) : undefined;
    const journalRoute = /^\/(?:journal|blog|post)\/([^/]+)\/?$/.exec(pathname);
    const journalPost = journalRoute ? findPublicJournalPost(publicPosts, journalRoute[1]) : undefined;
    const story = journalPost?.published;
    const page = story ? { title: story.seoTitle || story.title, description: story.seoDescription || story.excerpt, image: story.cover && !story.cover.startsWith("data:") ? story.cover : editorial.dinner, private: false } : product ? { title: `${product.name} | Dallas Event Rentals`, description: product.description.slice(0, 160), image: product.image, private: false } : album ? { title: `${album.title} — Gallery`, description: album.description.slice(0, 160) || "Explore a collection of original Gardenia event photography.", image: cover && !cover.image.startsWith("data:") ? cover.image : editorial.ballroom, private: preview } : pages[pathname] ?? { title: isOwner ? "Owner Studio" : "Page Not Found", description: isOwner ? "Gardenia’s private owner workspace." : "Find your way back to Gardenia Event Decor.", private: true };
    const base = (siteConfig().siteUrl || `${window.location.origin}${import.meta.env.BASE_URL.replace(/\/$/, "")}`).replace(/\/$/, "");
    const canonicalPath = story ? `/journal/${encodeURIComponent(story.slug)}` : pathname === "/blog" ? "/journal" : pathname;
    const privatePage = page.private || (useLocalContent && (pathname === "/journal" || pathname === "/blog" || !!journalRoute || pathname === "/gallery" || pathname.startsWith("/gallery/")));
    const canonical = `${base}${canonicalPath}`;
    const title = `${page.title} | Gardenia Event Decor`;
    const image = page.image ? new URL(page.image, `${base}/`).href : gardeniaBrand.tablescape;
    document.title = title;
    document.documentElement.lang = "en";
    meta("description", page.description);
    meta("robots", privatePage ? "noindex, nofollow" : "index, follow, max-image-preview:large");
    meta("og:title", title, true); meta("og:description", page.description, true); meta("og:type", story ? "article" : "website", true); meta("og:url", canonical, true); meta("og:image", image, true); meta("og:image:alt", story ? story.coverAlt || story.title : product ? product.name : "Gardenia Event Decor — floral artistry and event styling", true); meta("og:site_name", "Gardenia Event Decor", true); meta("og:locale", "en_US", true);
    meta("twitter:card", "summary_large_image"); meta("twitter:title", title); meta("twitter:description", page.description); meta("twitter:image", image);
    let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!link) { link = document.createElement("link"); link.rel = "canonical"; document.head.appendChild(link); }
    link.href = canonical;
    document.getElementById("gardenia-structured-data")?.remove();
    if (!privatePage) {
      const script = document.createElement("script"); script.id = "gardenia-structured-data"; script.type = "application/ld+json";
      const graph: unknown[] = [{ "@type": "WebPage", "@id": `${canonical}#page`, url: canonical, name: title, description: page.description, inLanguage: "en-US", isPartOf: { "@id": `${base}/#website` } }, { "@type": "WebSite", "@id": `${base}/#website`, name: "Gardenia Event Decor", url: `${base}/` }];
      if (pathname === "/") graph.push({ "@type": "LocalBusiness", "@id": `${base}/#studio`, name: "Gardenia Event Decor", url: `${base}/`, image, logo: gardeniaBrand.logo, telephone: "+14699955226", email: "gardeniaeventdecor@gmail.com", address: { "@type": "PostalAddress", streetAddress: "2474 Manana Dr.", addressLocality: "Dallas", addressRegion: "TX", postalCode: "75220", addressCountry: "US" } });
      if (product) graph.push({ "@type": "Product", name: product.name, description: product.description, image, sku: product.id, brand: { "@type": "Brand", name: "Gardenia Event Decor" } });
      if (story && journalPost) graph.push({ "@type": "BlogPosting", headline: story.title, description: page.description, image, author: { "@type": "Organization", name: story.author || "Gardenia Studio" }, mainEntityOfPage: canonical, inLanguage: "en-US", articleSection: story.category });
      script.textContent = JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replace(/</g, "\\u003c"); document.head.appendChild(script);
    }
  }, [pathname, search, products, albums, entries, publicAlbums, publicPosts, useLocalContent]);
  return null;
}
