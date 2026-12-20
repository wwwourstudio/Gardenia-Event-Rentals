import "./calm-public-depth.css";

// Motion geometry, not layout spacing: one shared hero layer, at most 6px
// from its resting position. Gallery cards, captions and Contact never drift.
const MAX_TRAVEL = 6;
const PHOTO_VARS = ["--calm-shadow-x", "--calm-shadow-y", "--calm-shadow-alpha"];
type Clip = { el: HTMLElement; x: boolean; y: boolean };
type Photo = { el: HTMLElement; clips: Clip[]; x: number; y: number; alpha: number };

function clippingAncestors(el: HTMLElement): Clip[] {
  const clips: Clip[] = [];
  for (let parent = el.parentElement; parent; parent = parent.parentElement) {
    const style = getComputedStyle(parent);
    const x = /hidden|clip|auto|scroll/.test(style.overflowX);
    const y = /hidden|clip|auto|scroll/.test(style.overflowY);
    if (x || y) clips.push({ el: parent, x, y });
  }
  return clips;
}

export function startCalmPublicDepth(root: HTMLElement, path: string): () => void {
  // Keep every task-oriented/editorial page stationary. Only Home and Gallery
  // have explicit, audited surfaces; never infer movement from arbitrary img tags.
  if (path !== "/" && !/^\/gallery(?:\/|$)/.test(path)) return () => {};

  const enabled = window.matchMedia("(min-width: 1024px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference) and (forced-colors: none)");
  const home = path === "/";
  const selector = home
    ? ".home-stage-mosaic .photo-link"
    : ".gallery-album-cover, .gallery-album-preview, .gallery-album-photo";
  const photos = new Map<HTMLElement, Photo>();
  const pointer = { x: 0, y: 0, active: false };
  let mosaic: HTMLElement | null = null;
  let mosaicClips: Clip[] = [];
  let hero: HTMLElement | null = null;
  let travel = 0;
  let raf = 0;
  let timer = 0;
  let previousTime = 0;

  const releasePhoto = (el: HTMLElement) => {
    el.classList.remove("calm-depth-photo");
    PHOTO_VARS.forEach(name => el.style.removeProperty(name));
  };
  const releaseMosaic = () => {
    mosaic?.classList.remove("calm-depth-mosaic");
    mosaic?.style.removeProperty("--calm-depth-y");
    mosaic = null;
    hero = null;
    mosaicClips = [];
    travel = 0;
  };
  const clear = () => {
    photos.forEach(photo => releasePhoto(photo.el));
    photos.clear();
    releaseMosaic();
    pointer.active = false;
    previousTime = 0;
  };

  function kick() {
    if (!raf && enabled.matches && document.visibilityState !== "hidden") raf = requestAnimationFrame(tick);
  }

  function scan() {
    if (!enabled.matches) { clear(); return; }
    const seen = new Set<HTMLElement>();
    root.querySelectorAll<HTMLElement>(selector).forEach(el => {
      const image = el.querySelector("img");
      if (el.closest("[data-no-depth], dialog, header, footer") || !image || image.hidden || !image.naturalWidth) return;
      const rect = el.getBoundingClientRect();
      if (rect.width < 140 || rect.height < 100) return;
      seen.add(el);
      const existing = photos.get(el);
      if (existing) existing.clips = clippingAncestors(el);
      else {
        el.classList.add("calm-depth-photo");
        photos.set(el, { el, clips: clippingAncestors(el), x: 0, y: 0, alpha: 0 });
      }
    });
    photos.forEach((photo, el) => {
      if (!seen.has(el)) { releasePhoto(el); photos.delete(el); }
    });
    const nextMosaic = home ? root.querySelector<HTMLElement>(".home-stage-mosaic") : null;
    if (mosaic !== nextMosaic) {
      releaseMosaic();
      mosaic = nextMosaic;
      mosaic?.classList.add("calm-depth-mosaic");
    }
    if (mosaic) {
      hero = mosaic.closest("section");
      mosaicClips = clippingAncestors(mosaic);
    }
    kick();
  }
  const queueScan = () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(scan, 100);
  };

  function tick(time: number) {
    raf = 0;
    if (!enabled.matches || document.visibilityState === "hidden") return;
    // Time-based easing is consistent on 60/120Hz displays. Cap the delta
    // after idle/background periods to avoid a first-frame snap.
    const delta = previousTime ? Math.min(32, time - previousTime) : 16;
    previousTime = time;
    const ease = 1 - Math.exp(-delta / (home ? 170 : 115));
    const modalOpen = Boolean(document.querySelector("dialog[open]"));
    let moving = false;
    let nextTravel = travel;

    // All layout reads precede writes. No perspective/scale is involved, so
    // subtracting travel gives the exact authored bounds (no feedback jitter).
    if (mosaic && hero) {
      const rect = mosaic.getBoundingClientRect();
      const section = hero.getBoundingClientRect();
      const top = rect.top - travel;
      const bottom = rect.bottom - travel;
      let lower = Math.max(-MAX_TRAVEL, section.top + MAX_TRAVEL - top);
      let upper = Math.min(MAX_TRAVEL, section.bottom - MAX_TRAVEL - bottom);
      for (const clip of mosaicClips) {
        if (!clip.y) continue;
        const bound = clip.el.getBoundingClientRect();
        lower = Math.max(lower, bound.top + MAX_TRAVEL - top);
        upper = Math.min(upper, bound.bottom - MAX_TRAVEL - bottom);
      }
      const inView = bottom > 0 && top < window.innerHeight;
      // Start at the authored position, not a viewport-center offset. This
      // avoids an entrance drift on load, including very tall editor canvases.
      const progress = Math.min(1, Math.max(0, -section.top)
        / Math.max(1, Math.min(section.height, window.innerHeight)) * 2);
      // Hold a focused photo exactly where it is; returning to zero would
      // move the link and its focus ring while someone is using the keyboard.
      const target = lower > upper ? 0
        : !inView || modalOpen || mosaic.matches(":focus-within") ? travel
        : Math.max(lower, Math.min(upper, progress * MAX_TRAVEL));
      nextTravel = travel + (target - travel) * ease;
      if (Math.abs(target - nextTravel) < 0.02) nextTravel = target;
      // A late image/layout change can remove clearance: clamp immediately
      // rather than easing through a clipping boundary.
      nextTravel = lower > upper ? 0 : Math.max(lower, Math.min(upper, nextTravel));
      moving = Math.abs(target - nextTravel) > 0.02;
    }

    const updates = [...photos.values()].map(photo => {
      const rect = photo.el.getBoundingClientRect();
      const hovered = pointer.active && !modalOpen && !(home && mosaic?.matches(":focus-within"))
        && rect.top < window.innerHeight && rect.bottom > 0
        && pointer.x >= rect.left && pointer.x <= rect.right && pointer.y >= rect.top && pointer.y <= rect.bottom;
      // Suppress the shadow if an ancestor would cut its soft edge. Never
      // change overflow rules: intentional photo crops and focus rings stay.
      const clearEdge = hovered && photo.clips.every(clip => {
        const bound = clip.el.getBoundingClientRect();
        return (!clip.x || (rect.left - bound.left >= 16 && bound.right - rect.right >= 16))
          && (!clip.y || (rect.top - bound.top >= 16 && bound.bottom - rect.bottom >= 16));
      });
      const px = (pointer.x - rect.left) / Math.max(1, rect.width);
      const py = (pointer.y - rect.top) / Math.max(1, rect.height);
      // Fade in across the photo's edge rather than switching the entire
      // shadow on at its boundary. Home stays softer than the Gallery.
      const edge = Math.max(0, Math.min(1, Math.min(px, 1 - px, py, 1 - py) * 8));
      const strength = home ? edge * edge * (3 - 2 * edge) : 1;
      const tx = clearEdge ? (0.5 - px) * (home ? 4 : 6) * strength : 0;
      const ty = clearEdge ? (0.5 - py) * (home ? 2 : 4) * strength : 0;
      const alpha = clearEdge ? (home ? 0.6 * strength : 1) : 0;
      photo.x += (tx - photo.x) * ease;
      photo.y += (ty - photo.y) * ease;
      photo.alpha += (alpha - photo.alpha) * ease;
      if (Math.abs(tx - photo.x) > 0.02 || Math.abs(ty - photo.y) > 0.02 || Math.abs(alpha - photo.alpha) > 0.002) moving = true;
      else { photo.x = tx; photo.y = ty; photo.alpha = alpha; }
      return photo;
    });

    if (mosaic && nextTravel !== travel) {
      travel = nextTravel;
      mosaic.style.setProperty("--calm-depth-y", `${travel.toFixed(3)}px`);
    }
    for (const photo of updates) {
      if (photo.alpha === 0) {
        PHOTO_VARS.forEach(name => photo.el.style.removeProperty(name));
      } else {
        photo.el.style.setProperty("--calm-shadow-x", `${photo.x.toFixed(2)}px`);
        photo.el.style.setProperty("--calm-shadow-y", `${photo.y.toFixed(2)}px`);
        photo.el.style.setProperty("--calm-shadow-alpha", photo.alpha.toFixed(3));
      }
    }
    if (moving) kick();
    else previousTime = 0;
  }

  const onPointer = (event: PointerEvent) => {
    if (event.pointerType !== "mouse") return;
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    pointer.active = true;
    kick();
  };
  const onLeave = () => { pointer.active = false; kick(); };
  const onScroll = () => { pointer.active = false; kick(); };
  const onVisibility = () => { pointer.active = false; previousTime = 0; kick(); };
  const mutation = new MutationObserver(queueScan);
  const resize = new ResizeObserver(queueScan);
  mutation.observe(root, { childList: true, subtree: true });
  resize.observe(root);
  enabled.addEventListener("change", scan);
  window.addEventListener("resize", queueScan);
  window.addEventListener("scroll", onScroll, { passive: true });
  root.addEventListener("pointermove", onPointer, { passive: true });
  root.addEventListener("pointerleave", onLeave);
  root.addEventListener("load", queueScan, true);
  root.addEventListener("focusin", kick);
  root.addEventListener("focusout", kick);
  window.addEventListener("blur", onLeave);
  document.addEventListener("visibilitychange", onVisibility);
  scan();

  return () => {
    cancelAnimationFrame(raf);
    window.clearTimeout(timer);
    mutation.disconnect();
    resize.disconnect();
    enabled.removeEventListener("change", scan);
    window.removeEventListener("resize", queueScan);
    window.removeEventListener("scroll", onScroll);
    root.removeEventListener("pointermove", onPointer);
    root.removeEventListener("pointerleave", onLeave);
    root.removeEventListener("load", queueScan, true);
    root.removeEventListener("focusin", kick);
    root.removeEventListener("focusout", kick);
    window.removeEventListener("blur", onLeave);
    document.removeEventListener("visibilitychange", onVisibility);
    clear();
  };
}
