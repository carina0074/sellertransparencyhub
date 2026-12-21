import { shareImageMeta } from "@/lib/share-metadata";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { trackEvent } from "@/lib/analytics";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { Search, ExternalLink } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { QuickFeedback } from "@/components/quick-feedback";
import { isValueMomentClick, recordFromClick, type ValueRecord } from "@/lib/quick-feedback";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { getFeeChanges } from "@/lib/fees.functions";
import { announcementDateLabel, sortFeeEvents } from "@/lib/fee-presentation";
import { historicalPresentation, historicalEffectiveDate, historicalEvidenceSchema } from "@/lib/historical-fee-formatting";
import { formatVerificationDate } from "@/lib/coverage-statistics";
import { archiveLinksQuery } from "@/lib/archive-links";
import { ArchiveCopyLink } from "@/components/archive-copy-link";
import { CiteRecordButton } from "@/components/cite-record-button";
import { DatasetDownloadButton } from "@/components/dataset-download-button";

const feeChangesQuery = queryOptions({
  queryKey: ["fee-changes"],
  queryFn: () => getFeeChanges(),
});

export const Route = createFileRoute("/fees")({
  validateSearch: (search: Record<string, unknown>): { record?: string } =>
    typeof search["record"] === "string" ? { record: search["record"] } : {},
  head: () => ({
    meta: [
      ...shareImageMeta,
      { title: "Seller Fee Change Feed — Recorded Marketplace Fee Changes" },
      { name: "description", content: "A manually maintained collection of documented historical marketplace fee changes with first-party evidence, applicability and effective-date precision." },
      { property: "og:title", content: "Seller Fee Change Feed" },
      { property: "og:url", content: "https://sellertransparency.com/fees" },
      { property: "og:description", content: "Documented historical marketplace fee changes with first-party evidence and clearly stated effective-date precision; not exhaustive marketplace coverage." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: "https://sellertransparency.com/fees" }],
  }),
  loader: ({ context }) => Promise.all([
    context.queryClient.ensureQueryData(feeChangesQuery),
    context.queryClient.ensureQueryData(archiveLinksQuery),
  ]),
  errorComponent: ({ error }: { error: any; reset: () => void }) => (
    <p className="mx-auto max-w-2xl p-12 text-center text-sm text-destructive" role="alert">
      Couldn't load the change feed: {error.message}
    </p>
  ),
  notFoundComponent: () => <p className="p-12 text-center">Not found.</p>,
  component: FeesPage,
});

