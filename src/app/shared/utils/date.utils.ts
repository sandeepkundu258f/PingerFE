/**
 * Date helpers for values coming from the API.
 *
 * The backend always sends dates in UTC (ISO 8601). Some producers omit the
 * timezone suffix entirely, so we treat any string without an explicit offset
 * as UTC as well.
 */

/**
 * Converts a UTC date string from the API into a browser-local `Date`.
 * Returns `null` for missing/invalid input so templates can show a fallback.
 */
export function utcToLocalDate(value?: string | null): Date | null {
  if (!value) return null;

  // If the string carries no timezone info, append 'Z' so the browser
  // parses it as UTC instead of local time.
  const hasTimezone = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(value.trim());
  const normalized = hasTimezone ? value : `${value}Z`;

  const date = new Date(normalized);
  return isNaN(date.getTime()) ? null : date;
}