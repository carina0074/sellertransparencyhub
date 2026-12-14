import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { ExternalLink } from "lucide-react";
import { AdminNav } from "@/components/layout/AdminNav";
import { Button } from "@/components/ui/button";
import { checkDataQualityLinks, getDataQualityRecords } from "@/lib/data-quality.functions";
import { dataQualityCounts, dataQualityFlags, isBlockedLink, isLinkError, needsAttention, type LinkCheckResult } from "@/lib/data-quality";
import { formatVerificationDate } from "@/lib/coverage-statistics";
import { todayInEastern } from "@/lib/eastern-time";

export const Route = createFileRoute("/_authenticated/admin/data-quality")({
  ssr: false,
  component: DataQualityPage,
  head: () => ({ meta: [{ title: "Data quality — Admin" }, { name: "robots", content: "noindex" }] }),
});

function LinkStatus({ result }: { result?: LinkCheckResult }) {
  if (!result) return <span className="text-muted-foreground">Not checked</span>;
  if (isBlockedLink(result)) return <span className="font-medium text-warning-foreground">Blocked by site — verify manually (HTTP {result.status})</span>;
  return <span className={result.ok ? "text-primary" : "font-medium text-destructive"}>
    {result.status === null ? result.error : `HTTP ${result.status}`}
  </span>;
}

