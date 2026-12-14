import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Download } from "lucide-react";
import { AdminNav } from "@/components/layout/AdminNav";
import { Button } from "@/components/ui/button";
import { formatEasternCalendarDate, formatEasternMonth, todayInEastern } from "@/lib/eastern-time";
import { getUsageDailyCounts } from "@/lib/usage.functions";
import { summarizeUsageByMonth, sumUsage, usageExportCsv, type UsageDay, type UsageTotals } from "@/lib/usage";

export const Route = createFileRoute("/_authenticated/admin/usage")({
  ssr: false,
  component: UsageAdminPage,
  head: () => ({ meta: [{ title: "Usage — Admin" }, { name: "robots", content: "noindex" }] }),
});

function exportUsage(days: UsageDay[]) {
  const blob = new Blob([usageExportCsv(days)], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `usage-${todayInEastern()}.csv`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

function UsageTable({ title, rows, monthly = false }: { title: string; rows: Array<UsageTotals & { key: string }>; monthly?: boolean }) {
  return (
    <section className="mt-10" aria-labelledby={monthly ? "monthly-usage" : "daily-usage"}>
      <h2 id={monthly ? "monthly-usage" : "daily-usage"} className="text-lg font-semibold">{title}</h2>
      <div className="mt-4 overflow-x-auto rounded-lg border border-border">
        <table className="w-full min-w-[760px] text-sm">
          <thead className="bg-muted/50 text-left text-xs uppercase text-muted-foreground"><tr>
            <th className="px-4 py-3">{monthly ? "Month" : "Date"}</th>
            <th className="px-4 py-3 text-right">CSV downloads</th>
            <th className="px-4 py-3 text-right">Public API requests</th>
            <th className="px-4 py-3 text-right">Excluded CSV</th>
            <th className="px-4 py-3 text-right">Excluded API</th>
          </tr></thead>
          <tbody>{rows.map((row) => <tr key={row.key} className="border-t border-border">
            <td className="whitespace-nowrap px-4 py-3 font-medium">{monthly ? formatEasternMonth(`${row.key}-01`) : formatEasternCalendarDate(row.key)}</td>
            <td className="px-4 py-3 text-right tabular-nums">{row.csv_downloads}</td>
            <td className="px-4 py-3 text-right tabular-nums">{row.public_api_requests}</td>
            <td className="px-4 py-3 text-right tabular-nums text-warning-foreground">{row.excluded_csv_downloads}</td>
            <td className="px-4 py-3 text-right tabular-nums text-warning-foreground">{row.excluded_public_api_requests}</td>
          </tr>)}</tbody>
        </table>
      </div>
    </section>
  );
}

function UsageAdminPage() {
  const fetchUsage = useServerFn(getUsageDailyCounts);
  const { data: days, isLoading, error } = useQuery({
    queryKey: ["usage-daily-counts"],
    queryFn: () => fetchUsage(),
  });
  const totals = sumUsage(days ?? []);
  const months = summarizeUsageByMonth(days ?? []).map((month) => ({ ...month, key: month.month }));
  const dailyRows = (days ?? []).map((day) => ({ ...day, key: day.usage_date }));
  const cards = [
    { label: "CSV downloads", value: totals.csv_downloads, excluded: false },
    { label: "Public API requests", value: totals.public_api_requests, excluded: false },
    { label: "Excluded CSV downloads", value: totals.excluded_csv_downloads, excluded: true },
    { label: "Excluded public API requests", value: totals.excluded_public_api_requests, excluded: true },
  ];

  return (
    <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Usage</h1>
          <p className="mt-1 text-sm text-muted-foreground">Aggregate CSV downloads and public data API requests since December 13, 2026. No earlier activity is backfilled.</p>
          <div className="mt-2"><AdminNav /></div>
        </div>
        <Button type="button" variant="outline" disabled={!days?.length} onClick={() => exportUsage(days ?? [])}>
          <Download className="h-4 w-4" aria-hidden />Export CSV
        </Button>
      </div>

      <dl className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {cards.map((card) => <div key={card.label} className="rounded-lg border border-border p-4">
          <dt className="text-sm text-muted-foreground">{card.label}</dt>
          <dd className={`mt-2 text-3xl font-semibold tabular-nums ${card.excluded ? "text-warning-foreground" : ""}`}>{card.value}</dd>
        </div>)}
      </dl>
      <p className="mt-4 max-w-4xl text-sm text-muted-foreground">Days use America/New_York. Recognizable bots and automated/data-center clients are counted separately where their User-Agent identifies them; this filtering is approximate. No IP addresses, User-Agent strings, request-level logs or personal data are stored.</p>

      {isLoading && <p className="mt-8 text-sm text-muted-foreground">Loading…</p>}
      {error && <p className="mt-8 text-sm text-destructive">This page is only available to admin accounts.</p>}
      {days?.length === 0 && <p className="mt-8 text-sm text-muted-foreground">No usage recorded yet. Counting started December 13, 2026; earlier activity is not included.</p>}
      {days && days.length > 0 && <>
        <UsageTable title="Daily totals" rows={dailyRows} />
        <UsageTable title="Monthly totals" rows={months} monthly />
      </>}
    </main>
  );
}
