# Invoice list PDF export — plan and decisions

Status: plan only. This document and its pull request add no production code,
no gem or npm dependency, no font file, no image, no migration and no guard
change. Every decision a person owns is listed below with its options, a
recommendation and what each choice changes (ADR-32). The draft pull request
stays open until those decisions are made.

- Issue: #174
- Baseline: `round-12` (`cd0c2d3`), which has the `billing` product module
  skeleton and no invoice list page.
- Request: quoted below.

## The request

> Add a PDF export of the billing invoice list, with a title and the invoice
> total at the bottom.

The outcome is a downloadable PDF of the billing invoice list a viewer can
already see, with a localized title at the top and a total at the bottom. The
file is produced in the background, belongs to the viewer who asked for it, and
is downloaded through the BE-18 export path rather than generated in the page.

## What exists today

- `engines/billing` is a skeleton created by `rafelo:module`:
  - `config/module.rb` registers `key: :billing`, path `/billing`, permission
    prefix `billing`, and a navigation entry;
  - `config/routes.rb` draws no routes;
  - `config/permissions.yml` is `billing: {}` (no permission keys, no generated
    constants beyond the empty `RafeloTrials::Billing::Permissions` module);
  - there is no gateway, invoice model, policy, props object, page, fixture or
    request spec.
- **The "billing invoice list" named in the request does not exist on this
  baseline.** It has to be built first as its own read-page outcome (the
  `add-read-page` skill and `rafelo:page billing invoices --actions=index`),
  which also settles the upstream endpoint, its fields, its permission and its
  fixtures. This plan describes the export that follows that list; it does not
  assume fields or fixtures that are not in the repository. The architecture
  example in `docs/architecture/02_backend.md` shows the intended names
  (`InvoicesGateway#list`, `GET /invoices`, `InvoicePolicy#export?`,
  `billing:invoice:export`), but the real upstream contract must be confirmed
  when the list is built.
- `config/upstreams.yml` declares one named upstream, `api`; there are no
  billing grants in `config/grants.json` (only `drift:invoice:*` and
  `example_orders:order:*`).
- Core owns the BE-18 export shape:
  - `core_exports` (`engines/core/db/migrate/20261113000500_create_core_exports.rb`)
    holds `viewer_id`, `status` (default `pending`), `filename`, `expires_at`
    and timestamps; `format_version` is added by the next migration.
  - `Rafelo::Core::Export.build_for(viewer:, filename:)` creates the row.
    `Rafelo::Core::ExportJob#attach!` attaches the file, marks the row `ready`,
    sets its expiry and `format_version`. `Rafelo::Core::ExportSweepJob` purges
    expired rows and their files. The TTL is six hours
    (`engines/core/lib/rafelo/core/engine.rb`) and the signed URL lives five
    minutes (`Rafelo::Core::Export::DOWNLOAD_URL_TTL`).
  - `Rafelo::Core::ExportsController#show` authorizes ownership through
    `ExportPolicy`, requires an attached file, and answers `303 See Other` to a
    short-lived signed URL. `Rafelo::Core::ExportFilesController` reads the
    signed id as a bearer credential and streams the attachment through
    `Rafelo::Core::DownloadController`, which sets `Cache-Control: no-store`,
    `X-Content-Type-Options: nosniff`, a sanitized `Content-Disposition` and the
    `downloads.max_bytes` cap (50 MiB). `Rafelo::Core::LogPayload` redacts
    `/core/exports/` paths from logs.
  - The click is throttled at 30 requests per minute per IP and the signed file
    at 60. Downloads and exports are audited (OPS-08).
- The design system already exports `DownloadLink`
  (`engines/design_system/app/frontend/download_link.tsx`), a plain anchor
  that refuses an unsafe URL. `example_orders` shows the complete pattern:
  `OrdersController#export` authorizes, claims the form token, creates an
  export and enqueues `OrderExportJob`; the index lists the viewer's recent
  exports and renders `DownloadLink`; the billing download controller would be
  a thin subclass of `Rafelo::Core::ExportsController`.
- Limits that shape the design:
  - a page request has `upstream_calls_per_request.api: 3` and a 10-second
    deadline (`config/budgets.yml`, `config.x.requests.upstream_deadline_seconds`);
  - a job has `jobs.upstream_calls_per_request.api: 10` and a 30-second
    deadline (`config.x.jobs.upstream_deadline_seconds`);
  - `Rafelo::Core::ListQuery::MAX_PER_PAGE` is 100, so ten job calls read at
    most 1,000 rows;
  - the production image is `ruby:4.0.10-slim` with no Python, no Chromium and
    no Node in the final stage (`Dockerfile`); `Gemfile` and `package.json` pin
    exact versions and contain no PDF renderer or font asset.
- Locales are `en` and `th` (`config/locales.yml`). The app's time zone is UTC
  (`config/application.rb`). `Rafelo::Core::DateFormatter` is the only server
  date formatter and renders Buddhist Era years in `th` (FE-20).
  `Rafelo::Core::Money.wire` carries `{ minor, currency, exponent }` with the
  ISO 4217 exponent table; the frontend formats money with `formatMoney` from
  `@design_system/formatters`.

## Recommended shape in one page

If every recommendation below is accepted:

- build the read-only invoice list first as its own issue and pull request,
  then implement the export on top of its gateway and contract;