function DataQualityPage() {
  const fetchRecords = useServerFn(getDataQualityRecords);
  const checkLinks = useServerFn(checkDataQualityLinks);
  const { data: records, isLoading, error } = useQuery({ queryKey: ["data-quality-records"], queryFn: () => fetchRecords() });
  const [today] = useState(() => todayInEastern());
  const [statuses, setStatuses] = useState<Record<string, LinkCheckResult>>({});
  const [checking, setChecking] = useState(false);
  const [progress, setProgress] = useState(0);
  const [checkComplete, setCheckComplete] = useState(false);
  const [checkError, setCheckError] = useState<string | null>(null);

  const urls = [...new Set((records ?? []).flatMap((record) => record.archive_url ? [record.source_url, record.archive_url] : [record.source_url]))];
  const sourceErrorCount = checkComplete && records
    ? records.filter((record) => isLinkError(statuses[record.source_url])).length
    : null;
  const blockedSourceCount = checkComplete && records
    ? records.filter((record) => isBlockedLink(statuses[record.source_url])).length
    : null;
  const counts = dataQualityCounts(records ?? [], today, sourceErrorCount);
  const rows = (records ?? []).filter((record) => needsAttention(record, today, statuses));

  async function runChecks() {
    setChecking(true);
    setCheckComplete(false);
    setCheckError(null);
    setStatuses({});
    setProgress(0);
    try {
      for (let offset = 0; offset < urls.length; offset += 6) {
        const results = await checkLinks({ data: { urls: urls.slice(offset, offset + 6) } });
        setStatuses((current) => ({ ...current, ...Object.fromEntries(results.map((result) => [result.url, result])) }));
        setProgress((current) => current + results.length);
      }
      setCheckComplete(true);
    } catch (cause) {
      setCheckError(cause instanceof Error ? cause.message : "Unable to check links.");
    } finally {
      setChecking(false);
    }
  }

  const cards = [
    { label: "No archived source URL", value: counts.noArchive },
    { label: "No verbatim quote", value: counts.noQuote },
    { label: "Last verified over 35 days ago", value: counts.stale },
    { label: "Source URL errors", value: counts.sourceErrors ?? "—" },
  ];

  return (
    <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Data quality</h1>
          <p className="mt-1 text-sm text-muted-foreground">Current fee records needing attention. Checks are read-only; nothing is changed automatically.</p>
          <div className="mt-2"><AdminNav /></div>
        </div>
        <Button type="button" variant="outline" disabled={checking || isLoading || !records?.length} onClick={runChecks}>
          {checking ? `Checking ${progress} of ${urls.length}…` : checkComplete || Object.keys(statuses).length > 0 ? "Check links again" : "Check links"}
        </Button>
      </div>

      <dl className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {cards.map((card) => <div key={card.label} className="rounded-lg border border-border p-4">
          <dt className="text-sm text-muted-foreground">{card.label}</dt>
          <dd className="mt-2 text-3xl font-semibold tabular-nums">{card.value}</dd>
        </div>)}
      </dl>
      <p className="mt-3 text-sm font-medium text-warning-foreground">Blocked by site — verify manually: {blockedSourceCount ?? "—"}</p>
      <p className="mt-1 text-xs text-muted-foreground">Source errors and blocked sources show a dash until all links have been checked. Blocked sources are not included in Source URL errors. Archive statuses are checked at the same time.</p>
      {checkError && <p role="alert" className="mt-4 text-sm text-destructive">{checkError}</p>}
      {checkComplete && <p role="status" className="mt-4 text-sm text-primary">Checked {urls.length} unique official source and archive URLs.</p>}

      {isLoading && <p className="mt-8 text-sm text-muted-foreground">Loading…</p>}
      {error && <p className="mt-8 text-sm text-destructive">This page is only available to admin accounts.</p>}
      {records && <section className="mt-8" aria-labelledby="attention-records">
        <h2 id="attention-records" className="text-lg font-semibold">Needs attention ({rows.length})</h2>
        <div className="mt-4 overflow-x-auto rounded-lg border border-border">
          <table className="w-full min-w-[1000px] text-sm">
            <thead className="bg-muted/50 text-left text-xs uppercase text-muted-foreground"><tr>
              <th className="px-4 py-3">Record</th><th className="px-4 py-3">Issues</th><th className="px-4 py-3">Last verified</th><th className="px-4 py-3">Official source</th><th className="px-4 py-3">Archive</th><th className="px-4 py-3">Edit</th>
            </tr></thead>
            <tbody>{rows.map((record) => {
              const flags = dataQualityFlags(record, today);
              return <tr key={record.id} className="border-t border-border align-top">
                <td className="px-4 py-3"><p className="font-medium">{record.marketplace} — {record.fee_name}</p><p className="mt-1 text-xs text-muted-foreground">{record.category} · {record.fee_type}</p></td>
                <td className="px-4 py-3"><div className="flex max-w-52 flex-wrap gap-1">
                  {flags.noArchive && <span className="rounded-full bg-secondary px-2 py-0.5 text-xs">No archive</span>}
                  {flags.noQuote && <span className="rounded-full bg-secondary px-2 py-0.5 text-xs">No quote</span>}
                  {flags.stale && <span className="rounded-full bg-secondary px-2 py-0.5 text-xs">Over 35 days</span>}
                  {isBlockedLink(statuses[record.source_url]) ? <span className="rounded-full bg-warning/15 px-2 py-0.5 text-xs text-warning-foreground">Blocked by site — verify manually</span> : isLinkError(statuses[record.source_url]) && <span className="rounded-full bg-secondary px-2 py-0.5 text-xs text-destructive">Source error</span>}
                  {record.archive_url && isBlockedLink(statuses[record.archive_url]) ? <span className="rounded-full bg-warning/15 px-2 py-0.5 text-xs text-warning-foreground">Blocked by site — verify manually</span> : record.archive_url && isLinkError(statuses[record.archive_url]) && <span className="rounded-full bg-secondary px-2 py-0.5 text-xs text-destructive">Archive error</span>}
                </div></td>
                <td className="whitespace-nowrap px-4 py-3">{formatVerificationDate(record.last_verified)}</td>
                <td className="px-4 py-3"><a href={record.source_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-primary hover:underline">Open <ExternalLink className="h-3 w-3" /></a><div className="mt-1 text-xs"><LinkStatus result={statuses[record.source_url]} /></div></td>
                <td className="px-4 py-3">{record.archive_url ? <><a href={record.archive_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-primary hover:underline">Open <ExternalLink className="h-3 w-3" /></a><div className="mt-1 text-xs"><LinkStatus result={statuses[record.archive_url]} /></div></> : <span className="text-muted-foreground">None</span>}</td>
                <td className="px-4 py-3"><Link to="/admin/records/$recordId" params={{ recordId: record.id }} className="font-medium text-primary hover:underline">Edit record</Link></td>
              </tr>;
            })}</tbody>
          </table>
        </div>
        {rows.length === 0 && <p className="mt-4 text-sm text-muted-foreground">No records currently match these checks.</p>}
      </section>}
    </main>
  );
}
