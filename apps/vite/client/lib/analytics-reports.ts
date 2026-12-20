export type AnalyticsRow = { date: string; path: string; views: number; channel: string; device: string };
export type AnalyticsReport = { id: string; property: string; importedAt: string; rows: AnalyticsRow[] };
export const reportsKey = "gardenia-ga4-report-imports-v1";

export function readAnalyticsReports(): AnalyticsReport[] {
  try {
    const saved = JSON.parse(localStorage.getItem(reportsKey) || "[]");
    return Array.isArray(saved) ? saved.filter(report => typeof report.id === "string" && typeof report.property === "string" && typeof report.importedAt === "string" && Array.isArray(report.rows) && report.rows.every((row: AnalyticsRow) => typeof row.date === "string" && typeof row.path === "string" && Number.isSafeInteger(row.views) && row.views >= 0 && typeof row.channel === "string" && typeof row.device === "string")) : [];
  } catch { return []; }
}

function csvRows(text: string): string[][] {
  const rows: string[][] = []; let row: string[] = []; let field = ""; let quoted = false;
  const finish = () => { row.push(field.trim()); if (row.some(Boolean)) rows.push(row); field = ""; row = []; if (rows.length > 20001) throw new Error("Limit reports to 20,000 data rows per property."); };
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (char === '"') { if (quoted && text[i + 1] === '"') { field += '"'; i++; } else quoted = !quoted; }
    else if (char === "," && !quoted) { row.push(field.trim()); field = ""; }
    else if ((char === "\n" || char === "\r") && !quoted) { if (char === "\r" && text[i + 1] === "\n") i++; finish(); }
    else field += char;
  }
  if (quoted) throw new Error("A quoted CSV field was not closed. Export the file again and retry.");
  if (field || row.length) finish();
  return rows.filter(value => !value[0]?.startsWith("#"));
}

export function parseAnalyticsCsv(text: string): AnalyticsRow[] {
  const rows = csvRows(text.replace(/^\uFEFF/, ""));
  const normalize = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, "");
  const headerIndex = rows.findIndex(row => row.some(value => normalize(value) === "views") && row.some(value => normalize(value) === "date"));
  if (headerIndex < 0) throw new Error("Include Date, Page path, and Views columns. Download the format guide below.");
  const headers = rows[headerIndex].map(normalize);
  const dateIndex = headers.indexOf("date");
  const pathIndex = headers.findIndex(value => ["pagepath", "pagepathandscreenclass", "pagepathquerystring"].includes(value));
  const viewsIndex = headers.indexOf("views");
  const channelIndex = headers.findIndex(value => ["channel", "sessiondefaultchannelgroup", "sessiondefaultchannelgrouping"].includes(value));
  const deviceIndex = headers.findIndex(value => ["device", "devicecategory"].includes(value));
  if (pathIndex < 0) throw new Error("A Page path column is required. Use aggregate public paths, not full URLs or visitor identifiers.");
  const result: AnalyticsRow[] = [];
  for (let i = headerIndex + 1; i < rows.length; i++) {
    const row = rows[i];
    if (/^(total|totals|grand total)$/i.test(row[dateIndex] || "")) continue;
    const rawDate = row[dateIndex] || "";
    const date = /^\d{8}$/.test(rawDate) ? `${rawDate.slice(0, 4)}-${rawDate.slice(4, 6)}-${rawDate.slice(6)}` : rawDate;
    const parsed = new Date(`${date}T00:00:00Z`);
    const path = (row[pathIndex] || "").split(/[?#]/)[0];
    const rawViews = (row[viewsIndex] || "").replace(/,/g, "");
    const views = Number(rawViews);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) throw new Error(`Row ${i + 1}: use a valid YYYY-MM-DD or YYYYMMDD date. Previous reports are unchanged.`);
    if (!/^\/(?!\/)[^\s@]*$/.test(path) || path.length > 200 || /^\/(dashboard|checkout|quote)(\/|$)/.test(path)) throw new Error(`Row ${i + 1}: use a public page path without personal data, e.g. /gallery. Private routes are not imported.`);
    if (!/^\d+$/.test(rawViews) || !Number.isSafeInteger(views) || views < 0 || views > 1e9) throw new Error(`Row ${i + 1}: Views must be a non-negative whole number below one billion.`);
    result.push({ date, path, views, channel: channelIndex >= 0 ? (row[channelIndex] || "Unspecified").slice(0, 80) : "Unspecified", device: deviceIndex >= 0 ? (row[deviceIndex] || "Unspecified").slice(0, 40) : "Unspecified" });
  }
  if (!result.length) throw new Error("No data rows were found. Your previous reports are unchanged.");
  return result;
}

export function groupAnalytics(rows: AnalyticsRow[], field: "date" | "path" | "channel" | "device") {
  const grouped = rows.reduce<Record<string, number>>((all, row) => { all[row[field]] = (all[row[field]] || 0) + row.views; return all; }, Object.create(null));
  return Object.entries(grouped).sort((a, b) => field === "date" ? a[0].localeCompare(b[0]) : b[1] - a[1]);
}

export function downloadAnalyticsFormat() {
  const url = URL.createObjectURL(new Blob(["Date,Page path,Views,Channel,Device category\n"], { type: "text/csv" }));
  const anchor = document.createElement("a"); anchor.href = url; anchor.download = "gardenia-ga4-report-format.csv"; anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
