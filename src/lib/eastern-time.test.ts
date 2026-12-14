import { describe, expect, test } from "bun:test";
import { formatEasternCalendarDate, formatEasternMonth, formatEasternTimestamp, todayInEastern } from "./eastern-time";

describe("America/New_York dates", () => {
  test("today uses New York rather than UTC around midnight", () => {
    expect(todayInEastern(new Date("2026-12-14T02:58:13Z"))).toBe("2026-12-13");
    expect(todayInEastern(new Date("2026-12-14T05:00:00Z"))).toBe("2026-12-14");
    expect(todayInEastern(new Date("2026-07-14T03:00:00Z"))).toBe("2026-07-13");
  });

  test("history and snapshot timestamps include the correct Eastern time", () => {
    const formatted = formatEasternTimestamp("2026-12-14T02:58:13.892175+00:00");
    expect(formatted).toContain("Dec 13, 2026");
    expect(formatted).toContain("9:58");
    expect(formatted).toContain("EST");
  });

  test("date-only verification values never shift to the prior day", () => {
    expect(formatEasternCalendarDate("2026-12-13")).toBe("Dec 13, 2026");
    expect(formatEasternMonth("2026-12-01")).toBe("December 2026");
  });
});
