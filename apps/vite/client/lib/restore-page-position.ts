type PositionRequest = {
  hash: string;
  saved?: { top: number; left: number };
  changed: boolean;
};

/** Resolve a route once its content exists, without fighting subsequent input.
 * Gallery data and closed mobile sections can arrive after the route's first frame. */
export function restorePagePosition({ hash, saved, changed }: PositionRequest) {
  let frame = 0;
  let stopped = false;
  let timer = 0;
  let mutations: MutationObserver | undefined;
  let resize: ResizeObserver | undefined;
  let id = hash.slice(1);
  try { id = decodeURIComponent(id); } catch { /* Malformed fragments remain harmless. */ }

  const stop = () => {
    if (stopped) return;
    stopped = true;
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    mutations?.disconnect();
    resize?.disconnect();
    window.removeEventListener("wheel", stop);
    window.removeEventListener("touchstart", stop);
    window.removeEventListener("pointerdown", stop);
    window.removeEventListener("keydown", onKey);
  };
  const onKey = (event: KeyboardEvent) => {
    if (["Tab", "ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " ", "Escape"].includes(event.key)) stop();
  };
  const attempt = () => {
    frame = 0;
    if (stopped) return;
    if (saved) {
      // A loading state can be shorter than the previous browsing position.
      // Do not clamp Back to the top and then forget where the visitor was.
      const maximum = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      if (maximum < saved.top - 1) return;
      window.scrollTo({ ...saved, behavior: "instant" as ScrollBehavior });
      stop();
    } else if (id && changed) {
      const target = document.getElementById(id);
      // A fragment may point into an optional process, FAQ or planning panel.
      // Reveal native disclosures before measuring instead of timing out on
      // an otherwise valid public deep link. React's onToggle keeps its state.
      let revealed = false;
      for (let ancestor = target?.parentElement; ancestor; ancestor = ancestor.parentElement) {
        if (ancestor instanceof HTMLDetailsElement && !ancestor.open) {
          ancestor.open = true;
          revealed = true;
        }
      }
      if (revealed) { schedule(); return; }
      if (!target?.getClientRects().length) return;
      target.scrollIntoView({ block: "start", behavior: "instant" as ScrollBehavior });
      stop();
    } else {
      if (changed) window.scrollTo({ top: 0, left: 0, behavior: "instant" as ScrollBehavior });
      stop();
    }
  };
  const schedule = () => { if (!stopped && !frame) frame = requestAnimationFrame(attempt); };
  window.addEventListener("wheel", stop, { passive: true });
  window.addEventListener("touchstart", stop, { passive: true });
  window.addEventListener("pointerdown", stop, { passive: true });
  window.addEventListener("keydown", onKey);
  const content = document.getElementById("page-content") || document.getElementById("owner-content") || document.body;
  mutations = new MutationObserver(schedule);
  mutations.observe(content, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden", "open", "data-active"] });
  resize = new ResizeObserver(schedule);
  resize.observe(content);
  // Bounded retries: never keep observers or scroll restoration alive indefinitely.
  timer = window.setTimeout(stop, 5000);
  schedule();
  return stop;
}
