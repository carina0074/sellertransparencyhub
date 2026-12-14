import { describe, expect, it } from "bun:test";
import { readFileSync } from "node:fs";
import { isExcludedUsageUserAgent, summarizeUsageByMonth, sumUsage, usageExportCsv, type UsageDay } from "./usage";

const CHROME = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

function day(usage_date: string, csv_downloads: number, excluded_csv_downloads: number, public_api_requests: number, excluded_public_api_requests: number): UsageDay {
  return { usage_date, csv_downloads, excluded_csv_downloads, public_api_requests, excluded_public_api_requests };
}

describe("usage User-Agent filtering", () => {
  it("includes an ordinary browser", () => {
    expect(isExcludedUsageUserAgent(CHROME)).toBe(false);
  });

  it.each([
    null,
    "",
    "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
    "HeadlessChrome/131.0.0.0",
    "python-requests/2.32.3",
    "curl/8.7.1",
    "aws-sdk-js/3.0.0",
  ])("excludes a missing, known bot or automated client UA: %s", (ua) => {
    expect(isExcludedUsageUserAgent(ua)).toBe(true);
  });
});

describe("usage aggregation and export", () => {
  const days = [
    day("2026-12-13", 2, 1, 4, 3),
    day("2026-12-14", 3, 2, 5, 1),
    day("2026-11-30", 99, 99, 99, 99),
  ];

  it("keeps included and excluded totals separate", () => {
    expect(sumUsage(days.slice(0, 2))).toEqual({
      csv_downloads: 5,
      excluded_csv_downloads: 3,
      public_api_requests: 9,
      excluded_public_api_requests: 4,
    });
  });

  it("groups daily rows into calendar months newest first", () => {
    expect(summarizeUsageByMonth(days)).toEqual([
      { month: "2026-12", csv_downloads: 5, excluded_csv_downloads: 3, public_api_requests: 9, excluded_public_api_requests: 4 },
      { month: "2026-11", csv_downloads: 99, excluded_csv_downloads: 99, public_api_requests: 99, excluded_public_api_requests: 99 },
    ]);
  });

  it("exports aggregate daily and monthly totals without request-level fields", () => {
    const lines = usageExportCsv(days.slice(0, 2)).split("\r\n");
    expect(lines[0]).toBe("period,period_start,csv_downloads,excluded_csv_downloads,public_api_requests,excluded_public_api_requests");
    expect(lines[1]).toBe("daily,2026-12-14,3,2,5,1");
    expect(lines[2]).toBe("daily,2026-12-13,2,1,4,3");
    expect(lines[3]).toBe("monthly,2026-12-01,5,3,9,4");
    expect(lines.join("\n")).not.toMatch(/ip|user.agent/i);
  });
});

describe("usage collection wiring", () => {
  it("counts exactly the four public data endpoints, not the internal hook", () => {
    for (const endpoint of ["fees", "fee-changes", "policy-changes", "marketplaces"]) {
      const source = readFileSync(`src/routes/api/public/${endpoint}.ts`, "utf8");
      expect(source).toContain('recordUsageEvent("public_api_request", request.headers.get("user-agent"))');
    }
    const hook = readFileSync("src/routes/api/public/hooks/source-monitor.ts", "utf8");
    expect(hook).not.toContain("recordUsageEvent");
  });

  it("keeps the existing dataset analytics event alongside aggregate counting", () => {
    const source = readFileSync("src/components/dataset-download-button.tsx", "utf8");
    expect(source).toContain('trackEvent("dataset_downloaded", { dataset })');
    expect(source).toContain("recordDownload({ data: { dataset } })");
  });
});
