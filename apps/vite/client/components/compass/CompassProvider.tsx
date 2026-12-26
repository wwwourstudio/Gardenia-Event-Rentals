import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import type { CompassView } from "../../lib/compass";

const entryStep: Record<CompassView, number> = { pathway: 0, context: 0, discover: 1, simulate: 4, prepare: 0, brief: 4 };

function useCompassState() {
  const [open, setOpen] = useState(false);
  const [view, setCurrentView] = useState<CompassView>("context");
  // Keep the current step when the lightbox closes, without creating another
  // copy of the event details or promising that browser storage succeeded.
  const [step, setStep] = useState(0);
  const setView = useCallback((next: CompassView) => {
    setCurrentView(next);
    if (next !== "simulate") setStep(entryStep[next]);
  }, []);
  const close = useCallback(() => {
    setOpen(false);
    setCurrentView(previous => previous === "simulate" ? "pathway" : previous);
  }, []);
  const launch = useCallback((next?: CompassView) => {
    if (next) {
      setCurrentView(next);
      // General entry points resume the plan; targeted actions still take
      // customers directly to the occasion, direction, or completed brief.
      if (next !== "pathway" && next !== "context" && next !== "simulate") setStep(entryStep[next]);
    }
    setOpen(true);
  }, []);
  return { open, view, setView, step, setStep, close, launch };
}
const CompassContext = createContext<ReturnType<typeof useCompassState> | null>(null);
export function CompassProvider({ children }: { children: ReactNode }) {
  const value = useCompassState();
  return <CompassContext.Provider value={value}>{children}</CompassContext.Provider>;
}
export function useCompass() {
  const value = useContext(CompassContext);
  if (!value) throw new Error("CompassProvider is required");
  return value;
}

// Detailed tools share the same plan but own navigation in their URL.
// Override only the panel action, never the global wizard/dialog state.
export function CompassToolNavigation({ children, view, onNavigate }: { children: ReactNode; view: CompassView; onNavigate: (next: CompassView) => void }) {
  const compass = useCompass();
  return <CompassContext.Provider value={{ ...compass, view, setView: onNavigate }}>{children}</CompassContext.Provider>;
}