- render the PDF from server-side HTML and CSS with **WeasyPrint**, because
  Thai combining marks need a real text shaper (Prawn does not apply OpenType
  shaping); vendor **Noto Sans Thai** Regular and Bold under the OFL;
- export **every invoice matching the page's current query**, not just the
  visible page, and **refuse** rather than truncate when the result exceeds
  **500 rows** or is empty;
- print the **sum of the rows printed**, exact in integer minor units, label it
  as a list total rather than an amount due, and show **one subtotal per
  currency** with no conversion;
- use the requesting viewer's locale for the title, labels and dates, an ASCII
  filename, and no company logo or generated timestamp by default;
- require a separate **`billing:invoice:export`** grant, seeded to the same
  roles that may read invoices, and offer the action only when `can` allows it;
- deliver through the BE-18 path: a POST creates a `core_exports` row and
  enqueues a job; the list page lists the viewer's exports and uses
  `DownloadLink`; the click answers `303` to the five-minute signed URL;
- keep core's six-hour retention, audit and throttles; add a 10-per-minute
  creation throttle and no new storage.

## Decisions for a person

Each decision is prepared here, not made. A person owns the choice; the AI can
draft the ADR, the permission change and the tests after the choice is recorded
in the pull request.

| #   | Decision                         | Recommendation                                               | What choosing it changes                                                |
| --- | -------------------------------- | ------------------------------------------------------------ | ----------------------------------------------------------------------- |
| D1  | Prerequisite invoice list        | Build the read-only list first, as its own issue and PR      | Upstream contract, gateway, fields, permission, fixtures, issue order   |
| D2  | Renderer, dependency and ADR     | WeasyPrint from server-side HTML/CSS                         | Dockerfile and system packages, a new ADR, image size, PDF tests        |
| D3  | Thai font and licence            | Noto Sans Thai Regular/Bold, OFL-1.1                         | A font asset and licence notice, PDF appearance, embedding test         |
| D4  | Which invoices print             | All rows matching the list query, refuse empty or over cap   | Job paging, cap, empty/error copy, upstream calls                       |
| D5  | What the invoice total means     | Sum of the rows printed, labeled as a list total             | Total computation, labels, status rules, tests                          |
| D6  | Multi-currency                   | One subtotal per currency, no conversion                     | Grouping and footer layout, mixed-currency tests                        |
| D7  | Title, locale, filename, dates   | Viewer locale; ASCII filename; Buddhist Era dates in `th`    | Copy keys, template metadata, filename and date tests                   |
| D8  | Who may export                   | New `billing:invoice:export`, granted like read              | Permission, policy, `can` key, props, UI, upstream grant rollout        |
| D9  | How the file reaches the viewer  | Background job, `core_exports`, exports list, `DownloadLink` | Routes, controller, job, props, page UI, tests                          |
| D10 | Row cap and job call budget      | 500 rows; 5 of 10 job calls; 30-second deadline              | Preflight, loop, refusal copy, PDF size; a higher cap is a guard change |
| D11 | Upstream contract and allow-list | Reuse the list endpoint and its already mapped fields        | Gateway, fixtures, contract tests; a snapshot needs upstream work       |
| D12 | Accessibility and archival       | Semantic, text-based PDF without a conformance claim         | Template semantics, metadata, optional PDF/UA or PDF/A tooling          |
| D13 | Retention, privacy, audit, limit | Core's six hours; core audit; 10/minute creation throttle    | Core config/owner approval if changed; audit and privacy review         |

### D1 — Prerequisite invoice list

Why a person owns it: `round-12` has only the `billing` module skeleton, so the
invoice list the request names does not exist. Building it is a separate
user-visible outcome (WF-01, WF-02) with its own upstream contract, permission
and tests.

Options:

- **A. Build the read-only invoice list first, as its own issue and pull
  request (recommended).** Use the `add-read-page` skill and
  `rafelo:page billing invoices --actions=index`. That work settles the
  upstream endpoint, the fields the viewer may see, `billing:invoice:read`,
  the fixtures and the page contract. The PDF export then builds on that
  merged list. The read page can be reviewed and shipped without waiting for
  the PDF dependency decisions.
- **B. Fold the list and export into one issue and pull request.** Fewer
  issues, but mixes two outcomes, two permission decisions and a new
  renderer dependency in one review; not recommended under WF-01/WF-02.
- **C. Copy a list page from another branch or commit.** `round-11` and main
  carry earlier list implementations, but a trial baseline should not assume
  another branch exists or that its contract is still current; if a person
  points at one, re-check its fields and permission before relying on it.

What each choice changes: the issue order, whether the export plan can start
from a real `InvoicesGateway` and fixture, and which repository files the
implementation touches. No code is added by this plan PR.

### D2 — Renderer, dependency and ADR

Why a person owns it: a PDF renderer is a framework-level library (WF-06), and
the choice decides the runtime image, the dependency and audit surface, and
whether Thai text is shaped correctly. Adding a gem or an image package also
changes guard-owned files (`Gemfile`, `Dockerfile`), which need a person's
approval (ADR-32).

Options:

- **A. WeasyPrint (recommended).** A server-side HTML/CSS template rendered to
  PDF in the job. Pango/HarfBuzz shapes Thai correctly, CSS paged media gives
  repeated table headers and page numbers, and a pinned WeasyPrint release can
  emit tagged PDF/UA if that is later required. WeasyPrint is a Python
  application and needs its system libraries in the production image; it is not
  a Ruby gem. The job runs it as a subprocess on trusted, escaped HTML and
  never lets it fetch the network.
