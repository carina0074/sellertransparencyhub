export type EvidenceReferenceInput = { title: string; url: string; quote: string; heading: string };

export type AdminFeeRecordEditInput = {
  recordId: string;
  sourceUrl: string;
  archiveUrl: string;
  sourceTitle: string;
  notes: string;
  verificationStatus: "verified_current_value" | "partially_verified" | "verification_pending";
  references: EvidenceReferenceInput[];
};

const archiveHosts = new Set(["web.archive.org", "archive.ph", "archive.today"]);

/** Empty means no manually held archive; non-empty archives use an approved HTTPS host. */
export function normalizeArchiveUrl(value: string): string {
  const archiveUrl = value.trim();
  if (!archiveUrl) return "";
  let parsed: URL;
  try { parsed = new URL(archiveUrl); } catch { throw new Error("Enter a valid archived source URL."); }
  if (parsed.protocol !== "https:" || !archiveHosts.has(parsed.hostname)) {
    throw new Error("Archived source URL must use HTTPS on web.archive.org, archive.ph or archive.today.");
  }
  return archiveUrl;
}

export function isAllowedArchiveUrl(value: string): boolean {
  if (!value.trim()) return false;
  try { normalizeArchiveUrl(value); return true; } catch { return false; }
}

/** Maps the admin value to the existing capture field used by public_archive_links. */
export function archiveCaptureValues(archiveUrl: string, processedAt: string) {
  return {
    wayback_url: archiveUrl || null,
    wayback_ok: archiveUrl !== "",
    status: archiveUrl ? "complete" : "flagged",
    processed_at: processedAt,
    error: null,
  };
}

export function normalizeAdminFeeRecordEdit(input: AdminFeeRecordEditInput): AdminFeeRecordEditInput {
  if (!/^[0-9a-f-]{36}$/i.test(input.recordId)) throw new Error("Invalid record ID.");
  if (!/^https:\/\//i.test(input.sourceUrl.trim())) throw new Error("The official source must be an HTTPS URL.");
  if (!input.sourceTitle.trim()) throw new Error("Source title is required.");
  if (!["verified_current_value", "partially_verified", "verification_pending"].includes(input.verificationStatus)) throw new Error("Choose a valid verification status.");
  const references = input.references.map((reference) => ({
    title: reference.title.trim(), url: reference.url.trim(), quote: reference.quote.trim(), heading: reference.heading.trim(),
  }));
  for (const reference of references) {
    if (!reference.title || !reference.heading) throw new Error("Every reference needs a title and source section heading.");
    if (!/^https:\/\//i.test(reference.url)) throw new Error("Every reference must use an HTTPS URL.");
  }
  return {
    ...input,
    sourceUrl: input.sourceUrl.trim(), archiveUrl: normalizeArchiveUrl(input.archiveUrl),
    sourceTitle: input.sourceTitle.trim(), notes: input.notes.trim(), references,
  };
}

/** Ordinary edits deliberately omit last_verified; verification has its own explicit action. */
export function adminRecordUpdateValues(input: AdminFeeRecordEditInput, pricingDetails: unknown) {
  return {
    source_url: input.sourceUrl,
    source_title: input.sourceTitle,
    notes: input.notes || null,
    verification_status: input.verificationStatus,
    pricing_details: mergeEvidenceReferences(pricingDetails, input.references),
  };
}

/** Replaces only the references array; all other structured pricing fields stay untouched. */
export function mergeEvidenceReferences(pricingDetails: unknown, references: readonly EvidenceReferenceInput[]): Record<string, unknown> {
  const current = pricingDetails && typeof pricingDetails === "object" && !Array.isArray(pricingDetails)
    ? pricingDetails as Record<string, unknown>
    : {};
  return { ...current, references: references.map((reference) => ({ ...reference })) };
}
