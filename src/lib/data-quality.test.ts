import { describe, expect, test } from "bun:test";
import { dataQualityCounts, isBlockedLink, isLinkError, isVerificationStale, needsAttention, type DataQualityRecord, type LinkCheckResult } from "./data-quality";

const record: DataQualityRecord = {
  id: "1", marketplace: "Example", fee_name: "Fee", category: "Category", fee_type: "Type",
  source_url: "https://example.com/source", archive_url: null, last_verified: "2026-11-09", has_quote: false,
};

describe("data quality rules", () => {
  test("35 days old is not stale; 36 days old is stale", () => {
    expect(isVerificationStale("2026-11-09", "2026-12-14")).toBe(false);
    expect(isVerificationStale("2026-11-08", "2026-12-14")).toBe(true);
  });

  test("counts missing primary archives, quotes and stale checks independently", () => {
    const rows = [
      { ...record, archive_url: null, has_quote: false, last_verified: "2026-11-08" },
      { ...record, id: "2", archive_url: "https://web.archive.org/web/20261201/https://example.com/source", has_quote: true, last_verified: "2026-12-01" },
    ];
    expect(dataQualityCounts(rows, "2026-12-14", null)).toEqual({ noArchive: 1, noQuote: 1, stale: 1, sourceErrors: null });
  });

  test("HTTP 200–399 is healthy and HTTP errors or no response need attention", () => {
    const ok: LinkCheckResult = { url: record.source_url, status: 200, ok: true, error: null };
    const bad: LinkCheckResult = { url: record.source_url, status: 403, ok: false, error: "HTTP error" };
    const missing: LinkCheckResult = { url: record.source_url, status: null, ok: false, error: "No response" };
    const clean = { ...record, has_quote: true, archive_url: "https://web.archive.org/web/20261201/https://example.com/source", last_verified: "2026-12-01" };
    expect(needsAttention(clean, "2026-12-14", { [record.source_url]: ok })).toBe(false);
    expect(needsAttention(clean, "2026-12-14", { [record.source_url]: bad })).toBe(true);
    expect(needsAttention(clean, "2026-12-14", { [record.source_url]: missing })).toBe(true);
  });

  test("an archive error also adds an otherwise clean record to the list", () => {
    const archiveUrl = "https://web.archive.org/web/20261201/https://example.com/source";
    const clean = { ...record, has_quote: true, archive_url: archiveUrl, last_verified: "2026-12-01" };
    expect(needsAttention(clean, "2026-12-14", { [archiveUrl]: { url: archiveUrl, status: 502, ok: false, error: "HTTP error" } })).toBe(true);
  });

  test("403 and 429 are blocked for manual verification, not source errors", () => {
    for (const status of [403, 429]) {
      const result = { url: record.source_url, status, ok: false, error: "HTTP error" };
      expect(isBlockedLink(result)).toBe(true);
      expect(isLinkError(result)).toBe(false);
      expect(needsAttention({ ...record, has_quote: true, archive_url: "https://archive.ph/abcd1", last_verified: "2026-12-13" }, "2026-12-13", { [record.source_url]: result })).toBe(true);
    }
  });

  test("404, 410, 5xx and network failures remain source errors", () => {
    for (const status of [404, 410, 500, 503, null]) {
      const result = { url: record.source_url, status, ok: false, error: status === null ? "No response" : "HTTP error" };
      expect(isBlockedLink(result)).toBe(false);
      expect(isLinkError(result)).toBe(true);
    }
  });
});