- **B. Grover with headless Chromium.** A Ruby gem plus Chromium, also
  HTML/CSS. Shaping is correct and the HTML is familiar, but the image grows
  much more, each export spawns a browser process, and the browser sandbox has
  to be configured for the non-root container user. It is the alternative if
  the team wants a Ruby-callable renderer rather than a Python tool.
- **C. Prawn with prawn-table.** A pure Ruby gem with a small image and a
  `bundler-audit`-covered dependency. It is the lightest operationally, but its
  TrueType layout has no OpenType shaping; Thai double diacritics are known to
  overprint (Prawn issue #1126). A Thai document cannot rely on it without a
  spike that proves the exact font and strings; this plan treats it as a failed
  option for `th` unless the spike says otherwise.
- **D. HexaPDF.** A pure Ruby library, but it is AGPL-3.0 or commercial.
  Accepting it is a legal decision, not only a technical one; not recommended.
- **E. Browser print or a client-side PDF library.** The viewer prints from the
  page, or an npm PDF library builds the file in the browser. There is then no
  server export, no `core_exports` row and no later download link; it also adds
  an npm dependency and puts accessibility and font embedding in the browser.
  It does not meet BE-18 or the request for an export the viewer can return to.
- **F. Hand-write PDF bytes in pure Ruby.** No dependency, and fine for a tiny
  ASCII document, but font embedding, Thai shaping (which needs OpenType
  layout), table pagination and metadata are unsafe to hand-roll; not
  recommended for this app's `th` locale.

Recommendation: **A, WeasyPrint**, with a pinned release and a short spike that
renders Thai names containing tone marks and a double diacritic, a Buddhist Era
date and a mixed-currency total before the dependency is accepted. If the team
rejects a Python runtime, **B** is the next best choice; **C** is not
recommended for a Thai document.

What each choice changes: A changes `Dockerfile` (guard-owned), adds a new ADR,
adds a Python package and OS libraries with their own update path, adds a
process/subprocess failure mode, and can produce PDF/UA. B changes
`Gemfile`/`Gemfile.lock` and `Dockerfile` (both guard-owned), adds the same ADR,
and adds browser memory and sandbox operations. C changes
`Gemfile`/`Gemfile.lock` and the ADR, keeps the image small, but leaves the Thai
shaping risk and cannot produce tagged PDF. D changes `Gemfile`/`Gemfile.lock`
and needs legal approval for AGPL or a commercial licence. E changes
`package.json`/`package-lock.json` and frontend code, and abandons the BE-18
delivery path. F avoids a dependency but puts shaping and pagination correctness
on handwritten code and tests. All substantive options need a person's approval
for a guard file and a new ADR; none is added by this plan.

### D3 — Thai font and licence

Why a person owns it: embedding a font is a licence and brand decision, and the
font must cover Thai and Latin in both locales. The PDF has to embed it, so the
file is redistributed inside every exported document.

Options:

- **A. Noto Sans Thai, static Regular and Bold (recommended).** OFL-1.1, broad
  Thai and Latin coverage, and already named in the app's UI font stack
  (`app/frontend/styles/application.css`: `"Inter", "Noto Sans Thai", ...`), so
  the PDF matches the screen. Vendor the two static TTFs with their `OFL.txt`,
  source URL, release and SHA-256.
- **B. Sarabun, Regular and Bold.** OFL-1.1, a familiar Thai business and
  government face; a different look from the screen, same technical handling.
- **C. IBM Plex Sans Thai.** OFL-1.1, a modern corporate face; same handling.
- **D. The company's licensed font.** Allowed only if the licence permits
  embedding and redistribution in PDFs and the team records that permission;
  some commercial licences forbid subsetting or require a licence per seat. This
  needs legal and brand approval.
- **E. A system font or an image-installed package.** No font file in the
  repository, but output depends on the host image and its version; not
  reproducible on a developer machine or a new image. If chosen, pin the package
  version and record its licence.

Recommendation: **A, Noto Sans Thai**, because it matches the existing UI stack
and has a clear OFL. Keep the font name unchanged, embed a subset in the PDF,
include the OFL text beside the files, and add the provenance to
`THIRD_PARTY_NOTICES.md`. Do not use a font whose licence forbids embedding.

What each choice changes: the PDF's appearance and line breaks, the licence
review and notice, the font files in the repository or image, the PDF size, and
a test that a Thai glyph is embedded. D adds legal work and may make the build
non-reproducible. E shifts the licence and version to the image.

### D4 — Which invoices print

Why a person owns it: "the invoice list" can mean the current page, the current
filter, a selection, or every invoice; the answer changes the upstream calls,
the total and what a viewer expects.

Options:

- **A. Every invoice matching the page's current query (recommended).** The
  export uses the same `ListQuery` filters and sort as the list and walks pages
  of 100 until it has `total` rows, capped by D10. Today's read list (D1) may
  have no filters or sort; the export then prints every invoice the gateway
  can page through, and carries filters automatically once they are added.
- **B. The current page only.** The PDF matches exactly what is on screen, but
  a viewer who is on page 2 gets only page 2, and the same button produces
  different files without a visible scope. Not recommended for a list export.
- **C. Selected rows.** Needs row selection, selection state and a new
  interaction; it is a different feature and should be a separate request.
- **D. Every invoice regardless of filters.** Ignores the screen and can print
  rows the viewer filtered out; not recommended.
- **E. One PDF per invoice, or a merged PDF of invoice documents.** Needs an
  invoice-detail endpoint and one upstream call per invoice, which breaks the
  job budget and is not what "list" means here. It is a separate feature if the
  business wants actual invoice documents.

Empty result: **refuse** with a localized notice and create no file. A
zero-row report is noise and can look like a failed export.

Statuses: print every row the query returns so the PDF agrees with the screen.
If the business wants draft or void rows excluded, that is a filter decision and
the total (D5) must follow it; the PDF must not silently drop rows.

Recommendation: **A**, all matching rows, no selection, refuse empty, and carry
future filters. This makes the PDF the same list the viewer sees, without making
pagination controls change the export.

What each choice changes: the job's paging loop, the number of upstream calls,
the cap, the total definition, the empty and over-cap copy, and the tests. C
adds selection UI and possibly a write action; E adds an upstream detail
contract and N calls.

### D5 — What the invoice total means

Why a person owns it: `total_minor` is an invoice total, not necessarily an
amount due. Summing draft, void or paid rows produces a number that is
arithmetically correct but can be read as revenue, receivable or cash, and those
are different business meanings.

Options:

- **A. Sum of every row printed, in its currency (recommended).** The label is
  "Total of listed invoices" (or the localized equivalent), not "Amount due".
  The total is exact in integer minor units and always equals the rows above it.
  When the printed set contains `draft` or `void`, a footnote says the total
  includes those statuses.
- **B. Billed only.** Sum `issued` and `paid`, exclude `draft` and `void`, and
  label it "Total billed". If the PDF still prints the excluded rows, the total
  no longer equals the rows; prefer to filter the rows too.
- **C. Outstanding only.** Sum `issued` (unpaid) and label it "Outstanding".
  This needs a clear status-to-meaning contract from the upstream; the list has
  no partial-payment or amount-paid field, so it cannot be computed from the
  current contract.
- **D. Paid only.** Sum `paid` and label it "Paid"; it is a cash figure, not the
  invoice total the request names.
- **E. Per-status subtotals plus a grand total.** Show draft, issued, paid and
  void subtotals, then the all-row total. More useful for finance, more layout
  and tests; a good follow-up once D5's business meaning is settled.

Recommendation: **A**, with a footnote for draft/void, because the request asks
for "the invoice total" of the list and A is the only reading that needs no
accounting rule the code cannot verify. The total is `sum(total_minor)` in
integer minor units; it is not tax recomputation, a payment status change or a
currency conversion. If finance needs B/C/D, the person should also decide
whether the PDF prints the excluded rows.

What each choice changes: the computation and its filter, the footer label and
footnote, the tests for draft/void and mixed status, and the copy in both
locales. B/C/D also need a status contract from the upstream; E adds a small
subtotal table. None needs a schema change.

### D6 — Multi-currency

Why a person owns it: the list has a `currency` per row. Adding minor units
across currencies is wrong, and converting needs a rate source and a business
policy that the app does not have.

Options:

- **A. One subtotal per currency, no conversion (recommended).** Group the
  printed rows by ISO currency and show one line per group, for example
  "Total (THB) 125,000.00 THB" and "Total (USD) 2,000.00 USD". If the set has
  one currency, this is the single total the request asks for. No exchange rate
  is invented.
- **B. Refuse a mixed-currency set.** Simpler total, but a valid list becomes
  unexportable; a notice cannot tell the viewer which rows to remove because the
  list has no currency filter.
- **C. Convert every row to one reporting currency.** Needs a rate source, a
  rate date, rounding rules and audit; a stale or missing rate makes the report
  wrong. This is a separate business and upstream decision, not a display
  choice.
- **D. One PDF per currency.** Several files for one click and several
  `core_exports` rows; more UI and retention for no clear gain.
- **E. Add numeric minor units and print one number.** Never; it silently mixes
  currencies.

Recommendation: **A**, group by currency. Validate that `currency` is a
three-letter uppercase ISO code and that `total_minor` is an integer; a
malformed row fails the export rather than being skipped. Use
`Rafelo::Core::Money.exponent` for display and do not apply a default that hides
an unknown currency.

What each choice changes: the grouping and footer layout, the mixed-currency
test fixture and copy. C adds a rate source, its cache/audit and an ADR-level
business rule. B needs an error state and a way to narrow the list. D changes
the page's exports list and the job to produce several files.

### D7 — Title, locale, filename and dates

Why a person owns it: the title is the visible identity of the document, the
locale decides the language and calendar, and the filename is what the viewer
sees after download. Company branding and a generated timestamp are business
and legal choices.

Options:

- **Title.** A localized "Invoice list" / "รายการใบแจ้งหนี้" at the top, plus a
  subtitle with the row count (recommended). The list page's own title may be
  reused if D1 chooses one; keep the export title distinct enough for a saved
  file. A company legal name or logo needs a source, an asset and legal approval
  and is not in the app today; a bilingual or fixed-English title is possible
  but breaks the viewer's locale and the `th` Buddhist Era presentation.
- **Locale.** The request's locale, serialized into the job (recommended):
  `en` uses English labels and Gregorian dates; `th` uses Thai labels and
  Buddhist Era dates through `Rafelo::Core::DateFormatter` (FE-20). Both locales
  must have every string (CT-08); no English placeholder inside a Thai PDF.
- **Dates.** Print `issued_on` with `Rafelo::Core::DateFormatter` only. In `th`
  every year is Buddhist Era; the wire stays a Gregorian ISO date. Omit a
  "generated on" timestamp by default: the app time zone is UTC, and a UTC
  timestamp can be the previous day for a viewer in Thailand. If a timestamp is
  required, it needs a chosen business time zone and copy (the next option).
- **Filename.** An ASCII `billing-invoices-YYYY-MM-DD.pdf` (recommended), with
  the Gregorian UTC date used by the app for the file name; core sanitizes the
  name in `Content-Disposition`. A localized or Buddhist Era filename is
  possible but adds header encoding and can confuse other tools; a period or
  customer in the name needs a person's definition.
- **Money text.** Match the screen's `formatMoney`: grouped digits, the
  currency's exponent, and the ISO code (for example `1,250.00 THB`). A symbol
  such as `฿` is a brand/locale choice; the ISO code is unambiguous in a mixed
  set.
- **PDF metadata.** Use the localized title as the document title and set the
  HTML `lang` to `th` or `en`. Do not put a viewer name, email or customer
  address in the metadata.

Recommendation: localized title + row count, viewer locale, `DateFormatter`
dates, no generated timestamp, ASCII filename, `formatMoney`-style amounts, and
metadata limited to the title and language. No logo or company legal name in
this slice.

What each choice changes: billing locale keys in `en` and `th` (CT-08), the
template's title and `lang`, the date and filename tests, and the PDF metadata.
A company header adds an image/asset and legal review; a timestamp needs a
configured business time zone; a localized filename needs `Content-Disposition`
tests.

### D8 — Who may export

Why a person owns it: exporting the list takes the same customer names and
totals that are already on screen, but it creates an offline copy in one action.
A separate grant can be revoked independently of reading; reusing `read` is
simpler but gives every reader bulk extraction.

Options:

- **A. Reuse `billing:invoice:read`.** Every viewer who can see the list can
  export. No new grant, no rollout; the permission boundary is coarse.
- **B. Add `billing:invoice:export` (recommended).** The page shows the export
  action only when the viewer has the grant; the action and its tests check it.
  Follow the `example_orders:order:export` precedent and the architecture's own
  `InvoicePolicy#export?` example. Seed the grant to the same roles that already
  have `billing:invoice:read` in the same release so the feature is not
  invisible on rollout. A finance/admin-only grant is the same option with a
  smaller seed set.
- **C. Restrict to an administrative role.** The app has no local role model;
  the upstream would have to issue a narrower grant. Strongest control, most
  rollout work.
- **D. Do not ship the feature.** Valid if bulk extraction is not wanted; the
  request is then declined rather than implemented.

Recommendation: **B**, a separate `billing:invoice:export`, seeded like read. It
makes the bulk action visible, auditable and revocable without blocking the
page for viewers who only need to look. If the upstream cannot issue the new
grant in the release window, A is the fallback and the pull request must say so.
The synthetic grant fixture `config/grants.json` must include the new grant when
the list/export permission is added.

Note on the download: core's `ExportPolicy` checks that the record belongs to
the viewer, not that the export grant is still held. Revoking `export` after a
file is ready does not cancel that file; it expires within six hours. Immediate
cancellation on revocation would need a billing-level check at download time or
a core change, and is not recommended for this slice.

What each choice changes: `engines/billing/config/permissions.yml`, the
generated Ruby and TypeScript permission constants, `InvoicePolicy#export?`,
`can: ["invoice.export"]` in the page contract, the props and UI, the 403
request spec, and the upstream grant provisioning. A/C change the rollout and
the seed set; D changes the issue's outcome.

### D9 — How the file reaches the viewer

Why a person owns it: the user asked for a file, and BE-18 already fixes most of
the path. A synchronous file, an email or a client-side file would change the
rules and the privacy story.

Options:

- **A. Background job, `core_exports`, exports list, `DownloadLink`
  (recommended; BE-18).** The page posts an export action with the form token;
  the action authorizes, claims idempotency, checks the cap, creates a
  `core_exports` row for the viewer and enqueues `InvoiceListExportJob`. It
  answers `303` back to the index with a "queued" notice. The page's exports
  section lists the viewer's recent rows; a ready row renders `DownloadLink`
  with the billing export href. Clicking it goes to a billing subclass of
  `Rafelo::Core::ExportsController`, which checks ownership and answers `303` to
  the five-minute signed URL. Core streams the attachment with `no-store`,
  `nosniff`, a sanitized filename and the size cap. No signed URL is ever in
  props.
- **B. Generate and stream in the POST.** One request would hold a Puma thread
  while paging the upstream and rendering; BE-18 says a large or slow export
  runs as a job, and the request deadline is much shorter than a job's. It would
  need a rule/ADR change and a much smaller cap; not recommended.
- **C. Email the PDF.** Adds a mailer, an email provider, deliverability and a
  second copy of personal data outside the app; the viewer may also have no mail
  address in props. Not recommended.
- **D. Let the browser print or build the PDF.** No server file and no exports
  list; fails BE-18 and the request; see D2.
- **E. Write it to the upstream's document store.** A new upstream contract and
  a different ownership/retention model; out of scope.

Recommendation: **A**. Show pending exports as "Preparing" and failed ones as a
localized "Export failed" row with no link; a ready row is the `DownloadLink`.
Do not poll; the viewer refreshes the page (or the page can offer a plain
refresh link) after the notice. A stopped job (signed out or expired session)
leaves no downloadable file and the row expires with the six-hour TTL; it never
falls back to the service token (BE-19).

What each choice changes: routes and a controller action, a job, the page props
and contract, the exports UI and copy, and request/job tests. B changes the
request deadline and BE-18; C adds a mailer and PII handling; D adds a frontend
dependency and removes the export record; E adds an upstream integration. The
`DownloadLink` component already exists, so no design-system change is needed.

### D10 — Row cap and job call budget

Why a person owns it: the cap decides how large a reliable export can be, and
raising the job's call budget or deadline changes guard-owned configuration and
an operations limit.

Facts: a job has 10 `api` calls and a 30-second work deadline; `per_page` is
capped at 100. The page's own index request has 3 calls. The export action can
spend one page call on a cap preflight; the job then spends its own budget.

Options:

- **A. 500 rows (recommended).** The preflight calls page 1 with `per_page: 1`
  and reads `total`; a total over 500 is refused with a localized notice and no
  row is created. The job pages 100 at a time, five calls, leaving five calls
  of the job budget and time inside the 30-second deadline for a slow upstream.
  A 500-row PDF is small enough to stay far below the 50 MiB download cap.
- **B. 1,000 rows.** Ten pages at 100 rows uses the whole job budget with no
  headroom; a single extra call or a 30-second deadline overrun fails a valid
  export. It is the largest cap that fits without a config change.
- **C. More than 1,000, or "all".** Needs a higher
  `jobs.upstream_calls_per_request` (guard-owned `config/budgets.yml`) and
  probably a longer `jobs.upstream_deadline_seconds` (core/owner), plus queue
  and CPU review. A person approves the budget rise; this plan does not.
- **D. 100 or 250 rows.** Faster and cheaper, but an ordinary list would often
  be refused; only sensible with filters that make a small result useful.

Recommendation: **A, 500 rows**, refuse above it, never truncate. A partial
financial report whose total covers only some rows is worse than a clear "this
list is too large to export" notice; the follow-up is filters, then a larger cap
if the business still needs it. The job also re-checks the cap: if the upstream
total changes between the preflight and the read, it stops and marks the export
failed rather than attaching a partial file. It stops at `total` rather than
making an extra empty-page call.

What each choice changes: the preflight and job loop, the cap constant and
error copy, PDF size and queue time, the tests for over-cap and changing totals,
and whether `config/budgets.yml` or core's deadline changes (a guard/owner
decision). The recommended 500 needs no budget rise.

