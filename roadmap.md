# Roadmap

- [x] Verify approved legacy 301 redirects: /resources → /guides; /insights and /impact-reports → /reports; /changelog/may-2026 → /changelog; preserve the other four routes and unknown-entry 404 behavior; HTTP and browser checks passed.
- [x] Verify exact Fee Database title and canonical on /rate-card while preserving /fees title, and qualified Q2 description (124 characters); raw HTML/browser checks and all 299 tests passed, with no fee data or page-content changes and no publication.
- [x] Verify homepage/Q2 metadata and single self-referencing canonical URLs on /, /fees and /reports/q2-2026 in raw HTML and the running preview; preserve Google verification, page content and fee data.

- [x] Confirm existing Eastern dates, Etsy correction/history, blocked-link labels, JSON history toggle and About maintainer content without modifying records.
- [x] Add live 35-day verification coverage to homepage and For advisors (10 of 46 at review), plus sitewide and report/guide author metadata.
- [x] Test date boundaries, coverage pagination, all five report/guide author tags, desktop/mobile counts and signed-in date/history preview; 290 tests pass, no fee writes and no publication.

- [x] Add privacy-friendly daily CSV-download and public-data-API counters from December 13, 2026 (America/New_York), with no backfill, IP addresses, user-agent storage or request logs.
- [x] Exclude recognizable bots and automated/data-center clients where possible; report excluded totals separately.
- [x] Add an admin Usage tab with daily/monthly totals, CSV export, access checks, tests and signed-in preview verification; preserve existing dataset analytics.

- [x] Audit calculator outputs against live Fee Database values for every marketplace and fee type it uses; 21 tests/230 comparisons found no mismatches, intentional exclusions remain explicit, full 268-test suite passes, and no formulas or fee values changed.

- [x] Summarize changed JSON keys in admin edit history, with full old/new values behind a toggle and no history writes; nested Etsy evidence diff and toggle verified in preview.
- [x] Use America/New_York for explicit verification, edit-history, monthly-verification and snapshot dates; corrected only Etsy Currency conversion fee to December 13 with one normal last_verified history entry and value unchanged at 0.025.
- [x] Classify HTTP 403/429 as amber manual-review blocks with a separate count; live preview found five blocked and zero source errors, while 404/410/5xx/network failures remain errors; 247 tests passed.

- [x] Add an admin Archived source URL field backed by the existing evidence-capture archive links, restricted to web.archive.org, archive.ph and archive.today.
- [x] Keep Mark as verified today separate from saving and place it beside Save record at the bottom; desktop/mobile checks and 238 tests passed without submitting either action or changing database hashes.

- [x] Add an admin Data quality tab with live missing-archive, missing-quote, and over-35-day counts (22, 34 and 36 respectively on December 14).
- [x] Add manual, admin-only HTTP checks for every primary official source and held archive URL, with statuses and no record writes; live run checked 20 unique URLs and found five official-source HTTP 403 records.
- [x] Link each flagged row to an admin edit view showing existing field-level old/new history; ordinary saves omit verification dates and a separate “Mark as verified today” action is provided.
- [x] Verify desktop/mobile, signed-out protection, unchanged fee data/history during checks, 235 tests and build without publishing or clicking save/verification actions.

- [x] Add live main-source-only archive coverage (24 of 46 at implementation time) to the homepage and advisor page, linked to Methodology archiving guidance.
- [x] Add an empty database-backed Monthly verification Changelog log and admin entry form, without creating an entry.
- [x] Use the latest Monthly verification completion date on the homepage, falling back to record verification dates; verify 226 tests, admin form access and desktop/mobile preview without publishing or submitting an entry.

- [x] Rewrite About as a research-project page with Chuhan Qu's maintainer statement, contact, audience, verification and limits.
- [x] Add report/guide/Methodology bylines using supported month-level dates: Q2 June/November; Q3 and Methodology June/November; guides November/November.
- [x] Replace the footer copyright and show each November homepage milestone description once.
- [x] Build /for-advisors with live homepage counts, advisor resources, feedback contact and navigation/footer/sitemap links.
- [x] Generate and validate a plain black-and-white, one-page advisor PDF handout with required text and no images.
- [x] Verify desktop/mobile navigation, live counts (46/8/5 matching homepage), handout download, metadata, tests and preview build without publishing or changing fee/calculator data.
- [x] Add an optional follow-up email to quick feedback without changing analytics or newsletter behavior.
- [x] Verify all six bylined pages, About/footer/homepage, real feedback save/delete and the full test suite; no publish or fee/calculator data changes.

- [x] Merge only the Etsy Listing/Transaction conditions, preserving distinct facts, values and quotes; mark Shop set-up partially verified with the approved note.
- [x] Validate the correction against evidence rules; 203 tests pass, all three saved records read back in preview, unchanged values/quotes hashes and five field edits logged; deliver conditions-only before/after and diff without publishing.

