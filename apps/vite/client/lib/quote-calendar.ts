import type { QuoteRequest } from "./quote-requests";

// Event dates are date-only values: keep them in local calendar time, never UTC.
export function calendarDateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function quoteEventDate(request: QuoteRequest): Date | null {
  if (request.flexibleDate || !/^\d{4}-\d{2}-\d{2}$/.test(request.date ?? "")) return null;
  const date = new Date(`${request.date}T12:00:00`);
  return !Number.isNaN(date.getTime()) && calendarDateKey(date) === request.date ? date : null;
}
