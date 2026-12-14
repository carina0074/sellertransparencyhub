import { describe, expect, test } from "bun:test";
import { changedJsonKeys, formatHistoryJsonValue } from "./history-json";

describe("edit-history JSON changes", () => {
  test("shows only the changed top-level key", () => {
    expect(changedJsonKeys(
      { kind: "simple", archive_url: null },
      { kind: "simple", archive_url: "https://web.archive.org/web/20261213/https://example.com" },
    )).toEqual([{ key: "archive_url", oldValue: null, newValue: "https://web.archive.org/web/20261213/https://example.com" }]);
  });

  test("finds the changed nested reference key without repeating unchanged pricing", () => {
    const oldValue = { kind: "simple", basis: "sale amount", references: [{ quote: "A fee applies." }] };
    const newValue = { kind: "simple", basis: "sale amount", references: [{ quote: "A fee applies.", evidence_type: "official marketplace policy" }] };
    expect(changedJsonKeys(oldValue, newValue)).toEqual([{ key: "references[0].evidence_type", oldValue: undefined, newValue: "official marketplace policy" }]);
  });

  test("formats empty and scalar values without JSON noise", () => {
    expect(formatHistoryJsonValue(undefined)).toBe("(empty)");
    expect(formatHistoryJsonValue(null)).toBe("(empty)");
    expect(formatHistoryJsonValue("https://archive.ph/abcd1")).toBe("https://archive.ph/abcd1");
  });

  test("ordinary non-JSON fields keep their existing old/new presentation", () => {
    expect(changedJsonKeys("2026-12-14", "2026-12-13")).toBeNull();
  });
});
