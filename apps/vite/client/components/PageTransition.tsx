import { Suspense, useEffect, useLayoutEffect, useRef, type MutableRefObject, type ReactNode } from "react";
import { useLocation, useNavigationType, useOutlet } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { restorePagePosition } from "../lib/restore-page-position";
import "./page-polish.css";

const positions = new Map<string, { top: number; left: number }>();

type SceneProps = {
  children: ReactNode;
  pathname: string;
  hash: string;
  historyKey: string;
  navigation: ReturnType<typeof useNavigationType>;
  previousPage: MutableRefObject<string | null>;
};

function RouteScene({ children, pathname, hash, historyKey, navigation, previousPage }: SceneProps) {
  const reducedMotion = useReducedMotion();
  const firstScene = previousPage.current === null;

  // The outgoing route unmounts immediately. Filter/query updates keep the
  // same scene, preserving input values, scroll and focus.
  useLayoutEffect(() => {
    const page = `${pathname}${hash}`;
    const changed = previousPage.current !== page;
    const firstVisit = previousPage.current === null;
    previousPage.current = page;
    let position = { top: window.scrollY, left: window.scrollX };
    const remember = () => { position = { top: window.scrollY, left: window.scrollX }; };
    window.addEventListener("scroll", remember, { passive: true });
    const cancelRestoration = restorePagePosition({ hash, saved: navigation === "POP" ? positions.get(historyKey) : undefined, changed });
    const frame = window.requestAnimationFrame(() => {
      // Redirects and preview-driven route changes can occur before any user
      // activation; embedded documents must not request focus in that case.
      // An open dialog also owns focus until it closes.
      if (changed && !hash && (!firstVisit || navigation === "PUSH")
        && navigator.userActivation?.hasBeenActive !== false
        && !document.querySelector("dialog[open]")) {
        document.getElementById(pathname.startsWith("/dashboard") ? "owner-content" : "page-content")?.focus({ preventScroll: true });
      }
      remember();
    });
    return () => {
      cancelRestoration();
      window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", remember);
      positions.set(historyKey, position);
      if (positions.size > 80) {
        const oldest = positions.keys().next().value;
        if (oldest !== undefined) positions.delete(oldest);
      }
    };
  }, [pathname, hash, historyKey, navigation, previousPage]);

  return <motion.div data-route-presence="present"
    initial={firstScene || reducedMotion ? false : { opacity: 0 }} animate={{ opacity: 1 }}
    transition={{ duration: reducedMotion ? 0 : pathname.startsWith("/dashboard") ? 0.14 : 0.22, ease: [0.2, 0, 0.2, 1] }}>
    {children}
  </motion.div>;
}

export function PageTransition() {
  const { pathname, hash, key } = useLocation();
  const navigation = useNavigationType();
  const outlet = useOutlet();
  const previousPage = useRef<string | null>(null);

  useEffect(() => {
    const previous = window.history.scrollRestoration;
    window.history.scrollRestoration = "manual";
    return () => { window.history.scrollRestoration = previous; };
  }, []);

  // Never retain an outgoing outlet with AnimatePresence: it would keep its
  // old route params while useLocation reads the new URL. JournalArticle's
  // canonical redirect could then replace Home (or Back) with the old article,
  // trapping the visitor. Animate only the incoming scene instead, so route
  // effects and dialogs are cleaned up as soon as navigation commits.
  return <RouteScene key={pathname} pathname={pathname} hash={hash} historyKey={key}
    navigation={navigation} previousPage={previousPage}>
    <Suspense fallback={<div role="status" aria-live="polite" className="flex min-h-[50vh] items-center justify-center bg-background px-ds-lg py-ds-2xl"><p className="type-caption tracking-widest text-muted-foreground">LOADING…</p></div>}>
      {outlet}
    </Suspense>
  </RouteScene>;
}
