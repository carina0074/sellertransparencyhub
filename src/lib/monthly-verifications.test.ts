import { describe, expect, test } from "bun:test";
import {
  latestVerificationDate,
  normalizeMonthlyVerificationInput,
  sortMonthlyVerifications,
} from "./monthly-verifications";

const valid = {
  month: "2026-12",
  date_completed: "2026-12-31",
  records_checked: 46,
  records_updated: 2,
  corrections_issued: 1,
  notes: "  Monthly check complete.  ",
};

describe("monthly verification entries", () => {
  test("normalizes the month to its first day and trims optional notes", () => {
    expect(normalizeMonthlyVerificationInput(valid)).toEqual({ ...valid, month: "2026-12-01", notes: "Monthly check complete." });
  });

  test("rejects negative or fractional record counts", () => {
    expect(() => normalizeMonthlyVerificationInput({ ...valid, records_checked: -1 })).toThrow("non-negative whole number");
    expect(() => normalizeMonthlyVerificationInput({ ...valid, records_updated: 1.5 })).toThrow("non-negative whole number");
  });

  test("sorts entries newest first by month and completion date", () => {
    const entries = [
      { id: "b", month: "2026-11-01", date_completed: "2026-11-30" },
      { id: "a", month: "2026-12-01", date_completed: "2026-12-31" },
    ];
    expect(sortMonthlyVerifications(entries).map((entry) => entry.id)).toEqual(["a", "b"]);
    expect(entries.map((entry) => entry.id)).toEqual(["b", "a"]);
  });

  test("homepage uses the latest log completion date and retains the fallback when empty", () => {
    const entries = [
      { id: "b", month: "2026-11-01", date_completed: "2026-11-30" },
      { id: "a", month: "2026-12-01", date_completed: "2026-12-31" },
    ];
    expect(latestVerificationDate(entries, "2026-06-20")).toBe("2026-12-31");
    expect(latestVerificationDate([], "2026-06-20")).toBe("2026-06-20");
    expect(latestVerificationDate([], null)).toBeNull();
  });
});
