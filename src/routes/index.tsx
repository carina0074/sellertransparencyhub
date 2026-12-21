import { shareImageMeta } from "@/lib/share-metadata";
import { createFileRoute } from "@tanstack/react-router";
import { Link } from "@tanstack/react-router";
import {
  ArrowRight, Database, TrendingUp, BookOpen,
  CheckCircle2, Lock, FileText, Search, History, Link2,
} from "lucide-react";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { getDatabaseStats, getFeeRecords, getFeeChanges, getPolicyChanges, formatFeeValue } from "@/lib/fees.functions";
import type { FeeChange } from "@/lib/fees.functions";
import { historicalEffectiveDate, historicalPresentation } from "@/lib/historical-fee-formatting";
import { recentChanges, type RecentChange } from "@/lib/recent-changes";
import { countRecordsWithQuote } from "@/lib/quote-coverage";
import { ArchiveCoverageLink } from "@/components/archive-coverage-link";
import { archiveLinksQuery } from "@/lib/archive-links";
import { latestVerificationDate } from "@/lib/monthly-verifications";
import { monthlyVerificationsQuery } from "@/lib/monthly-verifications.functions";
import { formatVerificationDate } from "@/lib/coverage-statistics";
import { presentFee } from "@/lib/fee-formatting";
import type { FeeRecord } from "@/lib/fees.functions";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

const statsQuery = queryOptions({ queryKey: ["fee-stats"], queryFn: () => getDatabaseStats() });
const feeRecordsQuery = queryOptions({ queryKey: ["fee-records"], queryFn: () => getFeeRecords() });
const homeFeeChangesQuery = queryOptions({ queryKey: ["fee-changes"], queryFn: () => getFeeChanges() });
const homePolicyChangesQuery = queryOptions({ queryKey: ["policy-changes"], queryFn: () => getPolicyChanges() });

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { name: "google-site-verification", content: "lMvs7-YPvUmj01PVYT5jg9F0ME_LelJxPRE25RxwfCU" },
      ...shareImageMeta,
      { title: "Seller Transparency Hub — Source-Verified Marketplace Fee Database (Amazon, eBay, Walmart, Etsy, Shopify)" },
      { name: "description", content: "Independent research and searchable, source-linked fee records for U.S. small business marketplace sellers: fee database, fee change feed, calculator, and policy archive." },
      { property: "og:title", content: "Seller Transparency Hub — Source-Verified Marketplace Fee Database (Amazon, eBay, Walmart, Etsy, Shopify)" },
      { name: "twitter:title", content: "Seller Transparency Hub — Source-Verified Marketplace Fee Database (Amazon, eBay, Walmart, Etsy, Shopify)" },
      { property: "og:url", content: "https://sellertransparency.com" },
      { property: "og:description", content: "Independent research and searchable, source-linked fee records for U.S. small business marketplace sellers." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: "https://sellertransparency.com" }],
  }),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(statsQuery),
      context.queryClient.ensureQueryData(feeRecordsQuery),
      context.queryClient.ensureQueryData(homeFeeChangesQuery),
      context.queryClient.ensureQueryData(homePolicyChangesQuery),
      context.queryClient.ensureQueryData(archiveLinksQuery),
      context.queryClient.ensureQueryData(monthlyVerificationsQuery),
    ]),
  component: Index,
});

const trust = [
  "Links to official marketplace sources",
  "Free public resource",
  "Independently maintained",
];

const marketplaces = ["Amazon", "eBay", "Walmart", "Etsy", "Shopify"];

// Representative picks resolved against the live current fee records (no fee values here).
const previewPicks: { marketplace: string; feeName: string; category: string; feeType: string; label: string }[] = [
  { marketplace: "Amazon", feeName: "Referral Fee", category: "Home & Kitchen", feeType: "Referral fee", label: "Home & Kitchen" },
  { marketplace: "eBay", feeName: "Final value fee — Books & Magazines", category: "Books & Magazines", feeType: "Final value fee", label: "Books & Magazines" },
  { marketplace: "Walmart", feeName: "Referral Fee", category: "Home, Kitchen, Decor & Garden", feeType: "Referral fee", label: "Home, Kitchen, Decor & Garden" },
  { marketplace: "Etsy", feeName: "Transaction Fee", category: "Selling — U.S. fee basis", feeType: "Transaction fee", label: "U.S. fee basis" },
  { marketplace: "Shopify", feeName: "Online Card Rate", category: "Basic plan — U.S. standard online cards", feeType: "Card processing", label: "Basic plan, U.S. standard online cards" },
];