- [x] Import seven approved Etsy/Shopify current records and three scoped updates; 46 current records, exact quotes, unknown timing and all 39 existing amounts preserved. Four Shopify captures succeeded; five Etsy captures flagged for manual capture; two additional Basic reference captures remain queued.
- [x] Test nullable source-unspecified amounts, starting prices and plan-based rates; 202 tests pass and desktop/mobile/API read-back verified. Deliver preview and diff without publishing.

- [x] Import verified A13 labeled announced-average reductions and A06 fee-rule scope expansion with exact quotes/dates; reused the existing Nov 6 archive. All 39 current-fee rows and 45 edit-log entries unchanged.
- [x] 189 tests pass; eight fee events/four policy events and both exact quotes verified through public API and desktop/mobile preview. January 2026 events remain first; deliver diff without publishing.

- [x] Add Subtitle and Promoted Listings General guides with live evidence, FAQ, archive links, record backlinks, index, sitemap, analytics and short changelog entry.
- [x] Test both guides and record round-trips on desktop/mobile; 183 tests pass, all seven quotes match live records, FAQ and archive links checked; share previews and diff without publishing or changing research data.

- [x] Add the eBay US-address international-fee guide and index with live record evidence, navigation, record backlink, FAQ, sitemap, GA4 and short changelog entry.
- [x] Verify 175 tests and desktop/mobile evidence, archive, FAQ, sitemap and record round-trip; deliver preview and diff without publishing or editing research records.

- [x] Import E04 eBay US fee-rule policy with four verbatim quotes and exact dates; both Wayback captures stored privately (local snapshots flagged for manual review), fee amounts unchanged.
- [x] Update only international-fee review dates (reviewer already maintainer); mobile feedback in-flow after details with session dismissal and unchanged GA events.
- [x] 174 tests pass; desktop/390px preview and recent ordering verified, diff/screenshots delivered without publishing. Shared database data updates are live; page changes remain in preview.

- [x] Verify the eBay international-fee quote without changing value, conditions, scope or dates; add the approved Subtitle threshold record with exact quotes.
- [x] All 169 tests pass; 39 current records / 38 category labels, expanded desktop/mobile preview and diff verified without publishing. New captures flagged manual-only; existing Nov 2 archive remains available.

- [x] Import approved A09 Amazon US announced-average increase with exact quotes and private internal note; Wayback capture queued on save, no current-fee edits.
- [x] Validate seven events and homepage Jan 15, 2026 selection; 165 tests pass, desktop/mobile preview and diff delivered without publishing.

- [x] Add optional public corroborating fee sources, capture-on-save, dated archive links and recent changes; preserve all fee values.
- [x] Refine fee timing/cohort/review labels, fixed marketplace filter and count; remove public editorial commentary while retaining quotes/history.
- [x] Check badge setting (hide request declined; unchanged), run 162 tests and desktop/mobile preview, deliver diff without publishing.

- [x] Import three approved Amazon US historical events with exact quotes, independent pricing structures and capture-on-save; preserve current values.
- [x] Show low-inventory original start separately from current-rate timing; verify six-event count and homepage ordering.
- [x] Run tests, verify preview/API and provide before/after diff without publishing; two capture requests succeeded, apparel request timed out but shares the same successfully archived source URL.

- [x] After publication, run one-time Wayback backfill for existing fee records, fee changes and policy events: 22 distinct source/reference URLs, 8 successful captures, 3 failed attempts, 11 skipped (6 held captures, 5 login-only Seller Central). Stored 31 record-linked private evidence rows; browser read-back verified. All research rows identical before/after and fee edit log unchanged at 40. Failures: Walmart WFS timeout, eBay Store fees CAPTCHA, Etsy Fees & Payments HTTP 520.

- [x] Apply next-batch Fee Database, calculator, score explanation, reports, Policy Archive and changelog-index presentation fixes; keep storage values and October entry unchanged pending review.
- [x] Verify newsletter blocks, add domain-hosted share image metadata on public pages, and add shared plain-language export dictionary meanings.
- [x] Deliver storage evidence and October changelog draft, exact file/line change list, tests and preview checks without publishing.

- [x] Restore readable methodology explanations and move field details to a bottom Technical reference; preserve hidden TODO sections.
- [x] Enforce prospective current-fee evidence standards without changing existing records; list missing quotes/headings for review.
- [x] Store the unchanged unreleased 0.0.0 snapshot in research-exports/0.0.0-sample/; validate tests, preview and build without publishing.

- [x] Add evidence-qualified methodology sections from uploaded draft; preserve existing sections and document duplicate removals/mismatches.
- [x] Verify public fee-change endpoint; add evidence-based explicit regions to all three collections without altering fee facts.
- [x] Build private, single-snapshot CSV/JSON exporter with version/timestamp and schema dictionary; deliver sample without public downloads.
- [x] Validate regions, snapshot consistency, methodology/endpoint, tests and build; do not publish.

