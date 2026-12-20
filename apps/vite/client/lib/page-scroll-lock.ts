type ScrollTarget = { style: Pick<CSSStyleDeclaration, "overflow"> };
const locks = new WeakMap<ScrollTarget, { count: number; original: string }>();

/** Modal leases can be released in any order, including route unmounts. */
export function lockPageScroll(target: ScrollTarget = document.body) {
  let entry = locks.get(target);
  if (!entry) {
    entry = { count: 0, original: target.style.overflow };
    locks.set(target, entry);
  }
  entry.count += 1;
  target.style.overflow = "hidden";
  let released = false;
  return () => {
    if (released) return;
    released = true;
    entry.count -= 1;
    if (entry.count === 0) {
      target.style.overflow = entry.original;
      locks.delete(target);
    }
  };
}
