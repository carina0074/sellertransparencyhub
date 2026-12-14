import { toCsv } from "./citation";

export type UsageEventType = "csv_download" | "public_api_request";

export type UsageDay = {
  usage_date: string;
  csv_downloads: number;
  excluded_csv_downloads: number;
  public_api_requests: number;
  excluded_public_api_requests: number;
};

export type UsageTotals = Omit<UsageDay, "usage_date">;
export type UsageMonth = UsageTotals & { month: string };

/**
 * Conservative User-Agent-only filtering. This cannot identify every bot or
 * data-center request, and the UA itself is never persisted.
 */
export function isExcludedUsageUserAgent(userAgent: string | null): boolean {
  const ua = userAgent?.trim().toLowerCase() ?? "";
  if (!ua) return true;
  return /(?:bot\b|crawler|spider|slurp|headlesschrome|lighthouse|pingdom|uptimerobot|site24x7|statuscake|facebookexternalhit|twitterbot|linkedinbot|discordbot|slackbot|telegrambot|whatsapp|preview\/|curl\/|wget\/|python-requests|python-urllib|go-http-client|apache-httpclient|okhttp|java\/|node-fetch|undici|axios\/|got\/|superagent|postmanruntime|insomnia|httpie|scrapy|phantomjs|playwright|selenium|aws-sdk|google-api-client|azure-sdk|cloudflare-workers)/i.test(ua);
}

export function sumUsage(days: readonly UsageDay[]): UsageTotals {
  return days.reduce<UsageTotals>((totals, day) => ({
    csv_downloads: totals.csv_downloads + day.csv_downloads,
    excluded_csv_downloads: totals.excluded_csv_downloads + day.excluded_csv_downloads,
    public_api_requests: totals.public_api_requests + day.public_api_requests,
    excluded_public_api_requests: totals.excluded_public_api_requests + day.excluded_public_api_requests,
  }), {
    csv_downloads: 0,
    excluded_csv_downloads: 0,
    public_api_requests: 0,
    excluded_public_api_requests: 0,
  });
}

export function summarizeUsageByMonth(days: readonly UsageDay[]): UsageMonth[] {
  const months = new Map<string, UsageDay[]>();
  for (const day of days) {
    const month = day.usage_date.slice(0, 7);
    months.set(month, [...(months.get(month) ?? []), day]);
  }
  return Array.from(months, ([month, rows]) => ({ month, ...sumUsage(rows) }))
    .sort((a, b) => b.month.localeCompare(a.month));
}

const EXPORT_COLUMNS = [
  "period", "period_start", "csv_downloads", "excluded_csv_downloads",
  "public_api_requests", "excluded_public_api_requests",
] as const;

/** Admin export contains aggregates only: daily rows followed by monthly rows. */
export function usageExportCsv(days: readonly UsageDay[]): string {
  const dailyRows = [...days]
    .sort((a, b) => b.usage_date.localeCompare(a.usage_date))
    .map((day) => ({ period: "daily", period_start: day.usage_date, ...day }));
  const monthlyRows = summarizeUsageByMonth(days).map((month) => ({
    period: "monthly",
    period_start: `${month.month}-01`,
    csv_downloads: month.csv_downloads,
    excluded_csv_downloads: month.excluded_csv_downloads,
    public_api_requests: month.public_api_requests,
    excluded_public_api_requests: month.excluded_public_api_requests,
  }));
  return toCsv(EXPORT_COLUMNS, [...dailyRows, ...monthlyRows]);
}
