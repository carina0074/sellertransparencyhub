export type DataQualityRecord = {
  id: string;
  marketplace: string;
  fee_name: string;
  category: string;
  fee_type: string;
  source_url: string;
  archive_url: string | null;
  last_verified: string;
  has_quote: boolean;
};

export type LinkCheckResult = {
  url: string;
  status: number | null;
  ok: boolean;
  error: string | null;
};

export function isBlockedLink(result: LinkCheckResult | undefined): boolean {
  return result?.status === 403 || result?.status === 429;
}

/** Blocking requires manual review, not the red source-error classification or count. */
export function isLinkError(result: LinkCheckResult | undefined): boolean {
  return result?.ok === false && !isBlockedLink(result);
}

export function isVerificationStale(lastVerified: string, today: string, thresholdDays = 35): boolean {
  const verified = Date.parse(`${lastVerified}T00:00:00Z`);
  const current = Date.parse(`${today}T00:00:00Z`);
  if (!Number.isFinite(verified) || !Number.isFinite(current)) return false;
  return Math.floor((current - verified) / 86_400_000) > thresholdDays;
}

export function dataQualityFlags(record: Pick<DataQualityRecord, "archive_url" | "has_quote" | "last_verified">, today: string) {
  return {
    noArchive: record.archive_url === null,
    noQuote: !record.has_quote,
    stale: isVerificationStale(record.last_verified, today),
  };
}

export function dataQualityCounts(records: readonly DataQualityRecord[], today: string, sourceErrorCount: number | null) {
  return records.reduce((counts, record) => {
    const flags = dataQualityFlags(record, today);
    if (flags.noArchive) counts.noArchive++;
    if (flags.noQuote) counts.noQuote++;
    if (flags.stale) counts.stale++;
    return counts;
  }, { noArchive: 0, noQuote: 0, stale: 0, sourceErrors: sourceErrorCount });
}

export function needsAttention(record: DataQualityRecord, today: string, statuses: Readonly<Record<string, LinkCheckResult>>): boolean {
  const flags = dataQualityFlags(record, today);
  return flags.noArchive || flags.noQuote || flags.stale ||
    statuses[record.source_url]?.ok === false ||
    (record.archive_url !== null && statuses[record.archive_url]?.ok === false);
}
