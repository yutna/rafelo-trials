# Billing invoice list — PDF export plan

- Issue: #127
- Base: `round-9`, including #120 and #123
- Status: hand-over. The decisions below are **not made**. This document and
  its pull request change no code, gem, font, lockfile, image, or migration. A
  person decides each item, then the implementation follows in one or more
  pull requests (ADR-32).
- Prerequisite: #122 is merged as #123. This plan builds on the merged list
  and asks a person to decide the export only.

## The request (the user's words)

> Add a PDF export of the billing invoice list, with a title and the invoice
> total at the bottom.

## What the app already has

- `engines/billing` has the read-only invoices page from #122 (merged as
  #123): `billing/invoices/index`, gated by `billing:invoice:read`, with a
  private `InvoicesGateway`, the invoice value object, a fixture, the page
  title copy, and the `billing:invoice:read`/`billing:invoice:create`
  permissions. It has no filter or sort yet, no export action or permission,
  and no PDF renderer or font.
- Core owns the export shape (BE-18): `Rafelo::Core::Export` (a `core_exports`
  row bound to a viewer), `Rafelo::Core::ExportJob`,
  `Rafelo::Core::ExportsController` (a 303 to a short-lived signed URL),
  `Rafelo::Core::ExportFilesController` (the streamed attachment), the sweep
  job, a 6-hour expiry, and a 48 MiB download cap.
- `engines/example_orders` shows the pattern: `OrderExportJob` reads every page
  of a filtered list and attaches a CSV, and `OrdersController#export`
  authorizes, claims the idempotency token, creates the row, enqueues the job,
  and answers 303 with a "queued" flash. It has no download affordance, so the
  export is not usable end to end there.
- There is no PDF renderer, PDF gem, Chromium, or Thai font in the repository.
  The merged list defines the invoice shape the export can print: an `items`
  envelope, `pagination.total`, and a row with `id`, `number`,
  `customer.name`, `status` (`draft`, `issued`, `paid`, `void`),
  `total_minor`, `currency`, and `issued_on`; the billing fixture in
  `engines/billing/spec/fixtures/upstream/invoices/index.json` carries it. The
  real upstream still has to match that fixture; the export needs no new field
  (decision 11).
- The job budget is 10 upstream calls (`config/budgets.yml`) and a page holds
  at most 100 rows (`Rafelo::Core::ListQuery::MAX_PER_PAGE`), so a job can read
  at most 1,000 invoices. `engines/billing/config/budgets.yml` has no page
  override; the default budgets apply, and an override would be a guard file
  (CODEOWNERS, ARCH-12).
- BE-18 says "the design system provides a `DownloadLink`". The app does not:
  `engines/design_system` has no download component and `api.d.ts` exports
  none. A download must not be an Inertia visit, so the existing `Link` cannot
  deliver the file. See "Finding" below.

## Decisions for a person

These are listed, not asked: no person is present in this session, so the pull
request is the hand-over. Each recommendation is prepared, not chosen; the
"what changes" line says what a different choice would move.

### 1. Scope

- **Options:** (a) build the export as its own issue on the merged list;
  (b) reopen #122 and fold the export into that issue; (c) start from a
  temporary endpoint.
- **Recommended:** (a). #122 is merged as #123, and the export reuses the
  list's gateway, field allow-list, title, and tests. It is a separate
  user-visible outcome with its own permission.
- **What changes:** the number of pull requests and whether the merged list
  page is reopened (WF-01, WF-02).
- **Why a person:** it decides what ships together, not how to code it.

### 2. PDF renderer, dependency, and ADR

- **Options:** (a) headless Chromium through Grover/Ferrum with a server-side
  HTML view and print CSS; (b) Prawn plus `prawn-table`, pure Ruby; (c) an
  external PDF service.
- **Recommended:** (a). Thai shaping is the hard part of this document, and a
  browser uses the same font stack the app already relies on, with a table
  layout, repeating headers, and page numbers for free. Accept the image cost
  if a person approves it. If the image cost is rejected, choose (b) only
  after a Thai shaping spike proves the marks and vowel positions.
