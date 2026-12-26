/** Keep existing cart position and the visitor's active quantity row stable.
 * Older restored carts may contain repeated IDs; amend the first row and
 * discard only redundant occurrences after the caller has validated quantity. */
export function replaceCartQuantity(lines: readonly { productId: string; quantity: number }[], productId: string, quantity: number) {
  const next: { productId: string; quantity: number }[] = [];
  let found = false;
  for (const line of lines) {
    if (line.productId !== productId) { next.push(line); continue; }
    if (!found && quantity > 0) next.push({ productId, quantity });
    found = true;
  }
  if (!found && quantity > 0) next.push({ productId, quantity });
  return next;
}
