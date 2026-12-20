// Keep browser-restored drafts subject to the same checks as newly typed values.
export function isEventDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return year >= 1000 && date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day && date >= today;
}

export function isContactEmail(value: string) {
  return value.trim().length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

export function isGuestCount(value: string, maximum = 100000) {
  return /^\d+$/.test(value.trim()) && Number.isSafeInteger(Number(value)) && Number(value) >= 1 && Number(value) <= maximum;
}

export function isOptionalPhone(value: string) {
  if (!value.trim()) return true;
  const main = value.trim().replace(/\s*(?:ext\.?|x|#)\s*\d{1,6}$/i, "");
  const digits = main.replace(/\D/g, "");
  return value.length <= 40 && /^[+\d\s().-]+$/.test(main) && digits.length >= 7 && digits.length <= 15;
}

export function isInspirationUrl(value: string, httpsOnly = false) {
  try {
    const url = new URL(value.trim());
    return (httpsOnly ? url.protocol === "https:" : ["http:", "https:"].includes(url.protocol)) && !!url.hostname && !url.username && !url.password;
  } catch { return false; }
}

export type PublicFieldIssues = Record<string, string | undefined>;
export function fieldFeedback(id: string, issues: PublicFieldIssues, hint?: string) {
  return { "aria-invalid": Boolean(issues[id]), "aria-describedby": [hint, issues[id] ? `${id}-error` : ""].filter(Boolean).join(" ") || undefined };
}

export function focusPublicField(id: string) {
  window.requestAnimationFrame(() => {
    const field = document.getElementById(id);
    field?.focus({ preventScroll: true });
    field?.scrollIntoView({ block: "center" });
  });
}