### D11 — Upstream contract and field allow-list

Why a person owns it: the upstream team owns the index contract and whether it
can provide a consistent snapshot at 500 rows. A PDF that prints fields the
viewer may not see is a CT-10 privacy problem. On `round-12` the read list (D1)
does not exist yet, so its contract is not in the repository and must be
confirmed when it is built.

Options:

- **A. Reuse the list endpoint the read list builds (recommended).** The list's
  gateway already maps the fields the viewer may see; the export uses the same
  endpoint, the same `page`/`per_page` query, and no sort or filter the list does
  not send. If the list follows the architecture example, the endpoint is
  `GET /invoices` with fields `id`, `number`, `customer.name`, `status`,
  `total_minor`, `currency` and `issued_on`; treat that as the target to confirm,
  not as a fact already in this baseline. Ask the upstream owner to confirm that
  pages up to five and `per_page` 100 are supported and that ordering is stable
  enough for a report.
- **B. Add an upstream export or snapshot endpoint.** Needed if the business
  requires an exact point-in-time snapshot, more than the index's page depth, or
  legal invoice fields the index does not carry. It is an upstream contract
  change, versioned and tested there; the BFF gateway and fixtures change with
  it.
- **C. Call the invoice-detail endpoint for every row.** N calls per invoice
  breaks the job budget and is only appropriate for individual invoice documents
  (D4 E), not this list.