function FeesPage() {
  useEffect(() => { trackEvent("dataset_page_viewed", { dataset: "fee_change_feed" }); }, []);
  const { data: changes } = useSuspenseQuery(feeChangesQuery);
  const selectedRecord = Route.useSearch().record;
  useEffect(() => {
    if (!selectedRecord) return;
    const el = Array.from(document.querySelectorAll<HTMLElement>("[data-record-id]")).find(e => e.dataset["recordId"] === selectedRecord);
    if (!el) return;
    el.querySelectorAll("details").forEach(d => { d.open = true; });
    el.scrollIntoView({ block: "center" });
  }, [selectedRecord, changes]);

  const marketplaces = ["Amazon", "eBay", "Walmart", "Etsy", "Shopify"];
  const feeTypes = useMemo(
    () => Array.from(new Set(changes.map((c) => c.fee_type))).sort(),
    [changes],
  );

  const [q, setQ] = useState("");
  const [marketplace, setMarketplace] = useState<string>("all");
  const [feeType, setFeeType] = useState<string>("all");
  const [valueMoment, setValueMoment] = useState(false);
  const [record, setRecord] = useState<ValueRecord | null>(null);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return sortFeeEvents(changes).filter((c) => {
      if (marketplace !== "all" && c.marketplace !== marketplace) return false;
      if (feeType !== "all" && c.fee_type !== feeType) return false;
      if (!needle) return true;
      return [c.title, c.category, c.fee_type, c.summary ?? ""]
        .join(" ")
        .toLowerCase()
        .includes(needle);
    });
  }, [changes, q, marketplace, feeType]);

  return (
    <div onClickCapture={(e) => { if (isValueMomentClick(e.target)) { setValueMoment(true); setRecord(recordFromClick(e.target)); } }}>
      <PageHeader
        eyebrow="Fee change feed"
        title="Seller Fee Change Feed"
        description="A manually maintained, evidence-backed collection of documented marketplace fee-change events, not an exhaustive history of every marketplace change."
      />
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-3 sm:grid-cols-[1fr_180px_200px]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={q} onChange={(e) => setQ(e.target.value)}
              placeholder="Search fee changes…" className="pl-9" />
          </div>
          <Select value={marketplace} onValueChange={(v) => { setMarketplace(v); setValueMoment(true); }}>
            <SelectTrigger><SelectValue placeholder="Marketplace" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All</SelectItem>
              {marketplaces.map((m) => <SelectItem key={m} value={m}>{m}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={feeType} onValueChange={(v) => { setFeeType(v); setValueMoment(true); }}>
            <SelectTrigger><SelectValue placeholder="Fee type" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All fee types</SelectItem>
              {feeTypes.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>

        <p className="mt-4 text-sm text-muted-foreground">{filtered.length} recorded {filtered.length === 1 ? "change" : "changes"} across {new Set(filtered.map(c => c.marketplace)).size} {new Set(filtered.map(c => c.marketplace)).size === 1 ? "marketplace" : "marketplaces"}</p>
        <div className="mt-3 flex flex-wrap items-center gap-3 text-xs"><DatasetDownloadButton dataset="fee_change_feed" /></div>

        <div className="mt-8 grid gap-4 md:grid-cols-2">
          {filtered.map((c) => {
            const parsedEvidence = historicalEvidenceSchema.safeParse(c.evidence_details);
            const evidence = parsedEvidence.success ? parsedEvidence.data : null;
            const presentation = historicalPresentation(c);
            return (
              <Card key={c.id} data-record-id={c.id} data-record-type="fee_change" className="border-border transition-shadow hover:shadow-md">
                <CardContent className="p-6">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                        <Badge variant="secondary" className="rounded-full">{c.marketplace}</Badge>
                        <Badge variant="outline" className="rounded-full">{c.fee_type}</Badge>
                        <span className="tabular-nums">
                          Effective: {historicalEffectiveDate(c)}
                        </span>
                        <span className="tabular-nums">Announced: {announcementDateLabel(c.announcement_date)}</span>
                      </div>
                      <h3 className="mt-2 text-base font-semibold text-foreground">{c.title}</h3>
                      <p className="mt-0.5 text-xs text-muted-foreground">{c.category}</p>
                    </div>
                    {/* Impact badges hidden until a written impact rule exists in the Methodology. */}
                  </div>
                  <div className="mt-4 space-y-1 text-base font-semibold tabular-nums">
                    {presentation.lines.map(line => <p key={line}>{line}</p>)}
                  </div>
                  {c.summary && (
                    <p className="mt-3 text-sm text-muted-foreground">{c.summary}</p>
                  )}
                  {evidence && <details className="mt-3 text-xs leading-relaxed text-muted-foreground">
                    <summary className="cursor-pointer font-medium text-primary">Historical evidence &amp; applicability</summary>
                    <div className="mt-2 space-y-2">
                      <p><strong>Scope:</strong> {evidence.scope}</p>
                      {evidence.conditions.map((condition) => <p key={condition}>{condition}</p>)}
                      {evidence.references.map((reference, index) => <div key={`${reference.url}-${index}`}>
                        <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1">
                          <a href={reference.url} target="_blank" rel="noreferrer" onClick={() => trackEvent("source_clicked", { dataset: "fee_change_feed", marketplace: c.marketplace })} className="text-primary hover:underline">{reference.title} <ExternalLink className="inline h-3 w-3" /></a>
                          <ArchiveCopyLink url={reference.url} />
                        </span>
                        <blockquote className="mt-1 border-l-2 border-border pl-2">{reference.quote}</blockquote>
                      </div>)}
                      {evidence.reviewer && <p>Reviewer: {evidence.reviewer}</p>}
                    </div>
                  </details>}
                  <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1">{evidence && <p className="text-xs text-muted-foreground">Last checked: {formatVerificationDate(evidence.reviewed_on)}</p>}<CiteRecordButton dataset="fee_change_feed" id={c.id} title={c.title} lastChecked={evidence?.reviewed_on ?? null} /></div>
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3 text-xs">
                    <span className="inline-flex flex-wrap items-center gap-x-3 gap-y-1">
                      <a
                        href={c.source_url} target="_blank" rel="noreferrer"
                        onClick={() => trackEvent("source_clicked", { dataset: "fee_change_feed", marketplace: c.marketplace })}
                        className="inline-flex items-center gap-1 text-primary hover:underline"
                      >
                        {c.source_title} <ExternalLink className="h-3 w-3" />
                      </a>
                      <ArchiveCopyLink url={c.source_url} />
                    </span>
                    <span className="font-medium text-foreground tabular-nums">
                      {presentation.label.includes("%") ? `${presentation.label} change` : presentation.label}
                    </span>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {filtered.length === 0 && (
          <p className="mt-12 text-center text-sm text-muted-foreground">No fee changes match your filters.</p>
        )}

        <QuickFeedback resourceType="fee_change_feed" resourcePath="/fees" active={valueMoment} recordId={record?.id} recordType={record?.type} />

      </section>
    </div>
  );
}
