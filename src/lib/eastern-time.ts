export const BUSINESS_TIME_ZONE = "America/New_York";

/** Calendar date in the maintainer's timezone, independent of the browser or server timezone. */
export function todayInEastern(now = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: BUSINESS_TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(now);
  const value = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value;
  return `${value("year")}-${value("month")}-${value("day")}`;
}

export function formatEasternTimestamp(value: string): string {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: BUSINESS_TIME_ZONE, month: "short", day: "numeric", year: "numeric",
    hour: "numeric", minute: "2-digit", timeZoneName: "short",
  }).format(new Date(value));
}

export function formatEasternInstantDate(value: Date): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "short", day: "numeric", year: "numeric", timeZone: BUSINESS_TIME_ZONE,
  }).format(value);
}

/** Date-only database values stay on their stored calendar day in every timezone. */
export function formatEasternCalendarDate(value: string | null): string {
  if (!value) return "Not yet verified";
  return new Intl.DateTimeFormat("en-US", {
    month: "short", day: "numeric", year: "numeric", timeZone: BUSINESS_TIME_ZONE,
  }).format(new Date(`${value}T12:00:00Z`));
}

export function formatEasternMonth(value: string): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "long", year: "numeric", timeZone: BUSINESS_TIME_ZONE,
  }).format(new Date(`${value}T12:00:00Z`));
}