Field allow-list: `id` (internal only, never printed), `number`,
`customer.name`, `status`, `total_minor`, `currency` and `issued_on`. Exclude
customer id, email, address, tax identifiers, notes, line items, payment details
and any other upstream field. The PDF prints number, customer name, localized
status, formatted total and issue date. The list's gateway already maps exactly
these fields if it follows the example; no new field is requested.

Validation: `total_minor` must be an integer, `currency` a three-letter ISO code
and `issued_on` an ISO date. A malformed row fails the job as `unexpected` and
attaches no partial file; it is not skipped silently. An unknown status prints
its raw escaped value rather than failing the list, so a new upstream status
does not break every export. No customer email or address is added to props or
the PDF.

Snapshot caveat: reusing the index gives a best-effort read, not a transaction
on the upstream. If a row is created or changed while the job pages, the PDF can
differ by a row and the preflight total can be stale. If exact consistency is a
business requirement, choose B; the plan should not claim a snapshot the
contract does not provide.

What each choice changes: the gateway query and fixtures, the contract tests,
the allow-list review, and the number of upstream calls. B adds upstream work
and a contract version; C adds N calls and a detail dependency.

### D12 — Accessibility and archival

Why a person owns it: a PDF is not accessible just because it contains text,
and a report that must be archived has different storage and retention from the
six-hour download BE-18 provides.

