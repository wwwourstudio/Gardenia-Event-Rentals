import { useEffect, useRef, type KeyboardEvent } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, Compass } from "lucide-react";
import type { CompassView } from "../lib/compass";
import { CompassToolNavigation, useCompass } from "../components/compass/CompassProvider";
import { PathwayWorkbench } from "../components/compass/PathwayWorkbench";
import { ContextWorkbench } from "../components/compass/ContextWorkbench";
import { SceneDirections } from "../components/compass/SceneDirections";
import { SceneSimulator } from "../components/compass/SceneSimulator";
import { ScenePlan } from "../components/compass/ScenePlan";

const tools: CompassView[] = ["pathway", "context", "discover", "simulate", "prepare"];

export default function CompassTools() {
  const { setView, launch } = useCompass();
  const [params] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const requested = params.get("tool");
  const view: CompassView = tools.includes(requested as CompassView) ? requested as CompassView : "pathway";
  const tabs = useRef<HTMLDivElement>(null);
  const actionFocus = useRef<CompassView | null>(null);
  useEffect(() => {
    setView(view);
  }, [view, setView]);
  const selectTool = (tool: CompassView) => {
    const next = new URLSearchParams(params);
    if (tool === "pathway") next.delete("tool"); else next.set("tool", tool);
    navigate({ pathname: location.pathname, search: next.toString(), hash: location.hash }, { preventScrollReset: true });
  };
  const navigateFromPanel = (next: CompassView) => {
    const tool = next === "brief" ? "prepare" : next;
    if (!tools.includes(tool)) return;
    actionFocus.current = tool;
    selectTool(tool);
  };
  useEffect(() => {
    if (actionFocus.current !== view) return;
    actionFocus.current = null;
    const target = document.getElementById(view === "prepare" ? "compass-plan-date" : `tools-panel-${view}`);
    target?.focus();
  }, [view]);
  const navigateTabs = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    const buttons = Array.from(tabs.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]') || []);
    const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
    if (index < 0) return;
    event.preventDefault();
    const next = event.key === "Home" ? 0 : event.key === "End" ? buttons.length - 1 : (index + (event.key === "ArrowRight" ? 1 : -1) + buttons.length) % buttons.length;
    buttons[next]?.click(); buttons[next]?.focus();
  };
  return <main className="min-h-screen bg-background text-foreground">
    <header className="editorial-shell py-ds-xl">
      <Link to="/planner" className="type-caption inline-flex min-h-11 items-center gap-ds-sm text-muted-foreground underline underline-offset-4"><ArrowLeft size={15} aria-hidden="true" />Planning desk</Link>
      <div className="mt-ds-md flex flex-wrap items-end justify-between gap-ds-lg"><div><span className="type-caption flex items-center gap-ds-sm text-muted-foreground"><Compass size={16} aria-hidden="true" />COMPASS / OPTIONAL PLANNING WORKSPACE</span><h1 className="type-heading mt-ds-sm">A little more room to explore.</h1><p className="type-body mt-ds-md max-w-2xl text-muted-foreground">Fine-tune recommendations, compare scenarios, manage notebook references, and prepare your full brief. All use the same event plan.</p></div><button type="button" onClick={() => launch("pathway")} className="ds-button ds-button-primary min-h-12 gap-ds-sm">Return to the step-by-step guide<ArrowRight size={16} aria-hidden="true" /></button></div>
      <p className="type-caption mt-ds-lg text-muted-foreground">JEPA-inspired prototype · local, rule-based guidance · no live model or inventory connection</p>
    </header>
    <div className="editorial-shell pb-ds-2xl">
      <div ref={tabs} role="tablist" aria-label="Detailed Compass planning tools" onKeyDown={navigateTabs} className="ds-tab-list flex-wrap gap-x-ds-xl gap-y-ds-sm">
        <button type="button" role="tab" id="tools-tab-pathway" aria-controls="tools-panel-pathway" aria-selected={view === "pathway"} tabIndex={view === "pathway" ? 0 : -1} onClick={() => selectTool("pathway")} className="ds-tab min-h-12">Pathway & preferences</button>
        <button type="button" role="tab" id="tools-tab-context" aria-controls="tools-panel-context" aria-selected={view === "context"} tabIndex={view === "context" ? 0 : -1} onClick={() => selectTool("context")} className="ds-tab min-h-12">Notebook & tools</button>
        <button type="button" role="tab" id="tools-tab-discover" aria-controls="tools-panel-discover" aria-selected={view === "discover"} tabIndex={view === "discover" ? 0 : -1} onClick={() => selectTool("discover")} className="ds-tab min-h-12">Pieces & inspiration</button>
        <button type="button" role="tab" id="tools-tab-simulate" aria-controls="tools-panel-simulate" aria-selected={view === "simulate"} tabIndex={view === "simulate" ? 0 : -1} onClick={() => selectTool("simulate")} className="ds-tab min-h-12">Compare & save scenarios</button>
        <button type="button" role="tab" id="tools-tab-prepare" aria-controls="tools-panel-prepare" aria-selected={view === "prepare"} tabIndex={view === "prepare" ? 0 : -1} onClick={() => selectTool("prepare")} className="ds-tab min-h-12">Full event brief</button>
      </div>
      <CompassToolNavigation view={view} onNavigate={navigateFromPanel}>
      <div role="tabpanel" id="tools-panel-pathway" aria-labelledby="tools-tab-pathway" hidden={view !== "pathway"} tabIndex={0} className="pt-ds-xl">{view === "pathway" && <PathwayWorkbench />}</div>
      <div role="tabpanel" id="tools-panel-context" aria-labelledby="tools-tab-context" hidden={view !== "context"} tabIndex={0} className="pt-ds-xl">{view === "context" && <ContextWorkbench />}</div>
      <div role="tabpanel" id="tools-panel-discover" aria-labelledby="tools-tab-discover" hidden={view !== "discover"} tabIndex={0} className="pt-ds-xl">{view === "discover" && <SceneDirections />}</div>
      <div role="tabpanel" id="tools-panel-simulate" aria-labelledby="tools-tab-simulate" hidden={view !== "simulate"} tabIndex={0} className="pt-ds-xl">{view === "simulate" && <SceneSimulator />}</div>
      <div role="tabpanel" id="tools-panel-prepare" aria-labelledby="tools-tab-prepare" hidden={view !== "prepare"} tabIndex={0} className="pt-ds-xl">{view === "prepare" && <ScenePlan />}</div>
      </CompassToolNavigation>
    </div>
  </main>;
}
