// Shared by the writer and reader, so a link accepted in Studio also works on
// the published page. App-relative destinations stay inside the router base.
export function safeJournalLink(value: unknown): string {
  if (typeof value !== "string") return "";
  const href = value.trim();
  if (!href || /[\u0000-\u001f\u007f\\]/.test(href)) return "";
  if (/^\/(?!\/)/.test(href) || /^#[^\s]+$/.test(href)) return href;
  if (!/^(https?:\/\/|mailto:|tel:)/i.test(href)) return "";
  try {
    const url = new URL(href);
    return ["http:", "https:", "mailto:", "tel:"].includes(url.protocol) ? href : "";
  } catch { return ""; }
}