Options:

- **A. Semantic, text-based PDF without a conformance claim (recommended).**
  The HTML template uses a heading, a table with `<caption>`, `<thead>`,
  `<th scope="col">` and a page-number footer; the renderer embeds the font and
  writes the title and language metadata. The HTML list page remains the
  accessible source of the same data. This does not claim PDF/UA or PDF/A.
- **B. Tagged PDF/UA-1.** WeasyPrint can emit a PDF/UA variant; it needs correct
  structure, alt text if an image is added, and a conformance check (for example
  veraPDF) in the test or release process. It is the right choice if
  procurement or a public-sector accessibility policy requires it.
- **C. PDF/A-2b or PDF/A-3b for archival.** Requires a conformance profile,
  embedded fonts and a validator; it is about the file format, not the six-hour
  retention. If the business needs a legal archive, it also needs a destination
  and retention policy outside `core_exports`; that is an ADR/storage decision,
  not a renderer flag.
- **D. Accessible HTML only, no PDF.** Fails the request; the PDF is the
  deliverable.

Recommendation: **A** for this slice. Add B only if a person records an
accessibility requirement; the WeasyPrint choice leaves that option open. Do not
claim "accessible" or "archival" in copy or documentation without the
corresponding conformance test. If a legal archive is required, choose C plus a
storage destination; core exports are transient and are not backed up.

