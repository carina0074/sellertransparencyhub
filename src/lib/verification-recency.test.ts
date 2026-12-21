import { expect, test } from "bun:test";
import { todayInEastern } from "./eastern-time";
import { isRecentlyVerified } from "./verification-recency";

test("recent verification includes today and exactly 35 calendar days ago, not 36", () => {
  expect(isRecentlyVerified("2026-12-20", "2026-12-20")).toBe(true);
  expect(isRecentlyVerified("2026-11-15", "2026-12-20")).toBe(true);
  expect(isRecentlyVerified("2026-11-14", "2026-12-20")).toBe(false);
});

test("recent verification excludes future, missing and invalid dates", () => {
  expect(isRecentlyVerified("2026-12-21", "2026-12-20")).toBe(false);
  expect(isRecentlyVerified("", "2026-12-20")).toBe(false);
  expect(isRecentlyVerified("not a date", "2026-12-20")).toBe(false);
});

test("the window uses New York's calendar day at UTC midnight and across daylight saving", () => {
  const today = todayInEastern(new Date("2026-12-21T03:12:00Z"));
  expect(today).toBe("2026-12-20");
  expect(isRecentlyVerified("2026-11-15", today)).toBe(true);
  expect(isRecentlyVerified("2026-11-15", todayInEastern(new Date("2026-12-21T05:00:00Z")))).toBe(false);
  expect(isRecentlyVerified("2026-10-01", todayInEastern(new Date("2026-11-05T05:30:00Z")))).toBe(true);
});