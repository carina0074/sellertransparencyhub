import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { PGlite } from "@electric-sql/pglite";
import { readFile } from "node:fs/promises";
import { todayInEastern } from "./eastern-time";

const db = new PGlite();

beforeAll(async () => {
  await db.exec(`
    CREATE ROLE anon;
    CREATE ROLE authenticated;
    CREATE ROLE service_role;
    CREATE SCHEMA auth;
    CREATE SCHEMA private;
    CREATE TYPE public.app_role AS ENUM ('admin');
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS 'SELECT NULL::uuid';
    CREATE FUNCTION private.has_role(uuid, public.app_role) RETURNS boolean LANGUAGE sql AS 'SELECT false';
  `);
  await db.exec(await readFile(new URL("../../drizzle/migrations/0023_add_privacy_friendly_usage_counts.sql", import.meta.url), "utf8"));
}, 30000);

afterAll(async () => { await db.close(); });

describe("aggregate usage database rules", () => {
  test("starts empty without backfilled rows", async () => {
    const result = await db.query<{ count: number }>("SELECT count(*)::int AS count FROM public.usage_daily_counts");
    expect(result.rows[0]?.count).toBe(0);
  });

  test("atomically increments included and excluded totals on the Eastern calendar day", async () => {
    await db.query("SELECT public.record_usage_event('csv_download', false)");
    await db.query("SELECT public.record_usage_event('csv_download', false)");
    await db.query("SELECT public.record_usage_event('csv_download', true)");
    await db.query("SELECT public.record_usage_event('public_api_request', false)");
    await db.query("SELECT public.record_usage_event('public_api_request', true)");
    const result = await db.query<{
      usage_date: string;
      csv_downloads: number;
      excluded_csv_downloads: number;
      public_api_requests: number;
      excluded_public_api_requests: number;
    }>("SELECT usage_date::text, csv_downloads, excluded_csv_downloads, public_api_requests, excluded_public_api_requests FROM public.usage_daily_counts");
    expect(result.rows).toHaveLength(1);
    expect(result.rows[0]).toEqual({
      usage_date: todayInEastern(),
      csv_downloads: 2,
      excluded_csv_downloads: 1,
      public_api_requests: 1,
      excluded_public_api_requests: 1,
    });
  });

  test("rejects unsupported event types", async () => {
    await expect(db.query("SELECT public.record_usage_event('page_view', false)")).rejects.toThrow("Unsupported usage event type");
  });

  test("stores only aggregate date and count columns", async () => {
    const result = await db.query<{ column_name: string }>(`
      SELECT column_name FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'usage_daily_counts'
      ORDER BY ordinal_position
    `);
    expect(result.rows.map((row) => row.column_name)).toEqual([
      "usage_date", "csv_downloads", "excluded_csv_downloads",
      "public_api_requests", "excluded_public_api_requests",
    ]);
  });

  test("only the server role can increment and anonymous users cannot read", async () => {
    const result = await db.query<{
      anon_execute: boolean;
      service_execute: boolean;
      anon_select: boolean;
      authenticated_select: boolean;
    }>(`
      SELECT
        has_function_privilege('anon', 'public.record_usage_event(text,boolean)', 'EXECUTE') AS anon_execute,
        has_function_privilege('service_role', 'public.record_usage_event(text,boolean)', 'EXECUTE') AS service_execute,
        has_table_privilege('anon', 'public.usage_daily_counts', 'SELECT') AS anon_select,
        has_table_privilege('authenticated', 'public.usage_daily_counts', 'SELECT') AS authenticated_select
    `);
    expect(result.rows[0]).toEqual({
      anon_execute: false,
      service_execute: true,
      anon_select: false,
      authenticated_select: true,
    });
  });
});