What each choice changes: the template's semantics and metadata, the renderer
variant and version, the test/validation tooling, file size, and retention. C
also changes storage and backups, which BE-18 currently excludes for exports.

### D13 — Retention, privacy, audit and throttling

Why a person owns it: the PDF contains customer names and invoice totals. The
retention period, who can fetch the file, what is audited and how often a viewer
can generate one are privacy and operations decisions.

Options:

- **A. Core defaults (recommended).** The export is stored in Active Storage
  attached to `core_exports` for six hours, then the sweep job purges the record
  and its file; the file is not backed up and never touches the host disk. The
  click is viewer-only; the signed URL lives five minutes and is never in props
  or logs. Core audits the write that creates the export and the download
  (`send_download(..., event: "export")`), with no invoice fields, tokens or
  request bodies. Add a 10-per-minute per-IP creation throttle; the existing
  download limits (30 per minute at the click, 60 at the signed URL) stay.
- **B. Keep exports longer, for example 30 days or a year.** Changes
  `exports.ttl_seconds` in core's initializer (core/owner) and turns a transient
  export into a retained personal-data store; needs a backup, privacy, access
  and purge review, and probably an ADR. Not recommended for this request.
- **C. Email or archive the PDF.** Creates another copy of personal data outside
  the viewer's session and the six-hour store; needs a mailer or document-store
  integration and its own retention. Out of scope.
- **D. Do not audit the export.** Violates OPS-08 (downloads and exports are
  audited); not an option.

Throttle recommendation: 10 exports per minute per IP for creation, because each
one is a CPU-heavy job; 30 per minute already applies to the download click and
60 to the signed file. A person may choose 5 (stricter) or 30 (matches the
example orders write limit), but the value belongs in the plan and the tests,
not in an unrecorded constant. Throttling is per IP, so a shared office address
shares the limit.

Privacy details: only `number`, `customer.name`, `status`, total and issue date
are printed; no email, address, tax id or notes (CT-10). The PDF's metadata has
the title and language only. The export row holds the viewer id, a filename and
timestamps, not the invoice rows. Active Storage and `core_exports` are in
PostgreSQL/the storage service, not a host disk (ARCH-13). The signed URL is a
bearer credential for five minutes and must not be logged; core's parameter
filtering and the export path already redact it.

What each choice changes: core configuration and owner approval for B, new
mail/storage integrations for C, the throttle values and tests, and the audit
review. A needs no schema change and no new retention code.

## Choices this plan makes (not a person's)

If the recommendations are accepted, these are implementation decisions, not
questions for a person:

- A4 portrait, 15 mm margins, 9–10 pt body text, a repeated table header, page
  numbers and the total block after the last row on the final page. The title is
  repeated as a running header on later pages.
- The table columns are the screen's five: invoice number, customer, status,
  total and issue date. Long customer names wrap; they are not truncated.
- Known statuses are localized in `en` and `th`; an unknown status prints its
  raw escaped value. Missing or malformed money/date fields fail the job; they
  are not replaced with a zero or a blank.
- The total block says "Total of listed invoices" and groups by currency. It is
  computed from the rows actually printed.
- Exports are listed newest first, at most the latest three, pending rows as
  "Preparing" and failed rows as "Export failed" without a link. The page needs
  a refresh; no polling or email is added.
- The billing engine owns the job, the renderer adapter and the server-side
  template. If another module later needs a PDF, the sharing ladder (ARCH-05)
  decides whether it becomes a public engine or a core interface; this slice
  does not put billing layout in core.
- No `core_exports` migration is needed: its `status` is already a string; a
  failed row sets `status: "failed"` and has no file. No failure-reason column
  is added. A person who wants a durable export register or a failure reason
  needs a separate storage/audit decision.
- The plan does not change the read page's API contract except additive
  `exportHref`, `exports` and `can` entries; old tabs reload through the asset
  version (CT-12).