function FeePreview({ records }: { records: FeeRecord[] }) {
  const rows = previewPicks
    .map((p) => {
      const record = records.find(
        (r) =>
          r.marketplace === p.marketplace &&
          r.fee_name === p.feeName &&
          r.category === p.category &&
          r.verification_status === "verified_current_value",
      );
      return record ? { record, label: p.label, feeType: p.feeType } : null;
    })
    .filter((r): r is { record: FeeRecord; label: string; feeType: string } => Boolean(r));
  return (
    <Card className="border-border shadow-sm">
      <CardContent className="p-6">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-2xl font-semibold tracking-tight text-foreground">A sample of current fees</h2>
          <span className="rounded-full border border-border bg-secondary/60 px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
            Source-linked records
          </span>
        </div>
        <p className="mt-1 text-sm text-muted-foreground">
          Different fee types. Not comparable total selling costs.
        </p>
        <ul className="mt-3 divide-y divide-border">
          {rows.map(({ record: r, label, feeType }) => (
            <li key={r.id} className="flex items-start justify-between gap-4 py-3">
              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium text-foreground">{r.marketplace}</div>
                <div className="text-sm font-semibold text-foreground">{feeType}</div>
                <div className="text-xs text-muted-foreground">{label}</div>
              </div>
              <div className="max-w-[55%] text-right text-sm font-semibold tabular-nums text-foreground">
                {presentFee(r).value}
              </div>
            </li>
          ))}
        </ul>
        <Link
          to="/rate-card"
          className="mt-4 inline-flex items-center text-sm font-medium text-primary transition-colors hover:text-foreground"
        >
          View fee database <ArrowRight className="ml-1 h-4 w-4" />
        </Link>
      </CardContent>
    </Card>
  );
}

const datasets = [
  {
    icon: Database,
    title: "Fee Database",
    desc: "Current U.S. fees for Amazon, Walmart, eBay, Etsy and Shopify, with conditions, official sources and review dates. Coverage is curated, not exhaustive.",
    to: "/rate-card",
    cta: "Browse fee database",
  },
  {
    icon: TrendingUp,
    title: "Fee Change Feed",
    desc: "Recorded fee-change events with announcement and effective dates, quotes from the official source, and archived copies.",
    to: "/fees",
    cta: "Track fee changes",
  },
  {
    icon: BookOpen,
    title: "Guides",
    desc: "Plain-language answers to specific fee questions, built on the same source-linked records.",
    to: "/guides",
    cta: "Read the guides",
  },
] as const;

const verifySteps = [
  { title: "Official source", desc: "Each record links to the marketplace's own page or announcement." },
  { title: "Verbatim quote", desc: "The supporting text is quoted word for word." },
  { title: "Archived copy", desc: "Where possible, the source page is saved to the Wayback Machine." },
  { title: "Dated check", desc: "Each record shows when it was last checked against its source." },
];

import { changelog } from "@/data/changelog";


// Display-only: drop a leading marketplace name (shown as the label above) and the word "standard" that follows it.
function titleWithoutMarketplace(title: string, marketplace: string): string {
  const rest = title.startsWith(marketplace + " ") ? title.slice(marketplace.length + 1).replace(/^standard\s+/i, "") : title;
  return rest.charAt(0).toUpperCase() + rest.slice(1);
}

