import { Link } from "@tanstack/react-router";
import { archiveFor } from "@/lib/archive-links";

export type ArchiveCoverageRecord = {
  source_url: string;
};

/** Counts a record only when its primary source has a held archived copy. */
export function countRecordsWithArchivedSource(
  records: readonly ArchiveCoverageRecord[],
  archiveLinks: Record<string, string>,
): number {
  return records.filter((record) => archiveFor(archiveLinks, record.source_url) !== null).length;
}

export function ArchiveCoverageLink({
  records,
  archiveLinks,
  className = "text-sm font-medium text-primary hover:underline",
}: {
  records: readonly ArchiveCoverageRecord[];
  archiveLinks: Record<string, string>;
  className?: string;
}) {
  const archived = countRecordsWithArchivedSource(records, archiveLinks);
  return (
    <Link to="/methodology" hash="source-standards" className={className}>
      Archived copies: {archived} of {records.length} records
    </Link>
  );
}