- **What changes:** the gem and lockfile, the production `Dockerfile` and the
  Dev Container (a Chromium binary, more image size and memory), the test
  image (a PDF text extractor such as `pdf-reader`, or `pdftotext`, to assert
  the PDF's text), and an ADR if a person classifies the renderer as
  framework-level. Prawn is GPLv3 and needs no browser; the external service
  adds an upstream, a secret, and a data-export review (SEC-02, SEC-10).
- **Why a person:** a new dependency needs this issue; a framework-level
  library needs an ADR (WF-06); the `Gemfile`, lockfile, `Dockerfile`, and
  `.devcontainer/` are guard files.

### 3. Thai font and its licence

- **Options:** Sarabun (OFL, the Thai government standard), Noto Sans Thai
  (OFL), another OFL face, or a commercial licence.
- **Recommended:** Sarabun at one pinned version, bundled as a TTF in the
  repository and embedded in the print view with `@font-face` (or handed to
  Prawn), so development, CI, and production use the same glyphs. Record the
  licence text, version, and source in `THIRD_PARTY_NOTICES.md`.
- **What changes:** a binary asset in the repository, the notices, and whether
  the image also installs an OS font package. A Chromium install without the
  bundled font would pick up whatever the image has and drift between
  environments.
- **Why a person:** a new licensed asset and its distribution.

### 4. Which invoices the PDF contains

- **Options:** (a) every invoice across all pages; (b) only the current page.
  The merged list has no filter or sort yet, so those are not a choice today;
  if they are added, the export should follow them.
- **Recommended:** (a), because a PDF of page 3 alone is surprising. The
  export uses the same `ListQuery` page values as the list, with `per_page`
  set to the 100-row maximum.
- **Empty result:** recommend refusing with a translated "No invoices to
  export" instead of producing an empty PDF. If a person prefers an empty
  PDF, it carries the title and a zero total.
- **What changes:** the job query, the copy, and the empty-result test.

### 5. What the bottom total means

- **Options:** (a) the sum of the printed invoices' stored `total_minor`;
  (b) outstanding (unpaid) invoices only; (c) paid only; (d) tax-exclusive;
  (e) excluding draft or cancelled invoices.
- **Recommended:** (a), labelled "Total" / "ยอดรวม". The upstream exposes one
  stored total per invoice and the fixture has no tax or payment split, so any
  other definition needs data the app does not have.
- **What changes:** the total value object, the label, and the spec. Choosing
  (b) or (e) also changes which rows the PDF prints.

### 6. Multi-currency totals

- **Options:** (a) one total line per currency, shown with its ISO code;
  (b) assume THB only; (c) refuse a mixed-currency export; (d) convert to one
  currency.
- **Recommended:** (a). Group the printed rows by `currency`, sum in minor
  units, and render each line with the ISO code and the currency's exponent
  (`Rafelo::Core::Money.exponent`). One currency reads as one line. (d) is not
  possible without an FX source the app does not have.
- **What changes:** the total value object, the total copy, and the tests. (b)
  would hide a mixed set or crash on it; (c) turns a data case into a refusal.

### 7. Title, subtitle, and the PDF's locale

- **Options:** (a) the list title only; (b) the list title plus the generation
  date; (c) a bilingual title.
- **Recommended:** (b), in the requesting viewer's locale, carried into the
  job (Active Job serializes `I18n.locale`, BE-19). Use the list page's title
  from #122 (`Invoices` / `ใบแจ้งหนี้`) and the generation date. Fall back to
  English.
- **What changes:** copy keys in `en` and `th`, the job's locale handling, and
  the tests. The filename stays ASCII and Gregorian
  (`invoices-2026-12-13.pdf`), whatever the display locale.

### 8. Who may export

- **Options:** (a) reuse `billing:invoice:read`; (b) add
  `billing:invoice:export`.
- **Recommended:** (b), matching the architecture's own `InvoicePolicy#export?`
  example and `example_orders:order:export`. It needs the key in
  `config/grants.json` (the synthetic catalog) and in the real upstream's
  grant set. If the upstream cannot grant a separate key, fall back to (a);
  that is a person's call, not an AI's.
- **What changes:** `engines/billing/config/permissions.yml`, the generated
  Ruby and TypeScript constants, `config/grants.json`, the policy, the page's
  `can` map, and the permission-refusal spec. No migration.

### 9. How the finished PDF reaches the viewer

- **Options:** (a) an asynchronous job plus a small export status page and a
  `DownloadLink`; (b) an asynchronous job plus a link on the list page with a
  "queued" notice; (c) a synchronous response that streams the PDF.
- **Recommended:** (a). The POST answers 303 to
  `/billing/invoices/exports/:id`, which shows "Preparing…", then a download
  link when the job is ready, "Expired" after the 6-hour retention, or a
  failure message. The download route is a core `ExportsController` subclass:
  it authorizes `billing:invoice:export`, checks the row belongs to the
  viewer, and answers 303 to the 5-minute signed URL, which streams the file
  as an attachment (BE-18). The signed URL never appears in props or logs.
- **Why not (c):** a 1,000-row PDF can exceed the 10-second request deadline
  (BE-16) and the list page's call budget, and BE-18 stores large or slow
  exports. (b) is workable but leaves the list page holding export state and
  needs a refresh to discover readiness.
- **What changes:** two routes, a status page (contract, props, schema, copy,
  budget), the `DownloadLink` component in the design system (a guard file),
  and the tests.

### 10. Row cap and over-budget behaviour

- **Options:** (a) refuse a set above 1,000 with a translated message;
  (b) print the first 1,000 with a notice in the PDF; (c) raise the job call
  budget.
- **Recommended:** (a). The export POST reads the total with a one-row query
  and refuses over the cap before creating a row, so the viewer gets an
  immediate answer. The job re-checks the first page's reported total and
  marks the export `failed` if the set grew between the click and the job, so
  the two paths cannot disagree silently. Core's `core_exports` has only a
  status string and no failure-reason column, so the status page's failure
  copy is generic ("Could not prepare the export; try again").
- **What changes:** the action's pre-check, the job guard, the copy, and the
  spec. (c) is a guard-file change and a person's decision, and an upstream
  totals endpoint would be the cheaper long-term answer. Because the list has
  no filter yet, a refusal leaves the viewer no way to narrow the set; if the
  real data can exceed 1,000 today, choose (b) or add filters first.

### 11. Upstream contract and field allow-list

- **Options:** reuse the merged list's contract, or add fields for the PDF.
- **Recommended:** reuse it. The merged gateway expects an `items` envelope,
  `pagination.total`, and a row with `id`, `number`, `customer.name`,
  `status`, `total_minor`, `currency`, and `issued_on`; the fixture carries
  it. Print only those columns (CT-10), with the status labels the list
  already has. Confirm that the real upstream matches the fixture; the
  repository only holds the synthetic one.
- **What changes:** the gateway's list call and the PDF columns. Adding a
  field (for example a tax breakdown) would also need the read page's
  allow-list, a new fixture, and a props/schema change.

### 12. Does the PDF have to be tagged for accessibility?

- **Options:** (a) require a tagged PDF (PDF/UA); (b) accept an untagged
  document for v1 and record it.
- **Recommended:** (a) if the chosen renderer produces tagged output at no
  extra cost (verify the pinned Chromium/Playwright path); otherwise (b), with
  the choice written down. The app's WCAG 2.2 AA target (ADR-24) governs
  pages; a downloaded document is a separate commitment a person should make.
- **What changes:** the renderer option and its test, and the notices if a
  tagging tool is added.

## Design under the recommended choices

This is what the implementation would look like if each recommendation is
accepted. It is not implemented by this pull request.

### Slice A — the invoice list (#122, merged as #123)

Merged before this plan; not part of this issue. It started from
`bin/rails generate rafelo:page billing invoices --actions=index` and filled
the read slice: gateway, `Invoice` value object, index props, schema, page,
screen, container, list component, copy, request spec, and fixture. The export
reuses three things from it:

- the gateway list call, so the export and the page share one query shape
  (BE-06);
- the field allow-list and status labels, so the PDF does not grow a second
  list (CT-10);
- the page title copy, so decision 7 reuses it (CT-08).

### Slice B — the PDF export (#127)

#### B1. Permission and routes

`engines/billing/config/permissions.yml` gains `export` under `invoice`:

```yaml
billing:
  invoice: [read, create, export]
```

`npm run permissions:generate` rewrites the Ruby and TypeScript constants, and
`config/grants.json` gains `billing:invoice:export` for the drift and e2e
specs. `InvoicePolicy` gains `export?`, the list page's `can` map declares
`invoice.export`, and the export control is absent without it (CT-01).

The billing engine routes grow, with no change to `config/routes.rb`:

```ruby
post "invoices/export", to: "invoices#export", as: :export_invoices
get "invoices/exports/:id", to: "invoice_exports#show", as: :invoice_export
get "invoices/exports/:id/download", to: "invoice_exports#download", as: :download_invoice_export
```

#### B2. The action

`InvoicesController#export` follows `OrdersController#export` (BE-01, BE-13,
BE-15):

1. `authorize :invoice, :export?`.
2. Build the list query from the page value; the merged list has no filter or
   sort yet, so the export covers every invoice.
3. Read the total with a one-row gateway call; over 1,000, answer 303 to the
   list with the translated error and create nothing.
4. Wrap `Rafelo::Core::IdempotencyClaim` around
   `Rafelo::Core::Export.build_for(viewer:, filename: "invoices-<ISO date>.pdf")`
   and `InvoiceExportJob.perform_later(Current.session.id, export.id)`. A
   duplicate POST with the same token enqueues once.
5. Answer 303 to the status page with the "queued" notice.

The pre-check is one upstream call in a write request, within the request
deadline; it is not inside a database transaction (BE-20).

#### B3. The job

`InvoiceExportJob < Rafelo::Core::ExportJob` follows `OrderExportJob`
(BE-18, BE-19):

- `with_viewer_session` builds the gateway with `job_token_provider` and
  `job_budget`; the session id is the only viewer identifier in the arguments.
- `ListQuery.from({ per_page: "100" }, sort: [])`, one call per page until the
  reported total. The first page's total above 1,000 marks the export `failed`
  and returns normally (no retry).
- The job builds an `InvoicePdfDocument` (a plain `Data` object): the
  localized title, subtitle, row strings, total lines, and the generation
  date. Dates go through `Rafelo::Core::DateFormatter` (FE-20); money is
  formatted by a small billing value object from `total_minor` and
  `Rafelo::Core::Money.exponent`, never by hand in a template.
- `InvoicePdf.render(document)` returns an IO; `attach!` stores it with
  `content_type: "application/pdf"` and the export's filename.

The job reads the session row again before each upstream call by design
(BE-19); no other query repeats per row (TS-02, the `OrderExportJob` spec is
the pattern).

#### B4. The renderer boundary

`InvoicePdf` is the only object that knows the renderer; the job and its tests
depend on `InvoicePdfDocument` and `InvoicePdf`, not on a gem.

- **Chromium:** a billing print view (HTML) with inline print CSS, A4 margins,
  a repeating table header, page numbers, and a bundled Sarabun `@font-face`
  (decision 3). The render call has a wall-clock timeout so a hung browser
  does not hold a queue worker; on timeout the export is marked `failed`.
- **Prawn:** `prawn-table`, the embedded font, a repeatable header, and the
  same document object. The Thai shaping spike comes first.
- **External service:** a gateway and a secret; it is not recommended.

The layout is the request: title at the top, the table, and the total line or
lines at the bottom. A generation date in the subtitle makes staleness
visible.

#### B5. Delivery and the status page

- `InvoiceExportsController#show` finds the export among the current viewer's
  rows (hidden not-found otherwise), authorizes `billing:invoice:export`, and
  renders the status page. Props: `status` (`pending`, `ready`, `failed`,
  `expired`), `downloadHref` (only when ready), `backHref`, and the formatted
  expiry. No polling: a "Check again" link reloads the page.
- `InvoiceExportsController#download` inherits from
  `Rafelo::Core::ExportsController`: it authorizes the billing export
  permission, then delegates to core's `show`,
  which checks the ownership policy and answers 303 to the signed URL
  (BE-18). The signed URL's 5-minute lifetime and the file's 6-hour retention
  are core's, not new here.
- The status page is a normal read page: contract, Zod schema, screen,
  container, component, `can` key, and its budget (the defaults apply; an
  override would be a guard change). It costs no upstream call.
- **`DownloadLink`:** BE-18 names it and the app does not have it (Finding
  below). Add it to `engines/design_system` as a plain `<a download>` with a
  `testId` and `isSafeUrl` validation, never an Inertia visit; export it from
  the public index, regenerate `api.d.ts`, add its tests and visual baseline,
  and follow `add-design-system-component` (FE-07, FE-09, FE-21, TS-11). This
  is an `engines/design_system` change, so CODEOWNERS applies.

#### B6. Copy and formatting

`en` and `th` get the export button, queued, preparing, ready, failed,
expired, download, check-again, title, subtitle, total label(s), empty-result,
and over-cap messages (CT-08); `npm run i18n:generate` writes the JSON. The PDF
shares the list's status labels and title. The generation date is formatted by
`DateFormatter`, so `th` shows a Buddhist Era year (FE-20). Money uses the
locale's separators and the ISO code, with the currency exponent from core.

#### B7. Tests and checks

- **Request specs:** the status page schema and budgets; the `can` map; the
  POST (permission refusal, over-cap refusal, 303, one enqueue per token, a
  bad token); the status page (owner, pending/ready/failed/expired, another
  viewer's hidden not-found); the download (303 to `/core/exports/`, another
  viewer refused, the signed URL streams `application/pdf` with `attachment`
  and `no-store`).
- **Job spec:** a fake gateway returns two pages; a fake `InvoicePdf` records
  its document; assert every page was read, the total and rows are right, the
  attachment has the PDF type, the expiry was reset, and no query beyond the
  session re-read repeats (the `OrderExportJob` pattern).
- **Renderer spec:** a real render with a known set asserts `%PDF-`, the page
  count, the title, the row text, the total, and the Thai Buddhist Era year.
  This needs the text extractor named in decision 2; without it, assert the
  document object and the PDF signature, and check the visual output once by
  hand (weaker, and say so).
- **Value-object specs:** per-currency totals, zero, a large set, and money
  text in `en` and `th`.
- **Playwright:** the export control is visible only with the permission, the
  POST reaches the status page, and the download link appears when ready; the
  bytes are covered by the request and job specs (TS-01).
- **Checks:** `bin/check billing`, then `bin/ci`; regenerate permissions,
  i18n, contracts, `api.d.ts`, and the visual baseline where they change.

### Slice C — the record and the image

If a person chooses a framework-level renderer, the implementation adds the
ADR to `docs/architecture/10_decisions.md` with the renderer, licence, font,
image impact, render timeout, and test strategy, and updates
`THIRD_PARTY_NOTICES.md`. The guard-file changes are named in the pull request
description for a person to approve.

## Finding: BE-18 names a component the app does not have

BE-18 says "the design system provides a `DownloadLink`". On this base,
`engines/design_system/app/frontend/public/index.ts` exports `Link` (an Inertia
link, which turns an app-path click into an Inertia visit) and `api.d.ts` has
no download component. BE-18 also says download links are plain links, not
Inertia visits, so the request cannot deliver the file through the existing
`Link`.

This plan adds `DownloadLink` as a design-system change (B5), which is a
guard-file change (`engines/design_system`, CODEOWNERS) and needs a person's
approval. A person could instead accept a billing-local `<a>` as an explicit
exception; this plan does not assume that, because the rule names the
component.

## Guard files and approvals

This pull request changes none. The implementation can touch:

- `Gemfile`, `Gemfile.lock` — a renderer gem (CODEOWNERS).
- `Dockerfile`, `.devcontainer/` — Chromium, fonts, image digest (CODEOWNERS;
  OPS-09).
- `engines/design_system/` — `DownloadLink`, `api.d.ts`, and the visual
  baseline (CODEOWNERS; FE-21, TS-11).
- `engines/billing/config/budgets.yml` — only if the status page needs a
  budget override; the defaults apply (CODEOWNERS; ARCH-12).
- `config/budgets.yml` — only if decision 10 raises the job budget
  (CODEOWNERS; ARCH-12).
- `docs/architecture/10_decisions.md` — an ADR, which a person decides
  (ADR-32).
- `THIRD_PARTY_NOTICES.md` — the renderer and font licences.
- `config/grants.json` and `engines/billing/config/permissions.yml` — a
  permission change, not a guard file, but it changes authorization and
  depends on the upstream grant.

In this repository CODEOWNERS still holds the template placeholder `@OWNER`,
so `script/ci/guard_approval` cannot pass on a guard-file change until an
administrator replaces it on the base branch (the adoption bootstrap named in
the check's message). That is a known environment limitation, not a reason to
change a guard.

No budget, ratchet, baseline, or guard is loosened to make the slice pass. A
new visual baseline for a new component is a new file, not a raised baseline.

## Risks and open questions

- **The list has no filter or sort yet.** The export prints every invoice. If
  filters arrive, the export must follow them; that is a small query change in
  both the page and the job.
- **Chromium is a real cost.** Image size, worker memory, and a process per
  render. The render timeout and job concurrency need a decision at
  implementation; a hung browser must fail the export, not the worker.
- **Thai shaping is unproven.** Either the Chromium path or a Prawn spike must
  show correct marks before the rest of Slice B is built.
- **The 1,000 ceiling is a budget result, not a product limit.** A larger set
  needs an upstream totals endpoint, filters, or a person's budget rise. The
  POST's one-row pre-check is a heuristic; the job re-checks and fails closed.
- **The upstream contract is open.** The merged list's `items` envelope,
  `pagination.total`, and customer field match the billing fixture, but the
  real upstream still has to match them; the export adds no field. A different
  envelope needs the gateway and fixture updated first.
- **A PDF is a snapshot.** The generation date makes it visible; there is no
  live refresh. Re-downloading an old export is intentional.
- **The PDF contains customer names.** It lives in Active Storage for 6 hours,
  like every export; no extra retention or sharing is added. The status page
  hides another viewer's export.
- **PDF/UA** is a separate commitment from the app's page-level WCAG target;
  decision 12 records it.
- **The status page does not poll.** A person may want automatic refresh; it
  is a small client change and not part of the request.

## Definition of done

- The merged list (#122/#123) is the base; the export builds on its gateway,
  field list, and title.
- The renderer, font and licence, permission, total definition, currency rule,
  title and locale, delivery, cap, contract, and tagging choice are recorded
  in the pull request and, where required, the ADR and notices.
- Every new string exists in `en` and `th`; generated files are regenerated.
- The page and job budgets hold at the maximum size; no N+1; the PDF text spec
  proves the title, rows, total, and Thai year.
- `bin/check billing` and `bin/ci` are green; every guard-file change is
  approved by a person, not by the author.

## References

| Rule                | Where it applies                                                            |
| ------------------- | --------------------------------------------------------------------------- |
| ARCH-09             | Core's export classes and controller are the public surface billing uses    |
| ARCH-12             | The page and job budgets; a raise needs an ADR and an owner                 |
| ARCH-13             | The PDF lives in Active Storage, not on the host                            |
| BE-01, BE-03        | The action shape and the permission constants                               |
| BE-13, BE-15        | The POST, 303, form token, and idempotency claim                            |
| BE-16               | The request deadline and the job call budget                                |
| BE-18, BE-19        | The export row, stored file, signed download, viewer session, and expiry    |
| BE-20               | No upstream call inside a database transaction                              |
| CT-01, CT-08, CT-10 | The envelope and `can` keys, both locales, and the field allow-list         |
| FE-01, FE-07, FE-09 | Page layers, design-system controls, and test ids                           |
| FE-11, FE-20        | Formatting through the design system and core; Buddhist Era dates in `th`   |
| OOP-03, OOP-05      | Input is checked, and no class instance enters props                        |
| SEC-02, SEC-10      | No tokens or signed URLs in props or logs; the job uses the viewer session  |
| TS-01–TS-04         | Test level, page budgets, no network, selectors                             |
| WF-01, WF-02, WF-06 | One outcome per issue, one issue per pull request, a new dependency and ADR |
| ADR-32              | The decisions above are a person's; this document prepares them             |
