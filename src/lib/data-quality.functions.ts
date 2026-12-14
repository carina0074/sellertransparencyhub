import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { normalizeSourceUrl } from "./archive-links";
import type { DataQualityRecord, LinkCheckResult } from "./data-quality";

async function assertAdmin(context: { supabase: any; userId: string }) {
  const { data, error } = await context.supabase
    .from("user_roles").select("role").eq("user_id", context.userId).eq("role", "admin").maybeSingle();
  if (error) throw new Error("Unable to verify admin access.");
  if (!data) throw new Error("Admin access required.");
}

export const getDataQualityRecords = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<DataQualityRecord[]> => {
    await assertAdmin(context);
    const [{ data: records, error: recordsError }, { data: archives, error: archivesError }] = await Promise.all([
      context.supabase.from("fee_records")
        .select("id,marketplace,fee_name,category,fee_type,source_url,last_verified,pricing_details")
        .order("marketplace").order("fee_type").order("category"),
      context.supabase.rpc("public_archive_links"),
    ]);
    if (recordsError || archivesError) throw new Error("Unable to load data quality records.");
    const archiveBySource: Record<string, string> = {};
    for (const row of archives ?? []) {
      if (row.url && row.archive_url) archiveBySource[normalizeSourceUrl(row.url)] = row.archive_url;
    }
    return (records ?? []).map((record) => {
      const references = (record.pricing_details as { references?: unknown } | null)?.references;
      const hasQuote = Array.isArray(references) && references.some((reference) =>
        typeof (reference as { quote?: unknown } | null)?.quote === "string" &&
        ((reference as { quote: string }).quote.trim() !== ""));
      return {
        id: record.id,
        marketplace: record.marketplace,
        fee_name: record.fee_name,
        category: record.category,
        fee_type: record.fee_type,
        source_url: record.source_url,
        archive_url: archiveBySource[normalizeSourceUrl(record.source_url)] ?? null,
        last_verified: record.last_verified,
        has_quote: hasQuote,
      };
    });
  });

async function checkOneLink(url: string): Promise<LinkCheckResult> {
  try {
    const response = await fetch(url, {
      method: "GET",
      redirect: "follow",
      signal: AbortSignal.timeout(12_000),
      headers: { "user-agent": "SellerTransparencyHub-LinkCheck/1.0" },
    });
    void response.body?.cancel();
    const ok = response.status >= 200 && response.status < 400;
    return { url, status: response.status, ok, error: ok ? null : "HTTP error" };
  } catch {
    return { url, status: null, ok: false, error: "No response" };
  }
}

/** Checks at most six known record/archive URLs per invocation; never writes records. */
export const checkDataQualityLinks = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { urls: string[] }) => {
    if (!Array.isArray(input.urls) || input.urls.length === 0 || input.urls.length > 6) throw new Error("Choose between one and six links.");
    if (new Set(input.urls).size !== input.urls.length) throw new Error("Duplicate links are not allowed.");
    for (const url of input.urls) {
      if (!/^https:\/\//i.test(url)) throw new Error("Only HTTPS links can be checked.");
    }
    return input;
  })
  .handler(async ({ data, context }): Promise<LinkCheckResult[]> => {
    await assertAdmin(context);
    const [{ data: records, error: recordsError }, { data: archives, error: archivesError }] = await Promise.all([
      context.supabase.from("fee_records").select("source_url"),
      context.supabase.rpc("public_archive_links"),
    ]);
    if (recordsError || archivesError) throw new Error("Unable to validate the link list.");
    const allowed = new Set([
      ...(records ?? []).map((record) => record.source_url),
      ...(archives ?? []).flatMap((row) => row.archive_url ? [row.archive_url] : []),
    ]);
    if (data.urls.some((url) => !allowed.has(url))) throw new Error("A link is not attached to a current fee record.");
    return Promise.all(data.urls.map(checkOneLink));
  });
