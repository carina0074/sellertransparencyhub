import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { PGlite } from "@electric-sql/pglite";
import { readFile } from "node:fs/promises";

const db = new PGlite();
const answerOnlyId = "20000000-0000-4000-8000-000000000001";
const emailOnlyId = "20000000-0000-4000-8000-000000000002";
const invalidEmailId = "20000000-0000-4000-8000-000000000003";

beforeAll(async () => {
  await db.exec(`
    CREATE ROLE anon;
    CREATE ROLE authenticated;
    CREATE ROLE service_role;
    CREATE TABLE public.feedback_submissions (
      id uuid PRIMARY KEY,
      answer text,
      follow_up text,
      follow_up_opt_in boolean NOT NULL DEFAULT false,
      follow_up_email text,
      created_at timestamptz NOT NULL DEFAULT now()
    );
    INSERT INTO public.feedback_submissions (id, answer) VALUES
      ('${answerOnlyId}', 'yes'),
      ('${emailOnlyId}', 'no'),
      ('${invalidEmailId}', 'no');
  `);
  await db.exec(await readFile(new URL("../../drizzle/migrations/0021_add_quick_feedback_contact.sql", import.meta.url), "utf8"));
}, 30000);

afterAll(async () => { await db.close(); });

describe("quick feedback optional contact details", () => {
  test("a follow-up answer is saved without an email", async () => {
    const result = await db.query<{ saved: boolean }>(
      "SELECT public.add_feedback_follow_up_contact($1, 'Setting prices', NULL) AS saved",
      [answerOnlyId],
    );
    const row = await db.query<{ follow_up: string; follow_up_opt_in: boolean; follow_up_email: string | null }>(
      "SELECT follow_up, follow_up_opt_in, follow_up_email FROM public.feedback_submissions WHERE id=$1",
      [answerOnlyId],
    );
    expect(result.rows[0]?.saved).toBe(true);
    expect(row.rows[0]).toEqual({ follow_up: "Setting prices", follow_up_opt_in: false, follow_up_email: null });
  });

  test("an email alone records follow-up permission without newsletter fields", async () => {
    const result = await db.query<{ saved: boolean }>(
      "SELECT public.add_feedback_follow_up_contact($1, NULL, 'Seller@Example.com') AS saved",
      [emailOnlyId],
    );
    const row = await db.query<{ follow_up: string | null; follow_up_opt_in: boolean; follow_up_email: string | null }>(
      "SELECT follow_up, follow_up_opt_in, follow_up_email FROM public.feedback_submissions WHERE id=$1",
      [emailOnlyId],
    );
    expect(result.rows[0]?.saved).toBe(true);
    expect(row.rows[0]).toEqual({ follow_up: null, follow_up_opt_in: true, follow_up_email: "seller@example.com" });
  });

  test("an invalid email is rejected without changing the response", async () => {
    const result = await db.query<{ saved: boolean }>(
      "SELECT public.add_feedback_follow_up_contact($1, 'More detail', 'not-an-email') AS saved",
      [invalidEmailId],
    );
    const row = await db.query<{ follow_up: string | null; follow_up_opt_in: boolean; follow_up_email: string | null }>(
      "SELECT follow_up, follow_up_opt_in, follow_up_email FROM public.feedback_submissions WHERE id=$1",
      [invalidEmailId],
    );
    expect(result.rows[0]?.saved).toBe(false);
    expect(row.rows[0]).toEqual({ follow_up: null, follow_up_opt_in: false, follow_up_email: null });
  });

  test("anonymous callers may submit only through the controlled function", async () => {
    const result = await db.query<{ can_execute: boolean; can_update: boolean }>(`
      SELECT
        has_function_privilege('anon', 'public.add_feedback_follow_up_contact(uuid,text,text)', 'EXECUTE') AS can_execute,
        has_table_privilege('anon', 'public.feedback_submissions', 'UPDATE') AS can_update
    `);
    expect(result.rows[0]).toEqual({ can_execute: true, can_update: false });
  });
});
