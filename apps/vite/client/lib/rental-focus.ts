// Keep keyboard users near their place when a selected rental is removed.
// Only focus moves at runtime; all control attributes and styling live in JSX.
export function removeRentalWithFocus(trigger: HTMLButtonElement, remove: () => void | boolean, fallbackId = "page-content") {
  const row = trigger.closest("li");
  const adjacent = row?.nextElementSibling ?? row?.previousElementSibling;
  const next = adjacent?.querySelector<HTMLElement>('input:not(:disabled), button:not(:disabled), a[href]');
  if (remove() === false) return;
  window.requestAnimationFrame(() => {
    if (next?.isConnected) next.focus();
    else document.getElementById(fallbackId)?.focus();
  });
}
