import { shareImageMeta } from "@/lib/share-metadata";
import { createFileRoute, Link } from "@tanstack/react-router";
import { PageHeader } from "@/components/layout/PageHeader";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      ...shareImageMeta,
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "About the Seller Transparency Hub Research Project" },
      { name: "description", content: "An independent, source-linked research project tracking marketplace seller fees, fee changes and policy events for U.S. small-business sellers and their advisors." },
      { property: "og:title", content: "About the Seller Transparency Hub Research Project" },
      { property: "og:description", content: "How this independent research project tracks and verifies marketplace fee information, who maintains it, and the limits of its coverage." },
    ],
  }),
  component: AboutPage,
});

function AboutPage() {
  return (
    <>
      <PageHeader
        eyebrow="About the research project"
        title="Independent research on marketplace seller fees."
        description="Seller Transparency Hub tracks current marketplace fees, documented fee changes and policy events for U.S. small-business sellers and the advisors who support them."
      />
      <section className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="space-y-10">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight text-foreground">What this project tracks</h2>
            <p className="mt-3 leading-relaxed text-muted-foreground">
              The project maintains a searchable Fee Database, a Fee Change Feed and a Policy Archive. It also publishes source-linked guides and quarterly research reports. The records describe fee values, conditions, scope and dates where the available evidence supports them.
            </p>
            <p className="mt-3 leading-relaxed text-muted-foreground">
              Coverage is curated, not exhaustive. A missing record does not mean that a fee or policy change does not exist.
            </p>
          </div>

          <div>
            <h2 className="text-2xl font-semibold tracking-tight text-foreground">How records are verified</h2>
            <p className="mt-3 leading-relaxed text-muted-foreground">
              Records are checked against official marketplace sources. Each record includes an official source link and a verification date. Where an archive capture is available, the public record also links to the archived copy.
            </p>
            <p className="mt-3 leading-relaxed text-muted-foreground">
              The <Link to="/methodology" className="text-primary hover:underline">Methodology</Link> explains the source standards, date meanings and verification labels. Documented corrections and rejected claims are listed on the <Link to="/corrections" className="text-primary hover:underline">Corrections</Link> page.
            </p>
          </div>

          <div>
            <h2 className="text-2xl font-semibold tracking-tight text-foreground">Who maintains this</h2>
            <p className="mt-3 leading-relaxed text-muted-foreground">
              Seller Transparency Hub is created and maintained by Chuhan Qu, a UX designer based in New Jersey. She designs the data model, collects and verifies every fee record against official marketplace sources, archives sources on the Wayback Machine, and writes the guides and quarterly reports.
            </p>
            <p className="mt-3 leading-relaxed text-muted-foreground">
              Contact: <a href="mailto:research@sellertransparency.com" className="text-primary hover:underline">research@sellertransparency.com</a>
            </p>
          </div>

          <div>
            <h2 className="text-2xl font-semibold tracking-tight text-foreground">Independence and limits</h2>
            <p className="mt-3 leading-relaxed text-muted-foreground">
              Seller Transparency Hub is independent and is not affiliated with or endorsed by any marketplace. It is self-funded by its maintainer, with no advertising, sponsorships or affiliate revenue.
            </p>
            <p className="mt-3 leading-relaxed text-muted-foreground">
              The research and tools are free to use. They provide general information, not financial, tax or accounting advice. Marketplace fees and policies change, so sellers should confirm details with each marketplace.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
