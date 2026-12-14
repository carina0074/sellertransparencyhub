import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { changelog } from "@/data/changelog";
import { PageHeader } from "@/components/layout/PageHeader";
import { shareImageMeta } from "@/lib/share-metadata";
import { monthlyVerificationsQuery } from "@/lib/monthly-verifications.functions";
import { formatVerificationMonth } from "@/lib/monthly-verifications";
import { formatVerificationDate } from "@/lib/coverage-statistics";

export const Route = createFileRoute("/changelog/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(monthlyVerificationsQuery),
  head: () => ({ meta: [
    { title: "Changelog — Seller Transparency Hub" },
    { name: "description", content: "Recorded Seller Transparency Hub research, monthly verification logs and publication milestones, newest first." },
    { property: "og:title", content: "Changelog — Seller Transparency Hub" },
    { property: "og:description", content: "Recorded research, monthly verification logs and publication milestones, newest first." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
    ...shareImageMeta,
  ] }),
  component: ChangelogIndex,
});

function ChangelogIndex() {
  const { data: monthlyEntries } = useSuspenseQuery(monthlyVerificationsQuery);
  return <>
    <PageHeader eyebrow="Version history" title="Changelog" />
    <section className="mx-auto max-w-3xl divide-y divide-border px-4 py-12 sm:px-6">
      {monthlyEntries.map((entry) => <article key={entry.id} className="space-y-3 py-6">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full border border-border bg-secondary/60 px-2.5 py-0.5 text-xs font-medium text-muted-foreground">Monthly verification</span>
          <p className="text-sm text-muted-foreground">Completed {formatVerificationDate(entry.date_completed)}</p>
        </div>
        <h2 className="text-xl font-semibold text-foreground">{formatVerificationMonth(entry.month)}</h2>
        <dl className="grid grid-cols-3 gap-4 py-1">
          <div><dt className="text-xs text-muted-foreground">Records checked</dt><dd className="mt-1 font-semibold tabular-nums text-foreground">{entry.records_checked}</dd></div>
          <div><dt className="text-xs text-muted-foreground">Records updated</dt><dd className="mt-1 font-semibold tabular-nums text-foreground">{entry.records_updated}</dd></div>
          <div><dt className="text-xs text-muted-foreground">Corrections issued</dt><dd className="mt-1 font-semibold tabular-nums text-foreground"><Link to="/corrections" className="text-primary hover:underline">{entry.corrections_issued}</Link></dd></div>
        </dl>
        {entry.notes && <p className="text-sm leading-relaxed text-muted-foreground">{entry.notes}</p>}
      </article>)}
      {changelog.map(entry => <article key={entry.slug} className="space-y-2 py-6">
        <p className="text-sm text-muted-foreground">{entry.date}</p>
        <h2 className="text-xl font-semibold text-foreground"><Link to="/changelog/$slug" params={{ slug: entry.slug }} className="hover:text-primary">{entry.title}</Link></h2>
        <p className="text-sm leading-relaxed text-muted-foreground">{entry.summary}</p>
      </article>)}
    </section>
  </>;
}
