import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { AtelierIntro } from "../components/inspiration/AtelierIntro";
import { AtelierDirection } from "../components/inspiration/AtelierDirection";
import { AtelierEventInputs } from "../components/inspiration/AtelierEventInputs";
import { AtelierDiscover, type AtelierView } from "../components/inspiration/AtelierDiscover";
import { AtelierPlan } from "../components/inspiration/AtelierPlan";
import { AtelierDesignBoard } from "../components/inspiration/AtelierDesignBoard";
import { BrowserJepaStudio } from "../components/inspiration/BrowserJepaStudio";
import { JepaRecommendationReport } from "../components/inspiration/JepaRecommendationReport";
import { AtelierNextSteps } from "../components/inspiration/AtelierNextSteps";
import { useGardeniaEdit } from "../lib/gardenia-edit";
import { useGallery } from "../lib/gallery-store";
import { editMoods, type EditMood } from "../lib/gardenia-matching";
import "../components/inspiration/atelier.css";

export default function Inspiration() {
  const [params] = useSearchParams();
  const location = useLocation();
  const { hash } = location;
  const navigate = useNavigate();
  const { chooseAlbum, chooseMood, sourceAlbum } = useGardeniaEdit();
  const { loading } = useGallery();
  const applied = useRef("");
  const [sourceError, setSourceError] = useState("");
  const requestedView = params.get("view");
  const view: AtelierView = requestedView === "galleries" || requestedView === "journal" || requestedView === "saved" ? requestedView : "rentals";
  const setView = (nextView: AtelierView) => {
    const next = new URLSearchParams(params);
    if (nextView === "rentals") next.delete("view"); else next.set("view", nextView);
    navigate({ pathname: location.pathname, search: next.toString(), hash }, { preventScrollReset: true });
  };
  const [savedReview, setSavedReview] = useState(0);
  const requestedGallery = params.get("gallery");
  const requestedMood = params.get("mood");
  useEffect(() => {
    const key = `${requestedGallery || ""}|${requestedMood || ""}`;
    if (applied.current === key || loading) return;
    applied.current = key;
    setSourceError("");
    if (requestedGallery) {
      if (sourceAlbum?.id === requestedGallery) return;
      try { if (!chooseAlbum(requestedGallery)) setSourceError("That gallery is no longer published. Choose a direction below; your saved ideas are still here."); }
      catch { setSourceError("Your starting point couldn’t be saved in this browser. Your existing edit is kept; restore storage and choose a direction below."); }
    } else if (requestedMood && Object.prototype.hasOwnProperty.call(editMoods, requestedMood)) {
      try { chooseMood(requestedMood as EditMood); }
      catch { setSourceError("Your requested direction couldn’t be saved. Your existing edit is kept; restore browser storage and try again."); }
    }
  }, [requestedGallery, requestedMood, loading, chooseAlbum, chooseMood, sourceAlbum]);
  useEffect(() => {
    if (hash === "#saved-inspiration" || hash === "#edit-results-heading" || hash === "#edit-mood-heading" || hash === "#atelier-browser-model" || hash === "#atelier-design-board") {
      requestAnimationFrame(() => document.getElementById(hash.slice(1))?.scrollIntoView({ block: "start" }));
    }
  }, [hash]);
  const reviewSaved = () => {
    setView("saved");
    setSavedReview(previous => previous + 1);
    requestAnimationFrame(() => {
      const heading = document.getElementById("edit-results-heading");
      heading?.scrollIntoView({ block: "start", behavior: "auto" });
      heading?.focus({ preventScroll: true });
    });
  };
  const buildEdit = () => {
    setView("rentals");
    requestAnimationFrame(() => {
      const heading = document.getElementById("atelier-board-heading");
      heading?.scrollIntoView({ block: "start" });
      heading?.focus({ preventScroll: true });
    });
  };
  return <main className="atelier-v2 min-h-screen bg-background text-foreground">
    <AtelierIntro onReviewSaved={reviewSaved} />
    <div className="editorial-shell">
      {sourceError && <p role="status" className="type-body mt-ds-lg border-l-2 border-destructive bg-secondary p-ds-md text-destructive">{sourceError}</p>}
      <AtelierDirection />
      <AtelierEventInputs onBuild={buildEdit} />
      <AtelierDesignBoard />
      <div className="atelier-desk mt-ds-2xl grid items-start gap-ds-2xl xl:grid-cols-[minmax(0,1fr)_32%]">
        <AtelierDiscover view={view} setView={setView} savedReview={savedReview} />
        <AtelierPlan onReviewSaved={reviewSaved} />
      </div>
      <section aria-label="Optional suggestion settings" className="pb-ds-xl">
        <BrowserJepaStudio />
      </section>
    </div>
    <AtelierNextSteps />
    <JepaRecommendationReport />
  </main>;
}
