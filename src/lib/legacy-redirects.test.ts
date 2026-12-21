import { expect, test } from "bun:test";

// HTTP integration checks against the supervised dev server; no database writes.
const origin = process.env["SEO_TEST_ORIGIN"] ?? "http://localhost:8080";

for (const [from, to] of [
  ["/resources", "/guides"],
  ["/insights", "/reports"],
  ["/impact-reports", "/reports"],
  ["/changelog/may-2026", "/changelog"],
] as const) {
  test(`${from} permanently redirects to ${to}`, async () => {
    const response = await fetch(`${origin}${from}`, { redirect: "manual" });
    expect(response.status).toBe(301);
    expect(new URL(response.headers.get("location") ?? "", origin).pathname).toBe(to);
    await response.body?.cancel();
    const target = await fetch(`${origin}${to}`, { redirect: "manual" });
    expect(target.status).toBe(200);
    await target.body?.cancel();
  });
}

for (const path of ["/rate-card", "/policy-changes", "/health-check", "/changelog/june-2026"]) {
  test(`${path} remains available without a redirect`, async () => {
    const response = await fetch(`${origin}${path}`, { redirect: "manual" });
    expect(response.status).toBe(200);
    expect(response.headers.get("location")).toBeNull();
    await response.body?.cancel();
  });
}

test("unknown changelog entries still return not found", async () => {
  const response = await fetch(`${origin}/changelog/not-a-real-entry`, { redirect: "manual" });
  expect(response.status).toBe(404);
  await response.body?.cancel();
});