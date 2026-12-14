import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Json } from "@/integrations/supabase/types";
import { adminRecordUpdateValues, archiveCaptureValues, normalizeAdminFeeRecordEdit, type AdminFeeRecordEditInput, type EvidenceReferenceInput } from "./admin-record-edit";
import { normalizeSourceUrl } from "./archive-links";
import { todayInEastern } from "./eastern-time";

export type FeeRecordHistoryEntry = {
  id: string;
  field_changed: string;
  old_value: Json;
  new_value: Json;
  changed_at: string;
  source_url: string | null;
};

export type AdminFeeRecord = {
  id: string;
  marketplace: string;
  fee_name: string;
  category: string;
  fee_type: string;
  source_url: string;
  archive_url: string | null;
  source_title: string;
  last_verified: string;
  notes: string | null;
  verification_status: "verified_current_value" | "partially_verified" | "verification_pending";
  pricing_details: Json | null;
  references: EvidenceReferenceInput[];
  history: FeeRecordHistoryEntry[];
};

async function assertAdmin(context: { supabase: any; userId: string }) {
  const { data, error } = await context.supabase
    .from("user_roles").select("role").eq("user_id", context.userId).eq("role", "admin").maybeSingle();
  if (error) throw new Error("Unable to verify admin access.");
  if (!data) throw new Error("Admin access required.");
}

function referencesFrom(pricingDetails: unknown): EvidenceReferenceInput[] {
  const references = (pricingDetails as { references?: unknown } | null)?.references;
  if (!Array.isArray(references)) return [];
  return references.map((reference) => ({
    title: typeof reference?.title === "string" ? reference.title : "",
    url: typeof reference?.url === "string" ? reference.url : "",
    quote: typeof reference?.quote === "string" ? reference.quote : "",
    heading: typeof reference?.heading === "string" ? reference.heading : "",
  }));
}

export const getAdminFeeRecord = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { recordId: string }) => {
    if (!/^[0-9a-f-]{36}$/i.test(input.recordId)) throw new Error("Invalid record ID.");
    return input;
  })
  .handler(async ({ data, context }): Promise<AdminFeeRecord> => {
    await assertAdmin(context);
    const [{ data: record, error }, { data: history, error: historyError }, { data: archives, error: archiveError }] = await Promise.all([
      context.supabase.from("fee_records")
        .select("id,marketplace,fee_name,category,fee_type,source_url,source_title,last_verified,notes,verification_status,pricing_details")
        .eq("id", data.recordId).single(),
      context.supabase.from("fee_record_edit_history")
        .select("id,field_changed,old_value,new_value,changed_at,source_url")
        .eq("record_id", data.recordId).order("changed_at", { ascending: false }).limit(100),
      context.supabase.rpc("public_archive_links"),
    ]);
    if (error || !record) throw new Error("Fee record not found.");
    if (historyError) throw new Error("Unable to load edit history.");
    if (archiveError) throw new Error("Unable to load the archived source URL.");
    let archiveUrl: string | null = null;
    for (const row of archives ?? []) {
      if (normalizeSourceUrl(row.url) === normalizeSourceUrl(record.source_url) && row.archive_url) archiveUrl = row.archive_url;
    }
    return {
      ...record,
      archive_url: archiveUrl,
      verification_status: record.verification_status as AdminFeeRecord["verification_status"],
      references: referencesFrom(record.pricing_details),
      history: (history ?? []) as FeeRecordHistoryEntry[],
    };
  });

/** Updates the same capture archive URL exposed to Data quality and the homepage. */
async function syncPrimarySourceArchive(admin: any, recordId: string, sourceUrl: string, archiveUrl: string) {
  const { data: captures, error: readError } = await admin.from("evidence_captures")
    .select("id,url,status,wayback_url").eq("record_type", "fee_record")
    .order("requested_at", { ascending: false }).limit(1000);
  if (readError) throw new Error("Unable to read archive captures.");
  const matching = (captures ?? []).filter((capture: { url: string }) =>
    normalizeSourceUrl(capture.url) === normalizeSourceUrl(sourceUrl));
  const targets = matching.filter((capture: { status: string; wayback_url: string | null }) => archiveUrl
    ? capture.wayback_url !== archiveUrl || capture.status === "pending"
    : capture.wayback_url !== null);
  const values = archiveCaptureValues(archiveUrl, new Date().toISOString());
  if (targets.length > 0) {
    const { error } = await admin.from("evidence_captures").update(values)
      .in("id", targets.map((capture: { id: string }) => capture.id));
    if (error) throw new Error("Unable to save archive captures.");
  } else if (matching.length === 0 && archiveUrl) {
    const { error } = await admin.from("evidence_captures").insert({
      record_type: "fee_record", record_id: recordId, url: sourceUrl, ...values,
    });
    if (error) throw new Error("Unable to create the archive capture.");
  }
}

export const updateAdminFeeRecord = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: AdminFeeRecordEditInput) => normalizeAdminFeeRecordEdit(input))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: existing, error: readError } = await supabaseAdmin.from("fee_records")
      .select("pricing_details").eq("id", data.recordId).single();
    if (readError || !existing) throw new Error("Fee record not found.");
    const values = adminRecordUpdateValues(data, existing.pricing_details);
    const { error } = await supabaseAdmin.from("fee_records").update({
      ...values,
      pricing_details: values.pricing_details as Json,
    }).eq("id", data.recordId);
    if (error) {
      if (error.message.includes("supporting quote")) throw new Error("Every reference needs a non-empty verbatim quote before this evidence change can be saved.");
      if (error.message.includes("partially_verified")) throw new Error("Partial verification requires confirmed evidence and unconfirmed elements repeated in notes.");
      throw new Error("Unable to save the fee record. Review the evidence fields and try again.");
    }
    try {
      await syncPrimarySourceArchive(supabaseAdmin, data.recordId, data.sourceUrl, data.archiveUrl);
    } catch {
      throw new Error("The record fields were saved, but the archived source URL could not be saved. Review it and save again.");
    }
    return { ok: true };
  });

/** The only admin UI action that changes last_verified; the date is set server-side. */
export const markAdminFeeRecordVerifiedToday = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { recordId: string }) => {
    if (!/^[0-9a-f-]{36}$/i.test(input.recordId)) throw new Error("Invalid record ID.");
    return input;
  })
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const lastVerified = todayInEastern();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("fee_records")
      .update({ last_verified: lastVerified }).eq("id", data.recordId);
    if (error) throw new Error("Unable to mark the record as verified.");
    return { ok: true, lastVerified };
  });