function LatestChangeCard({ item }: { item: RecentChange }) {
  const change = item.record;
  return (
    <Card className="border-border bg-background/90 shadow-sm">
      <CardContent className="p-6">
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Most recent change in our records</p>
        <p className="mt-3 text-sm font-medium text-foreground">{change.marketplace}</p>
        <h2 className="text-lg font-semibold tracking-tight text-foreground">{titleWithoutMarketplace(change.title, change.marketplace)}</h2>
        <div className="mt-4 flex items-baseline gap-2 text-2xl font-semibold tabular-nums">
          <div className="space-y-1 text-lg">{item.kind === "fee" ? historicalPresentation(item.record).lines.map(line => <p key={line}>{line}</p>) : <p>Fee-rule change · no rate change</p>}</div>
        </div>
        <p className="mt-2 text-sm text-muted-foreground">Effective {historicalEffectiveDate(change)}</p>
        <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-medium">
          <a href={change.source_url} target="_blank" rel="noreferrer" className="inline-flex items-center text-primary hover:text-foreground">
            Official source <Link2 className="ml-1 h-4 w-4" />
          </a>
          <Link to={item.href} className="inline-flex items-center text-primary hover:text-foreground">
            See all changes <ArrowRight className="ml-1 h-4 w-4" />
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}

function Index() {
  const { data: coverage } = useSuspenseQuery(statsQuery);
  const { data: feeRecords } = useSuspenseQuery(feeRecordsQuery);
  const { data: feeChanges } = useSuspenseQuery(homeFeeChangesQuery);
  const { data: policyChanges } = useSuspenseQuery(homePolicyChangesQuery);
  const { data: archiveLinks } = useSuspenseQuery(archiveLinksQuery);
  const { data: monthlyVerifications } = useSuspenseQuery(monthlyVerificationsQuery);
  const quotedRecords = countRecordsWithQuote(feeRecords);
  const steps = verifySteps.map((step) =>
    step.title === "Verbatim quote" && quotedRecords < feeRecords.length
      ? { ...step, desc: `Supporting text is quoted word for word; quotes are being added to older records (${quotedRecords} of ${feeRecords.length} so far).` }
      : step,
  );
  const latestChange = recentChanges(feeChanges, policyChanges)[0];
  const stats = [
    { value: String(coverage.activeRecords), label: "Current fee records" },
    { value: String(coverage.historicalChanges), label: "Recorded fee changes" },
    { value: String(policyChanges.length), label: "Policy events" },
    { value: String(coverage.marketplaces), label: "Marketplaces" },
    { value: formatVerificationDate(latestVerificationDate(monthlyVerifications, coverage.lastUpdated)), label: "Latest fee verification" },
  ];
  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-border">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_50%_at_50%_0%,var(--color-primary-soft)_0%,transparent_70%)]"
        />
        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <div className="grid items-center gap-12 lg:grid-cols-[minmax(0,1fr)_380px]">
            <div className="max-w-3xl">
              <span className="inline-flex items-center gap-2 rounded-full border border-border bg-background px-3 py-1 text-xs font-medium text-muted-foreground">
                Independent research for U.S. marketplace sellers
              </span>
              <h1 className="mt-6 text-balance text-4xl font-semibold tracking-tight text-foreground sm:text-5xl">
                Understand what it really costs to sell online.
              </h1>
              <p className="mt-5 max-w-xl text-pretty text-lg text-muted-foreground">
                A free, source-linked reference of U.S. marketplace seller fees and fee changes, for sellers, small-business advisors and researchers.
              </p>
              <ul className="mt-6 flex flex-wrap gap-2" aria-label="Coverage">
                {marketplaces.map((m) => (
                  <li
                    key={m}
                    className="rounded-full border border-border bg-background px-3 py-1 text-xs font-medium text-muted-foreground"
                  >
                    {m}
                  </li>
                ))}
              </ul>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Button asChild size="lg">
                  <Link to="/rate-card">
                    Explore fee database <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
                <Button asChild variant="outline" size="lg">
                  <Link to="/calculator">Calculate selling costs</Link>
                </Button>
              </div>
              <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
                {trust.map((t) => (
                  <li key={t} className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-primary" />
                    {t}
                  </li>
                ))}
              </ul>
            </div>
            {latestChange && (
              <div className="hidden lg:block">
                <LatestChangeCard item={latestChange} />
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="border-b border-border bg-secondary/40">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-px overflow-hidden px-4 py-10 sm:grid-cols-3 sm:px-6 lg:grid-cols-5 lg:px-8">
          {stats.map((s) => (
            <div key={s.label} className="px-4 py-2 text-center sm:text-left">
              <div className="text-2xl font-semibold tabular-nums tracking-tight text-foreground sm:text-3xl">{s.value}</div>
              <div className="mt-1 text-sm text-muted-foreground">{s.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Value pillars */}
      <section className="border-b border-border bg-secondary/40">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-20 sm:px-6 lg:grid-cols-3 lg:px-8">
          {[
            { icon: Lock, title: "Independent by design", desc: "No ads, no lead selling, no paid placements." },
            { icon: FileText, title: "Documented source links", desc: "Fee and policy records include source links and date information where available." },
            { icon: Search, title: "Search and filter", desc: "Filter by marketplace or fee type, and open any record to see its conditions and source." },
          ].map((p) => (
            <div key={p.title}>
              <span className="grid h-10 w-10 place-items-center rounded-lg bg-background text-primary ring-1 ring-border">
                <p.icon className="h-5 w-5" />
              </span>
              <h3 className="mt-4 text-lg font-semibold text-foreground">{p.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{p.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Datasets */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <h2 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            Public research tools and datasets.
          </h2>
          <p className="mt-4 text-muted-foreground">
            Free to search. No sign-up. Every record shows where it came from.
          </p>
        </div>
        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {datasets.map((d) => (
            <Card key={d.title} className="group border-border transition-shadow hover:shadow-md">
              <CardContent className="flex h-full flex-col gap-4 p-6">
                <div className="flex items-center gap-3">
                  <span className="grid h-10 w-10 place-items-center rounded-lg bg-primary-soft text-primary">
                    <d.icon className="h-5 w-5" />
                  </span>
                  <h3 className="text-lg font-semibold text-foreground">{d.title}</h3>
                </div>
                <p className="text-sm text-muted-foreground">{d.desc}</p>
                <div className="mt-auto pt-2">
                  <Link
                    to={d.to}
                    className="inline-flex items-center text-sm font-medium text-primary transition-colors hover:text-foreground"
                  >
                    {d.cta} <ArrowRight className="ml-1 h-4 w-4" />
                  </Link>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
        <p className="mt-6 text-sm text-muted-foreground">
          Also:{" "}
          <Link to="/calculator" className="font-medium text-primary hover:underline">Selling Cost Calculator</Link>
          <span> · </span>
          <Link to="/policy-changes" className="font-medium text-primary hover:underline">Policy Archive</Link>
        </p>
      </section>

      {/* How we verify */}
      <section className="border-y border-border bg-secondary/40">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <h2 className="text-xl font-semibold tracking-tight text-foreground">How we verify</h2>
          <ol className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((step, i) => (
              <li key={step.title} className="min-w-0">
                <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-primary text-xs text-primary-foreground">{i + 1}</span>
                  {step.title}
                  {i < verifySteps.length - 1 && <ArrowRight className="hidden h-4 w-4 text-muted-foreground lg:block" aria-hidden />}
                </div>
                <p className="mt-2 text-sm text-muted-foreground">{step.desc}</p>
                {step.title === "Archived copy" && (
                  <p className="mt-2 text-sm"><ArchiveCoverageLink records={feeRecords} archiveLinks={archiveLinks} /></p>
                )}
                {step.title === "Dated check" && (
                  <p className="mt-2 text-sm font-medium text-foreground">Verified in the last 35 days: {coverage.recentlyVerifiedRecords} of {coverage.activeRecords} records</p>
                )}
              </li>
            ))}
          </ol>
          <p className="mt-6 text-sm">
            <Link to="/methodology" className="font-medium text-primary hover:underline">Methodology</Link>
            <span className="text-muted-foreground"> · </span>
            <Link to="/corrections" className="font-medium text-primary hover:underline">Corrections</Link>
          </p>
        </div>
      </section>

      {/* Sample fees */}
      <section className="mx-auto max-w-3xl px-4 py-20 sm:px-6 lg:px-8">
        <FeePreview records={feeRecords} />
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-border bg-foreground px-8 py-12 text-center text-background sm:px-12">
          <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Check a fee before you set a price.
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-base opacity-80">
            Search the fee database or browse documented policy changes — no signup required.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button asChild size="lg" variant="secondary">
              <Link to="/rate-card">Open fee database</Link>
            </Button>
            <Button asChild size="lg" variant="ghost" className="text-background hover:bg-background/10 hover:text-background">
              <Link to="/about">Read our mission</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Version history */}
      <section className="border-t border-border">
        <div className="mx-auto max-w-4xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-lg bg-primary-soft text-primary">
              <History className="h-5 w-5" />
            </span>
            <h2 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
              Version history
            </h2>
          </div>
          <p className="mt-4 max-w-2xl text-muted-foreground">
            Selected milestones documenting the development of Seller Transparency Hub. Dates and descriptions are limited to events supported by available project records.
          </p>
          <ol className="mt-10 space-y-8 border-l border-border pl-6">
            {changelog.map((v) => (
              <li key={v.slug} className="relative">
                <span className="absolute -left-[31px] top-1.5 h-3 w-3 rounded-full bg-primary ring-4 ring-background" />
                <div className="text-sm font-medium text-muted-foreground">{v.date}</div>
                <div className="mt-1 text-foreground font-medium">{v.title}</div>
                {v.date !== "November 2026" && <p className="mt-1 text-sm text-muted-foreground">{v.summary}</p>}
                <Link
                  to="/changelog/$slug"
                  params={{ slug: v.slug }}
                  className="mt-2 inline-flex items-center text-sm font-medium text-primary hover:text-foreground"
                >
                  Read milestone summary <ArrowRight className="ml-1 h-4 w-4" />
                </Link>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </>
  );
}

