import { describe, expect, test } from "bun:test";
import { adminRecordUpdateValues, archiveCaptureValues, mergeEvidenceReferences, normalizeAdminFeeRecordEdit } from "./admin-record-edit";

const valid = {
  recordId: "20000000-0000-4000-8000-000000000001",
  sourceUrl: "https://example.com/fees",
  archiveUrl: "https://web.archive.org/web/20261201000000/https://example.com/fees",
  sourceTitle: "Official fees",
  notes: "Checked against the source.",
  verificationStatus: "verified_current_value" as const,
  references: [{ title: "Fee schedule", url: "https://example.com/fees#schedule", quote: "A fee applies.", heading: "Fees" }],
};

describe("admin fee-record evidence editing", () => {
  test("trims source and reference fields without changing their content", () => {
    expect(normalizeAdminFeeRecordEdit({ ...valid, sourceTitle: "  Official fees  " }).sourceTitle).toBe("Official fees");
  });

  test("rejects non-HTTPS official sources", () => {
    expect(() => normalizeAdminFeeRecordEdit({ ...valid, sourceUrl: "http://example.com/fees" })).toThrow("HTTPS");
  });

  test("requires every reference title and source section heading", () => {
    expect(() => normalizeAdminFeeRecordEdit({ ...valid, references: [{ ...valid.references[0]!, heading: " " }] })).toThrow("source section heading");
  });

  test("ordinary saves omit last_verified so it cannot change automatically", () => {
    const values = adminRecordUpdateValues(valid, { kind: "simple", references: [] });
    expect("last_verified" in values).toBe(false);
    expect(Object.keys(values).sort()).toEqual(["notes", "pricing_details", "source_title", "source_url", "verification_status"]);
  });

  test("merging references preserves every unrelated structured pricing field", () => {
    const pricing = { kind: "processing", fixed_minor: 25, currency: "USD", conditions: ["US sellers"], references: [] };
    expect(mergeEvidenceReferences(pricing, valid.references)).toEqual({ ...pricing, references: valid.references });
  });

  test("accepts HTTPS archives on each approved host", () => {
    const urls = [
      "https://web.archive.org/web/20261201000000/https://example.com/fees",
      "https://archive.ph/abcd1",
      "https://archive.today/abcd1",
    ];
    for (const archiveUrl of urls) expect(normalizeAdminFeeRecordEdit({ ...valid, archiveUrl }).archiveUrl).toBe(archiveUrl);
  });

  test("rejects other archive hosts, lookalike subdomains and HTTP", () => {
    const urls = ["https://example.com/archive", "https://web.archive.org.example.com/capture", "http://archive.ph/abcd1"];
    for (const archiveUrl of urls) expect(() => normalizeAdminFeeRecordEdit({ ...valid, archiveUrl })).toThrow("web.archive.org");
  });

  test("allows an empty archive and writes the existing public-projection capture field", () => {
    expect(normalizeAdminFeeRecordEdit({ ...valid, archiveUrl: "  " }).archiveUrl).toBe("");
    expect(archiveCaptureValues(valid.archiveUrl, "2026-12-14T00:00:00Z").wayback_url).toBe(valid.archiveUrl);
    expect(archiveCaptureValues("", "2026-12-14T00:00:00Z").wayback_url).toBeNull();
  });
});