- [x] Apply only approved homepage, health-check and footer wording after confirming fee-type coverage.
- [x] Preserve original Q2 PDF; show notice beside report download and replace automatic redirect with manual download.
- [x] Export full hidden-page text, including database-backed reports, and available addition/hiding history; report Q3 code dates separately from unavailable deployment evidence without editing its entry.
- [x] Verify requested pages, unchanged hidden routes/PDF, tests and build; report exact files and lines without publishing.

- [x] List sitewide claim occurrences before any public-text changes; confirm calculator marketplace list and newsletter flow.
- [x] Remove homepage edit-date placeholder; add prospective fee timestamps and append-only field history without backfill.
- [x] Remove obsolete root social-image metadata; no eligible existing same-page image was found.
- [x] Set a domain-hosted replacement share image — user approved creation in the next-batch brief; production image awaits publishing.
- [x] Validate history rules, unchanged records, all tests, build and homepage/calculator preview; report badge steps without publishing.

- [x] Replace calculator result analytics only, classify model coverage, and preserve first-interaction behavior.
- [x] Run full tests and preview build validation; 106 tests and browser regressions passed, automatic build OK, unchanged calculator results verified, no publishing.

- [x] Diagnose production Policy Archive against canonical data without research/data changes; production page and public API already match the single canonical event, so no policy fix required.
- [x] Align only Privacy newsletter-purpose wording, run existing tests and preview validation; 97 tests passed, automatic build OK, no publishing.

- [x] Preserve every original policy record and verify claims, timing, scope and taxonomy against first-party evidence.
- [x] Remediate policy records only and present evidence/date precision without unsupported coverage claims.
- [x] Independently re-check retained policies, validate filters/UI/tests and excluded datasets, and deliver before/after remediation report without publishing.

- [x] Preserve all original historical fee-change rows and independently audit each transition/date with first-party historical evidence.
- [x] Correct supported historical events, represent genuine date precision and retire unverifiable claims with a complete audit trail; link only defensible same-concept current records.
- [x] Validate historical page/API, filters, zero-baseline behavior and excluded data; deliver master before/after report and final counts.

- [x] Verify fresh first-party evidence for every current fee; correct supported structures and label inaccessible sources without inventing dates.
- [x] Apply current-fee schema/data remediation and necessary Fee Database presentation; reconcile only supported calculator contradictions.
- [x] Run regression/UI/data-integrity checks and final read-only re-audit; deliver per-record evidence report and scope confirmation.

- [x] Credibility cleanup: fee-feed/policy/history/shared capability wording only; hide local-only fee alerts; preserve all rows, counts, dates, calculator, feedback and Q3 content.
- [x] Verify zero-baseline display regression, tests, preview checks and unchanged public data; report exact wording and files without publishing.

- [x] Update Marketplace Fee Database header metrics and October 2026 date.
- [x] Apply approved Etsy-only fraction normalization and structured fee details.
- [x] Verify formatting tests, Etsy page, preserved records and history.
- [x] Apply approved Phase 1 database-derived coverage totals and wording only.
- [x] Test full-table counting and verify current totals on the three pages.
- [x] Report changed files, displays, tests, and remaining out-of-scope claims.
- [x] Phase 2A read-only evidence reconciliation matrix (awaiting approval; no changes made).
- [x] Phase 2B Batch 1: approved eBay current-fee corrections (8 records, 2026-10-24). Batches 2–4 await approval.
- [x] Phase 2C: fee conditions/scope display on Fee Database (presentation only, 2026-10-24).
- [x] Phase 2D: confirmed Amazon/Shopify/Walmart current-data corrections (4 records, 2026-10-24). Historical-event review awaits approval.
- [x] Phase 2E: read-only calculator ↔ Fee Database reconciliation audit (report in Files, 2026-10-24). Calculator fixes await approval.
- [x] Phase 2E.1: approved minimum calculator fixes — Walmart multiplier removed, Amazon tiers, assumptions panel (2026-10-24).
- [x] Phase 2F: impact evidence system — feedback_submissions table, feedback prompt, GA4 events, admin feedback page + CSV, privacy page (2026-10-24).
- [x] Homepage hero polish: two-column hero, new messaging, marketplace chips, live fee-comparison preview card (2026-10-24).
- [x] Pre-outreach UX: persistent Give feedback tab on Fee Database, inline estimate-usefulness prompt on Calculator, corrected traceability wording (2026-10-24).
- [x] Feedback discoverability: contextual prompt on Fee Database — inline between filters and table, ~8s after first meaningful interaction, once per session, expands in place, closeable (2026-10-24).

- [x] Add shared admin navigation across Subscribers, Feedback and Evidence & alerts pages.
- [x] Show an "Archived copy" link beside source links only when a dated archived copy is held, read from the private evidence list via a public URL→archive projection; no record writes.
- [x] Validate projection, tests, build and preview on Fee Database, Fee Change Feed, Policy Archive and all admin pages; do not publish.
