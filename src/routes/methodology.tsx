import { shareImageMeta } from "@/lib/share-metadata";
import { createFileRoute, Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { PublicationMeta } from "@/components/publication-meta";
import { Card, CardContent } from "@/components/ui/card";
import { Database, ClipboardList, FileText, Archive } from "lucide-react";
import { MethodologyTechnicalReference } from "@/components/methodology-data-model";

export const Route = createFileRoute("/methodology")({
  head: () => ({
    meta: [
      ...shareImageMeta,
      { title: "Methodology — Seller Transparency Hub" },
      { name: "description", content: "How Seller Transparency Hub sources, reviews, dates, and qualifies marketplace fee and policy information, and the limits of its coverage." },
      { property: "og:title", content: "Methodology — Seller Transparency Hub" },
      { property: "og:description", content: "Source standards, verification and date practices, and coverage limitations behind Seller Transparency Hub's curated marketplace fee research." },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: MethodologyPage,
});

const sources = [
  { icon: FileText, label: "Dated official marketplace announcements" },
  { icon: ClipboardList, label: "Official fee schedules" },
  { icon: Database, label: "Official seller help, policy, and program documentation" },
  { icon: Archive, label: "Archived copies of official marketplace pages (for historical research)" },
];

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card className="border-border">
      <CardContent className="space-y-3 p-6 text-sm leading-relaxed text-muted-foreground">
        <h2 className="text-base font-semibold text-foreground">{title}</h2>
        {children}
      </CardContent>
    </Card>
  );
}

function Bullets({ items }: { items: ReactNode[] }) {
  return (
    <ul className="ml-5 list-disc space-y-1">
      {items.map((item, i) => (
        <li key={i}>{item}</li>
      ))}
    </ul>
  );
}

const linkClass = "text-primary hover:underline";

function MethodologyPage() {
  return (
    <>
      <PageHeader
        eyebrow="Research methodology"
        title="Methodology"
        description="How marketplace fee and policy information is sourced, reviewed, dated, and qualified, and where its limits are."
      />
      <section className="mx-auto max-w-3xl space-y-6 px-4 py-12 sm:px-6">
        <PublicationMeta published="June 2026" updated="November 2026" />
        <Section title="What we track">
          <p>
            Seller Transparency Hub collects and reviews publicly available fee and policy information from major e-commerce marketplaces. Research is carried out manually. Records are reviewed and updated as research is conducted and source documentation is re-evaluated. There is no automated or real-time monitoring of marketplace pages, and no fixed review schedule.
          </p>
          <Bullets
            items={[
              <><span className="font-medium text-foreground">Current fee records</span> (<Link to="/rate-card" className={linkClass}>Fee Database</Link>): current marketplace fees reviewed against identified source documentation, with their scope, conditions and verification status.</>,
              <><span className="font-medium text-foreground">Historical fee changes</span> (<Link to="/fees" className={linkClass}>Fee Change Feed</Link>): documented transitions where the evidence supports the previous value, the new value, the timing, and who was affected.</>,
              <><span className="font-medium text-foreground">Policy events</span> (<Link to="/policy-changes" className={linkClass}>Policy Archive</Link>): selected marketplace policy developments supported by their own sources, scope and timing evidence.</>,
            ]}
          />
          <p>Coverage currently spans marketplaces and selling platforms: Amazon, eBay, Walmart Marketplace, Etsy, and Shopify. All three collections are curated and non-exhaustive.</p>
        </Section>

        <Section title="What this project does">
          <p>
            This project keeps related record structures across five marketplaces, links each record to its own sources, and keeps selected fee and policy changes as dated history with stated date precision. Its calculator is maintained separately from these records.
          </p>
        </Section>

        <Card id="source-standards" className="scroll-mt-24 border-border">
          <CardContent className="space-y-4 p-6">
            <h2 className="text-base font-semibold text-foreground">Source standards</h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Marketplace fee and policy facts are based mainly on documentation published by the marketplaces themselves. Preferred sources, in order:
            </p>
            <ul className="space-y-3">
              {sources.map((s) => (
                <li key={s.label} className="flex items-center gap-3 text-sm text-muted-foreground">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                    <s.icon className="h-4 w-4" />
                  </span>
                  {s.label}
                </li>
              ))}
            </ul>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Different source types support different claims. Not every source is an announcement, and records are labeled by the kind of evidence behind them. Third-party summaries, forums, and search snippets are not used as the sole basis for material facts.
            </p>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Public source pages are checked automatically each week where the site allows automated checks. Pages that require a login or block automated access are reviewed manually at least once a month. Each change is reviewed by the maintainer before any record is updated, and a dated copy of each source page is kept as evidence.
            </p>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Every record links to at least one official marketplace source. Since November 2026, new fee records also include a short quote and the section of the source page it comes from. Older records are being reviewed and updated to the same standard.
            </p>
          </CardContent>
        </Card>

        <Section title="Current fee verification">
          <p>
            Each current fee record lists its source and the date it was last reviewed against the marketplace's own current documentation. Verification applies to the value and scope as written in the record. It does not establish when that value first took effect.
          </p>
          <Bullets items={[
            <><strong>Verified current value:</strong> the current value and recorded applicability have been reviewed against the marketplace's own documentation.</>,
            <><strong>Partially verified:</strong> the main figure is confirmed in the marketplace's own source, but at least one stated condition, tier or scope element is not. The record's notes must say which part is unconfirmed.</>,
            <><strong>Verification pending:</strong> the main figure is withheld while verification remains unresolved; readers are directed to the source.</>,
          ]} />
        </Section>

        <Section title="Dates and verification">
          <p>
            Each date has its own meaning: the effective date is when a rule took effect; the announcement date is when the marketplace published the change; the review date is when its evidence was successfully checked. Record creation and edit dates describe our records, not marketplace timing. Effective dates are never inferred from page access dates, page update timestamps, current pricing pages, or database modification dates. Historical events record dates to the precision the evidence supports: an exact day, a month, a year, or unknown. Current fee records whose start date is not established show no effective date.
          </p>
        </Section>

        <Section title="Conditional and tiered fees">
          <p>
            Many marketplace fees depend on conditions such as marketplace, seller plan, category, item price or price band, fulfillment method, product size and weight, storage duration, season, geography, advertising attribution, or seller eligibility. Conditional fees are not turned into misleading universal flat rates. Instead, records may show tiers explicitly, attach conditions, limit their stated scope, or be removed from public view if a single value would oversimplify the fee. The Fee Database does not calculate every possible seller cost.
          </p>
        </Section>

        <Section title="Historical fee changes and policy events">
          <p>
            Historical research needs stronger evidence about timing than current-value research does. Suitable evidence includes dated official announcements, archived official pages, dated marketplace documentation, and official historical notices.
          </p>
        </Section>

        <Section title="Calculator method">
          <p>
            The <Link to="/calculator" className={linkClass}>Calculator</Link> is an educational estimation tool. It uses supported fee logic and states its assumptions. Its rates are maintained separately and are not generated automatically from every Fee Database record. It is not a quote, a billing statement, or a full invoice simulator, and it may not include every seller-specific charge. When the inputs or evidence aren't enough to estimate a complex component, such as some fulfillment or storage fees, it shows "Not estimated" rather than making up a figure.
          </p>
        </Section>

        <Section title="Account health checker">
          <p>
            The <Link to="/health-check" className={linkClass}>Account Health Checker</Link> is an educational self-check. Its score uses six inputs, with the weights and thresholds shown on the tool page. The weights are this site's own, not a marketplace's. Three metrics link to Amazon's published targets. It does not predict enforcement.
          </p>
        </Section>

        <Section title="Quarterly reports">
          <p>
            Quarterly reports are research publications about specific periods. The methodology has developed over time, so earlier reports were not all produced with today's practices. The <Link to="/reports/q2-2026" className={linkClass}>Q2 2026 report</Link> remains a historical publication, with later source-review notes labeled separately. The <Link to="/reports/q3-2026" className={linkClass}>Q3 2026 report</Link> uses claim-level citations.
          </p>
        </Section>

        <Section title="Corrections">
          <p>
            Public records may be updated when the marketplace's own documentation changes, better historical evidence becomes available, a scope was overgeneralized, a fee was oversimplified, a source no longer supports what was published, or an error is found. Accuracy comes before record counts. Research-integrity reviews may correct a record, narrow its scope, improve its sourcing, or remove an unsupported historical claim from public view. A historical record removed from public view means the available evidence was not strong enough to keep publishing the original claim as established fact. It does not necessarily mean the event never happened.
          </p>
          <p>
            To report an error, email{" "}
            <a href="mailto:research@sellertransparency.com" className={linkClass}>
              research@sellertransparency.com
            </a>{" "}
            with the record, what's wrong and a link to the source.
          </p>
          <p>
            Past data corrections and rejected claims are listed on the{" "}
            <Link to="/corrections" className={linkClass}>Corrections</Link> page.
          </p>
          <p>
            To cite the data or download it as CSV, see{" "}
            <Link to="/cite" className={linkClass}>Cite &amp; download</Link>.
          </p>
        </Section>

        <Section title="Coverage and limitations">
          <p>
            Coverage does not aim to capture every fee, category, seller plan, geographic market, historical change, or policy event. The main focus is information relevant to U.S. sellers. Some records cover other marketplace regions, such as an eBay UK policy event, and are labeled with that geographic scope rather than presented as U.S. events.
          </p>
          <Bullets
            items={[
              "Marketplace documentation changes, and historical pages may become unavailable.",
              "Current pages may not establish historical timing.",
              "A missing record doesn't mean there was no fee or that nothing changed.",
              "Fees can depend on seller, product, and geographic conditions.",
              "Complex fulfillment and storage pricing may need inputs that a simplified database doesn't capture.",
              "Terminology differs across marketplaces.",
              "Source availability and the quality of historical evidence vary.",
            ]}
          />
          <div className="rounded-md bg-muted/50 p-4">
            <p className="font-medium text-foreground">What Seller Transparency Hub does not claim</p>
            <Bullets
              items={[
                "Exhaustive marketplace coverage",
                "Real-time monitoring or automatic detection of marketplace changes",
                "Guaranteed seller-specific cost calculations",
                "Perfect reproducibility for records whose original evidence is no longer available",
              ]}
            />
          </div>
        </Section>

        <Section title="Independence">
          <p>Seller Transparency Hub is independently maintained and is not affiliated with or endorsed by the marketplaces it covers.</p>
        </Section>

        <MethodologyTechnicalReference />

        <p className="pt-2 text-center text-xs text-muted-foreground">
          Methodology last reviewed October 2026. Corrections are welcome. Current fee records list their source documentation.
        </p>
      </section>
    </>
  );
}
