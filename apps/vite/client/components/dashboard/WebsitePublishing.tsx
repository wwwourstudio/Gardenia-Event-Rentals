import { useState } from "react";
import { Download, RefreshCw, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";
import { useGallery } from "../../lib/gallery-store";
import { useJournal } from "../../lib/journal-store";
import { useRentals } from "../../lib/rental-store";
import { createPublicRelease, publicReleaseFile, usePublicWebsite, validatePublicRelease } from "../../lib/public-website";
import { downloadJournal } from "../../lib/journal-types";

export function WebsitePublishing() {
  const site = usePublicWebsite();
  const gallery = useGallery();
  const journal = useJournal();
  const rentals = useRentals();
  const [reviewed, setReviewed] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const download = () => {
    if (busy || !reviewed) return;
    setBusy(true); setNotice(""); setError("");
    try {
      const release = createPublicRelease({ gallery: { albums: gallery.albums, entries: gallery.entries }, posts: journal.publicPosts, products: rentals.products, blocks: rentals.blocks, categories: rentals.categories, settings: rentals.settings, connections: rentals.connections }, rentals.orders);
      if (!validatePublicRelease(release)) throw new Error("Some public content is incomplete. Check gallery descriptions, product values and published articles before exporting.");
      downloadJournal(release, publicReleaseFile);
      setNotice("Public release download requested. This has not changed the deployed website. Complete the deployment steps, then check the deployed release below.");
    } catch (failure) { setError(failure instanceof Error ? failure.message : "The public release could not be prepared. Your saved content is unchanged."); }
    finally { setBusy(false); }
  };
  return <section aria-labelledby="website-publishing-heading" className="owner-publishing-grid grid min-w-0 gap-ds-xl border border-border bg-card p-ds-lg lg:grid-cols-[1.15fr_1fr] lg:p-ds-xl">
    <div>
      <p className="type-caption text-muted-foreground">PUBLISHING / EVERY VISITOR</p>
      <h2 id="website-publishing-heading" className="type-label mt-ds-sm text-xl">Take the same content beyond this browser</h2>
      <p className="type-body mt-ds-md max-w-prose text-muted-foreground">Studio saves now update open previews on this device. Your hosting still needs a public content release before visitors on other devices can see those changes.</p>
      <p className="type-label mt-ds-lg border border-border bg-secondary p-ds-md">{site.loading ? "Checking deployed content…" : site.release ? `Deployed release: ${new Date(site.release.releasedAt).toLocaleString()}` : "No shared release deployed · browser preview only"}</p>
      {site.release && <p className="type-caption mt-ds-sm text-muted-foreground">{`${site.release.gallery.albums.length} galleries · ${site.release.posts.length} stories · ${site.release.products.length} rental products in the deployed release`}</p>}
      {site.error && <p role="alert" className="type-body mt-ds-md text-destructive">{site.error}</p>}
      <div className="mt-ds-md flex flex-wrap gap-ds-md"><button type="button" onClick={() => { site.retry(); setNotice(""); }} disabled={site.loading} className="ds-button ds-button-secondary gap-ds-sm"><RefreshCw size={16} aria-hidden="true" />Check deployed release</button><Link to="/?published=1" target="_blank" rel="noopener noreferrer" className="type-label inline-flex min-h-12 items-center underline underline-offset-4">View deployed content</Link></div>
      <p className="type-caption mt-ds-lg flex items-start gap-ds-sm text-muted-foreground"><ShieldCheck size={17} className="mt-ds-xs shrink-0" aria-hidden="true" />This release never includes order records, client records, correspondence, draft writing, revisions or account credentials. Calendar data contains only unavailable dates and aggregate quantities, without private notes or event identities.</p>
    </div>
    <div className="owner-publishing-steps border-t border-border pt-ds-xl lg:border-l lg:border-t-0 lg:pl-ds-xl lg:pt-0">
      <h3 className="type-label text-lg">A real, static-site publishing path</h3>
      <ol className="mt-ds-md list-decimal space-y-ds-md pl-ds-lg">
        <li className="type-body">Save your edits, make the intended gallery photos visible, activate products, and publish the intended journal versions.</li>
        <li className="type-body">Download a public release below. Replace <code className="type-caption break-all">apps/vite/public/gardenia-public-content.json</code> in the hosting project with the downloaded file, keeping its exact name.</li>
        <li className="type-body">Deploy the updated hosting project. Every public page reads that same release; no private Studio data is imported into it.</li>
        <li className="type-body">Check the deployed release and open the website outside Studio preview. Repeat these steps when you want to publish later edits.</li>
      </ol>
      <label className="type-body mt-ds-lg flex cursor-pointer items-start gap-ds-md"><input type="checkbox" checked={reviewed} onChange={event => setReviewed(event.target.checked)} className="mt-ds-xs size-5 shrink-0 accent-primary" /><span>I reviewed the public content, prices, stock, unavailable dates, payment rules, dispatch origin and inquiry-form settings. These values will be public.</span></label>
      <button type="button" disabled={!reviewed || busy || gallery.loading || gallery.saving || !!gallery.error || !!journal.storageError} onClick={download} className="ds-button ds-button-primary mt-ds-lg w-full gap-ds-sm disabled:opacity-50"><Download size={17} aria-hidden="true" />Download public release</button>
      {(gallery.error || journal.storageError) && <p role="alert" className="type-body mt-ds-sm text-destructive">Resolve the gallery or journal storage error before preparing a release.</p>}
      {notice && <p role="status" className="type-body mt-ds-md border border-border bg-secondary p-ds-md">{notice}</p>}
      {error && <p role="alert" className="type-body mt-ds-md text-destructive">{error}</p>}
      <p className="type-caption mt-ds-md text-muted-foreground">Published stock is a snapshot, not a live reservation check. Confirm current availability with the studio. Hosted form acceptance is not a booking, payment or inbox-delivery guarantee.</p>
      <p className="type-body mt-ds-md text-warning-foreground">Goods recorded as dispatched or collected stay unavailable in the exported snapshot until you record their physical return and deploy a new release. This protects stock; it is not a return inspection or QC approval.</p>
    </div>
  </section>;
}