## Implementation shape if the recommendations are accepted

This is a hand-over outline, not code. It follows the page generator's slices
and BE-01/BE-13.

1. **Prerequisite list pull request (D1).** Build the read-only invoices index
   with `rafelo:page billing invoices --actions=index`, fill its gateway,
   policy, props, page/screen/container/component, schema, fixtures, copy and
   request spec. Merge it before the export work.
2. **Spike (throwaway).** Render a one-page Thai/English sample with the
   recommended renderer and font: tone marks, a double diacritic, a Buddhist
   Era date, a long customer name and a two-currency total. Extract the text and
   inspect the output. If the Thai glyphs are wrong, stop and revisit D2 before
   any dependency lands.
3. **Foundation pull request (person-approved guard files).** Add the chosen
   renderer (Dockerfile for WeasyPrint or Gemfile/Dockerfile for Grover), the
   font asset and OFL notice, the ADR, and a renderer-level test. No billing
   behaviour in this pull request. `guard_approval` needs a person for the
   Dockerfile/Gemfile; where the repository still carries the `@OWNER`
   placeholder, that check cannot pass on a guard-file change; it is recorded
   in the pull request, not bypassed.
4. **Billing export pull request.** Add `billing:invoice:export`, the page
   `can` key and props, the export button and exports section with
   `DownloadLink`, the POST action with idempotency and cap preflight, the
   `InvoiceListExportJob`, the billing download controller, the server-side
   template, and both locales. The job inherits `Rafelo::Core::ExportJob`, uses
   `with_viewer_session`, `job_budget` and `job_token_provider`, and calls
   `attach!` with `application/pdf`.
5. **Optional conformance pull request.** Add PDF/UA or PDF/A only if D12 says
   so, with its validator.

Routes in the shape used by `example_orders`:

```ruby
resources :invoices, only: %i[index]
post "invoices/export", to: "invoices#export", as: :export_invoices
get "invoices/exports/:id", to: "invoices_exports#show", as: :invoice_export
```

The action authorizes before any upstream call, claims the form token,
preflights the total with one page call, refuses empty or over-cap results,
creates the export row and enqueues the job. The job reads the pages, builds the
document and attaches the file. The download action is a thin subclass of
`Rafelo::Core::ExportsController`; billing never calls `send_stream`.

### Tests the implementation must carry

- Job: fake upstream pages at 100 rows; 0, 1, 500 and over-cap totals; a total
  that changes mid-read; two currencies; draft/void rows; `en` and `th`
  (Buddhist Era year, Thai title); malformed `total_minor`, currency and date; a
  signed-out session; page count, text extraction of the title, a row, the total
  label and the Thai date; font embedded; attachment content type and expiry.
- Request: 403 without `billing:invoice:export` and no upstream call; 303 on
  success; a duplicate token enqueues once; empty and over-cap 303 with the
  right notice and no row; the exports list shows only the viewer's ready rows
  and a `DownloadLink`; the download answers 303, and an expired or other
  viewer's export answers `resource.not_found`; the creation throttle answers
  `request.throttled`.
- Page: contract schema, props budget at the maximum page size, SQL and
  upstream call budgets, `have_resolvable_hrefs`, `match_policy_capabilities`,
  the new `can` key, and the accessible name/test ids for the export button,
  exports section and download link (TS-02, FE-09).
- Renderer: a text-based PDF, no external resource fetch, the chosen font
  embedded, the language metadata and the localized title; a PDF/UA or PDF/A
  check only if D12 chooses it.
- Budgets: the index page stays within three `api` calls (one index plus at
  most one preflight); the job stays within five of its ten calls and the
  thirty-second deadline; no per-row upstream call; no N+1 query.

### Guard files and approvals

The plan pull request changes only this document. The implementation is
expected to touch one or more guard-owned paths, and each needs a person:

- `Gemfile`/`Gemfile.lock` for Grover or Prawn; `Dockerfile` for WeasyPrint or
  Chromium. A new dependency needs an issue and an ADR (WF-06).
- `docs/architecture/10_decisions.md` for the new ADR; a person accepts it.
- `THIRD_PARTY_NOTICES.md` for the font/renderer licence; review, and a person
  confirms the licence permits embedding.
- `config/budgets.yml` or core's `jobs.upstream_deadline_seconds` only if D10
  chooses a cap above 1,000; the recommended 500 does not.
- The permission rollout is not a guard file, but the upstream grant is a
  person's provisioning step.

No secret, credential, account or production setting is needed. No migration is
proposed.

## What would make this plan wrong

- The read list (D1) chooses a contract that cannot page to 500 rows at 100 per
  page, or does not return a usable `total`; choose D11 B or lower the cap.
- The business wants individual invoice documents or legal invoice fields, not a
  list report; this is a different feature.
- Thai text is not required (for example, an English-only internal report); D2 C
  becomes viable and much lighter.
- A person requires PDF/UA or a legal archive; D12 B/C changes the renderer work
  and retention.
- The product module is renamed or moved before D1; update the route and
  permission names in the plan.

## References

ADR-32; WF-01; WF-02; WF-06; ARCH-05; ARCH-13; BE-03; BE-12; BE-16; BE-18;
BE-19; BE-20; CT-08; CT-10; CT-12; FE-09; FE-11; FE-20; OPS-08; TS-02; TS-03.
