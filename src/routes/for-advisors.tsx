import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { Calculator, Download, History, Mail, Search } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ADVISOR_DISCLAIMER, ADVISOR_INTRO, ADVISOR_USE_CASES } from "@/lib/advisor-content";
import { getDatabaseStats, getFeeRecords } from "@/lib/fees.functions";
import { ArchiveCoverageLink } from "@/components/archive-coverage-link";
import { archiveLinksQuery } from "@/lib/archive-links";
import { shareImageMeta } from "@/lib/share-metadata";

const advisorStatsQuery = queryOptions({ queryKey: ["fee-stats"], queryFn: () => getDatabaseStats() });
const advisorFeeRecordsQuery = queryOptions({ queryKey: ["fee-records"], queryFn: () => getFeeRecords() });

export const Route = createFileRoute("/for-advisors")({
  loader: ({ context }) => Promise.all([
    context.queryClient.ensureQueryData(advisorStatsQuery),
    context.queryClient.ensureQueryData(advisorFeeRecordsQuery),
    context.queryClient.ensureQueryData(archiveLinksQuery),
  ]),
  head: () => ({
    meta: [
      ...shareImageMeta,
      { title: "For Small-Business Advisors — Seller Transparency Hub" },
      { name: "description", content: "Free, source-linked marketplace fee research and selling-cost tools for U.S. small-business advisors and their clients." },
      { property: "og:title", content: "For Small-Business Advisors — Seller Transparency Hub" },
      { property: "og:description", content: "Check marketplace fees, review documented changes and estimate selling costs with official source links and clear coverage limits." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://sellertransparency.com/for-advisors" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "https://sellertransparency.com/for-advisors" }],
  }),
  component: ForAdvisorsPage,
});

const useCaseIcons = [Search, History, Calculator] as const;

function ForAdvisorsPage() {
  const { data: coverage } = useSuspenseQuery(advisorStatsQuery);
  const { data: feeRecords } = useSuspenseQuery(advisorFeeRecordsQuery);
  const { data: archiveLinks } = useSuspenseQuery(archiveLinksQuery);
  const stats = [
    { value: coverage.activeRecords, label: "Current fee records" },
    { value: coverage.historicalChanges, label: "Fee-change events" },
    { value: coverage.marketplaces, label: "Marketplaces" },
  ];

  return (
    <>
      <PageHeader eyebrow="For advisors" title="For small-business advisors" description={ADVISOR_INTRO} />
      <main className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
        <section aria-labelledby="advisor-use-cases">
          <h2 id="advisor-use-cases" className="text-2xl font-semibold tracking-tight text-foreground">How advisors can use it</h2>
          <div className="mt-6 grid gap-5 md:grid-cols-3">
            {ADVISOR_USE_CASES.map((item, index) => {
              const Icon = useCaseIcons[index];
              return (
                <Card key={item.title} className="border-border">
                  <CardContent className="p-6">
                    {Icon && <Icon className="h-5 w-5 text-primary" aria-hidden="true" />}
                    <h3 className="mt-4 text-base font-semibold text-foreground">{item.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{item.description}</p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>

        <section className="mt-14 border-y border-border py-10" aria-labelledby="advisor-coverage">
          <h2 id="advisor-coverage" className="text-2xl font-semibold tracking-tight text-foreground">What it covers — and doesn't</h2>
          <dl className="mt-6 grid grid-cols-3 gap-4">
            {stats.map((stat) => (
              <div key={stat.label}>
                <dt className="text-sm text-muted-foreground">{stat.label}</dt>
                <dd className="mt-1 text-2xl font-semibold tabular-nums text-foreground sm:text-3xl">{stat.value}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-6 text-sm"><ArchiveCoverageLink records={feeRecords} archiveLinks={archiveLinks} /></p>
          <p className="mt-2 text-sm font-medium text-foreground">Verified in the last 35 days: {coverage.recentlyVerifiedRecords} of {coverage.activeRecords} records</p>
          <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted-foreground">{ADVISOR_DISCLAIMER}</p>
        </section>

        <div className="mt-14 grid gap-10 md:grid-cols-2">
          <section aria-labelledby="advisor-maintainer">
            <h2 id="advisor-maintainer" className="text-xl font-semibold tracking-tight text-foreground">Maintained by</h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              Chuhan Qu, UX designer, New Jersey. Questions, corrections or feedback:{" "}
              <a href="mailto:research@sellertransparency.com" className="text-primary hover:underline">research@sellertransparency.com</a>.
            </p>
            <p className="mt-4 text-sm">
              <Link to="/methodology" className="font-medium text-primary hover:underline">Methodology</Link>
              <span className="text-muted-foreground"> · </span>
              <Link to="/corrections" className="font-medium text-primary hover:underline">Corrections</Link>
            </p>
          </section>

          <section aria-labelledby="advisor-handout">
            <h2 id="advisor-handout" className="text-xl font-semibold tracking-tight text-foreground">Share with clients</h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">A single printable page summarizing the reference, its three main uses and its limits.</p>
            <Button asChild className="mt-5">
              <a href="/downloads/advisor-handout.pdf" download="Seller-Transparency-Hub-For-Advisors.pdf">
                <Download className="mr-2 h-4 w-4" aria-hidden="true" />
                Download one-page handout (PDF)
              </a>
            </Button>
          </section>
        </div>

        <section className="mt-14 rounded-2xl border border-border bg-secondary/40 p-8" aria-labelledby="advisor-feedback">
          <h2 id="advisor-feedback" className="text-xl font-semibold tracking-tight text-foreground">Give feedback</h2>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">If you advise sellers, I'd value 20 minutes of your feedback on what would make this more useful for your clients.</p>
          <Button asChild variant="outline" className="mt-5">
            <a href="mailto:research@sellertransparency.com?subject=Advisor%20feedback">
              <Mail className="mr-2 h-4 w-4" aria-hidden="true" />
              Email advisor feedback
            </a>
          </Button>
        </section>
      </main>
    </>
  );
}
