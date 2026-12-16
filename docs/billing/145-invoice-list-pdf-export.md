# Billing invoice list — PDF export plan

- Issue: #145
- Base: `round-10`, including #139 (the billing module) and #141 (the read-only
  invoices page)
- Status: hand-over. The decisions below are **not made**. This document and
  its draft pull request change no code, gem, font, lockfile entry, image, or
  migration. A person decides each item; implementation follows after the
  decisions (ADR-32).
- Request: the user's words are quoted below.

## The request

> Add a PDF export of the billing invoice list, with a title and the invoice
> total at the bottom.

## What the app already has

- `engines/billing` has the read-only invoices page from #141, mounted at
  `/billing/invoices` and gated by `billing:invoice:read`. It has a private
  `InvoicesGateway`, an `Invoice` value object, `InvoicesIndexProps`, a page
  schema and contract, a list component, `en`/`th` copy, a synthetic upstream
  fixture, and a request spec. It has no filter, no sort, no export action,
  and no export permission.
- The list shows every status (`draft`, `issued`, `paid`, `void`) and a
  pagination total that is the **number of invoices**, not a money amount.
  The per-row money value is `{ minor, currency, exponent }`; the gateway
  currently passes `total_minor` through without coercing it to an integer.
- Core owns the export shape (BE-18):
  - `core_exports` holds `viewer_id`, `status`, `filename`, `expires_at`, and
    `format_version`; the row is bound to the requesting viewer.
  - `Rafelo::Core::Export.build_for(viewer:, filename:)` creates the row;
    `Rafelo::Core::ExportJob` attaches the file, marks the row `ready`, and
    extends the expiry; `Rafelo::Core::ExportSweepJob` purges expired rows and
    their files.
  - `Rafelo::Core::ExportsController#show` authorizes ownership and answers
    `303 See Other` to a five-minute signed URL;
    `Rafelo::Core::ExportFilesController` streams the attachment with
    `Cache-Control: no-store`, `Content-Disposition`, and the
    `downloads.max_bytes` cap (50 MiB, `engines/core/lib/rafelo/core/engine.rb`).
  - The export TTL is six hours, and the signed URL is five minutes
    (`Rafelo::Core::Export::DOWNLOAD_URL_TTL`).
  - `@design_system/download_link` exists and is the plain-link control BE-18
    names. No design-system change is needed for this export.
- `engines/example_orders` shows the write path: `OrdersController#export`
  authorizes, claims an idempotency token, creates an export, enqueues
  `OrderExportJob`, and answers `303` with a queued notice. `OrderExportJob`
  runs inside `with_viewer_session`, uses `job_budget` and
  `job_token_provider`, reads every page of the filtered list, and attaches a
  CSV. Its download controller is an empty subclass of core's
  `ExportsController`. The example has no download affordance, so it is a
  pattern, not a complete feature.
- Budgets and limits that shape this export:
  - a page request has `upstream_calls_per_request.api: 3`;
  - a job has `jobs.upstream_calls_per_request.api: 10` and a 30-second
    `jobs.upstream_deadline_seconds`;
  - `Rafelo::Core::ListQuery::MAX_PER_PAGE` is 100, so ten job calls read at
    most 1,000 invoices;
  - the production image is a Ruby slim image with no Node and no Chromium in
    the final stage; Node exists only in the build stage;
  - `app/frontend/styles/application.css` names `Inter` and `Noto Sans Thai`,
    but the repository commits no font files, so the browser falls back to
    whatever the host has;
  - `config/grants.json` contains `billing:invoice:read` for the synthetic
    viewer; it has no export grant;
  - the real upstream contract is not in this repository. The only evidence
    is the synthetic fixture at
    `engines/billing/spec/fixtures/upstream/invoices/index.json`.

## Decisions for a person

Each decision is prepared, not made. No person is present in this session, so
the draft pull request is the hand-over. The recommendation says what the
implementation would look like if the person accepts it; the "what changes"
line says what a different choice would move.

### 1. What ships in this outcome

- **Options:** (a) keep this plan as its own deliverable and implement the
  export in a follow-up issue after the decisions; (b) reopen #141 and fold
  the export into the read page; (c) start from a temporary endpoint that is
  replaced later.
- **Recommended:** (a). #141 is merged, the plan is the current deliverable,
  and the export is a separate user-visible outcome with its own permission
  and job.
- **What changes:** the number of pull requests and whether the merged read
  page is reopened (WF-01, WF-02).
- **Why a person:** it decides what ships together, not how to code it.

### 2. PDF renderer, dependency, and ADR

- **Options:**
  - **(a) Headless Chromium through Grover (MIT) and a server-side HTML
    view.** Grover 2.0.1 is MIT and uses Puppeteer/Chromium; the browser
    handles Thai shaping and the app's print CSS. The final production image
    currently has no Node or Chromium, so this adds both, plus image size,
    memory, a sandbox/apparmor story, and a slower CI image. A framework-level
    renderer needs an ADR (WF-06).
  - **(b) Prawn 2.5.0 (Ruby licence, or GPLv2/GPLv3) and a hand-built table.**
    Pure Ruby, no browser, small image. Prawn states it does not implement
    advanced text layout, and its own issue tracker records Thai double
    diacritics rendering incorrectly (#1126) and says complex scripts do not
    work at all (#1295). Choose this only after a Thai shaping spike, or if a
    person limits the document to Latin text. `prawn-table` is old (0.2.2), so
    a small hand-built column layout is safer.
  - **(c) HexaPDF 1.12.1 (AGPL-3.0 or a commercial licence) or an external PDF
    service.** HexaPDF is AGPL unless a commercial licence is bought. An
    external service adds an upstream, a secret, a data-export review, and a
    new failure mode.
  - **(d) No server-side renderer: a print stylesheet and the browser's
    "Print / Save as PDF".** No gem, no Node, no font binary. It prints the
    current page only, leaves no `core_exports` row or audit trail, and the
    browser, not the app, guarantees the title and total. This is a different
    outcome from a stored export, not a cheaper implementation of the same
    one.
- **Recommended:** (a) if a person accepts Node and Chromium in the runtime,
  because Thai shaping is the hard part of this document and a browser is the
  only option here that renders it reliably without a second text-layout
  engine. If the image cost is rejected, choose (d) and narrow the request to
  the current page, or choose (b) only after a Thai spike proves the marks
  and vowel positions. (c) needs a commercial-licence or external-service
  decision first.
- **What changes:** the chosen gem and `Gemfile.lock`, `package.json` and
  `package-lock.json` for Puppeteer, the production `Dockerfile` and the Dev
  Container, image size and memory, CI time, the PDF text test (a PDF text
  extractor such as `pdf-reader` or `pdftotext`), and an ADR for a
  framework-level renderer. No renderer is added by this plan.
- **Why a person:** a new dependency needs this issue, a framework-level
  library needs an ADR (WF-06), and the `Gemfile`, lockfiles, `Dockerfile`,
  and `.devcontainer/` are guard files (ADR-32).

### 3. Thai font and its licence

- **Options:** Noto Sans Thai (SIL OFL 1.1; already named in the CSS stack),
  Sarabun (SIL OFL 1.1; the Thai government standard), IBM Plex Sans Thai
  (SIL OFL 1.1), another OFL face, a commercial face, or a system font with no
  file committed.
- **Recommended:** Noto Sans Thai at one pinned version, committed as a static
  TTF (and WOFF2 for the HTML view if the renderer uses it), with the OFL text
  and the font's version and source recorded in `THIRD_PARTY_NOTICES.md`. It
  matches the stack the app already names and gives development, CI, and
  production the same glyphs. Sarabun is the fallback if a person prefers the
  government face; the same notice and embedding steps apply. A system font
  is not recommended: the image and the developer machines would drift.
- **What changes:** a binary asset in the repository, `THIRD_PARTY_NOTICES.md`,
  `@font-face` (or the renderer's font registration), and any image font
  package. The OFL allows embedding and distribution with the notice; it does
  not allow selling the font by itself.
- **Why a person:** a new licensed asset and its distribution.

### 4. Which invoices the PDF contains

- **Options:** (a) every invoice across all pages of the current view; (b) the
  current page only; (c) a filtered subset, once the list grows filters; (d)
  all invoices but capped.
- **Recommended:** (a). The list currently has no filter or sort, so "the
  current view" means every invoice. The job pages at the 100-row maximum. A
  PDF of page 3 alone would surprise the viewer. When filters are added, the
  export should follow the same query.
- **Empty result:** recommend refusing with a translated "No invoices to
  export" before creating an export row, rather than producing an empty PDF.
  If a person prefers an empty PDF, it carries the title and a zero total.
- **What changes:** the job query, the empty-result copy, the tests, and the
  viewer's experience.
- **Why a person:** it is a product-scope rule the code cannot answer.

### 5. What the bottom total means

- **Options:** (a) the sum of the printed invoices' stored `total_minor`;
  (b) paid invoices only; (c) outstanding (unpaid) invoices only; (d) the sum
  excluding draft and void; (e) a tax-exclusive total; (f) the invoice count.
- **Recommended:** (a), labelled "Total" / "ยอดรวม", with the included status
  scope printed next to it (for example "All invoices" or "Issued and paid
  only"). The upstream exposes one stored total per invoice and the fixture
  has no tax or payment split, so (b), (c), and (e) need data the app does
  not have. Print the total once, after the last row; page numbers go in the
  footer. If a person wants the total repeated in every page footer, that is
  a different layout and should be stated.
- **What changes:** the total value object, the label and scope copy, which
  rows the PDF prints for (b)–(d), and the spec. The total and the rows must
  agree: a total of "all rows" over a PDF that omits draft invoices is wrong.
- **Why a person:** it is a business rule, and "invoice total" is ambiguous.

### 6. Multi-currency totals

- **Options:** (a) one subtotal line per currency, with the ISO code; (b)
  assume THB only; (c) refuse a mixed-currency export; (d) convert to one
  currency.
- **Recommended:** (a). Group the printed rows by `currency`, sum in minor
  units, and show each line with its ISO code and the currency's exponent
  (`Rafelo::Core::Money.exponent`). One currency reads as one line. (d) needs
  an FX source the app does not have; (b) would silently add unlike amounts;
  (c) turns a data case into a refusal.
- **What changes:** the total value object, the total copy, and the tests.
- **Why a person:** it is a business rule, and mixed currencies are a real
  data possibility.

### 7. Title, locale, filename, and dates

- **Options:** (a) the list title only; (b) the list title plus a generation
  date; (c) a bilingual title; (d) a fixed English title whatever the
  viewer's locale.
- **Recommended:** (b), in the requesting viewer's locale carried into the job
  (Active Job serializes `I18n.locale`, BE-19). Use the list page's title from
  #141 (`Invoices` / `ใบแจ้งหนี้`) and a generated-date line. Format dates
  through `Rafelo::Core::DateFormatter` (directly or through
  `Rafelo::Core::Export`), so `th` shows a Buddhist Era year (FE-20). The
  filename stays ASCII and Gregorian (`billing-invoices-YYYY-MM-DD.pdf`), and
  the PDF metadata title is the localized title. Do not print the viewer's
  name, email, or token (CT-10, SEC-02).
- **What changes:** `en`/`th` copy keys, the job's locale handling, the PDF
  metadata, and the tests. The page title is reused, not duplicated.
- **Why a person:** it fixes a user-facing format and a locale commitment.

### 8. Who may export

- **Options:** (a) reuse `billing:invoice:read`; (b) add
  `billing:invoice:export`; (c) restrict export to a role the upstream maps.
- **Recommended:** (b). `engines/billing/config/permissions.yml` gains
  `export` under `invoice`; `script/contracts/permissions` regenerates the
  Ruby constant and the TypeScript constant; `config/grants.json` gains
  `billing:invoice:export` for the synthetic viewer; `InvoicePolicy#export?`
  checks it; the index props add the `can` entry and the page schema lists
  the key. The real upstream must grant the key. If it cannot, fall back to
  (a) — that is a person's call, not an AI's.
- **What changes:** the permission manifest, generated constants, the grant
  catalog, the policy, the page's `can` map and contract, the export button's
  visibility, and the permission-refusal spec. No migration.
- **Why a person:** it is an authorization rule, and the real grant set lives
  outside this repository.

### 9. How the file is delivered

- **Options:**
  - **(a) Asynchronous job through core's export flow, with a small export
    status page.** The POST answers `303` to a status page; the page shows
    preparing, ready, failed, or expired, and a `DownloadLink` when ready. The
    download action authorizes the export permission and ownership, then
    answers `303` to a five-minute signed URL; core streams the attachment.
  - **(b) Asynchronous job plus a link on the list page with a queued
    notice.** No status page, but the list must poll or be refreshed to
    discover readiness, and it holds export state.
  - **(c) A synchronous response that streams the PDF.** Simple, but a
    1,000-row PDF can exceed the 10-second request deadline and the list
    page's three-call budget (BE-16), and BE-18 stores large or slow exports.
  - **(d) Browser print, no server file.** See decision 2(d); it changes the
    outcome and bypasses the export flow.
- **Recommended:** (a), because BE-18 is not optional for a stored export:
  - the POST authorizes `:invoice, :export?`, claims the idempotency token,
    pre-checks the empty and over-cap cases, calls
    `Rafelo::Core::Export.build_for(viewer:, filename:)`, enqueues
    `InvoiceExportJob.perform_later(session.id, export.id)`, and answers `303`
    to the status page;
  - the job runs inside `with_viewer_session`, finds the row with
    `Export.readable_format.find(export_id)`, reads the pages with
    `job_budget` and `job_token_provider`, renders the PDF, and calls
    `attach!`;
  - the status page is a read page (props, schema, contract, copy) gated by
    the export permission and ownership;
  - the download route is a billing subclass of
    `Rafelo::Core::ExportsController` that checks the export permission and
    the row's owner before delegating to core's `303`-to-signed-URL action.
    The signed URL is made at click time and never appears in props or logs
    (BE-18, SEC-02);
  - `Rafelo::Core::ExportFilesController` streams as an attachment with
    `no-store` and the 50 MiB cap, and audits the download.
- **What changes:** two or three routes, the POST action, the job, a status
  page, the download controller, the `DownloadLink` usage (the component
  exists), and the tests. A different choice needs an ADR or a smaller
  request.
- **Why a person:** it is the viewer-facing delivery flow; BE-18 decides the
  storage and authorization shape, so departing from it is a decision.

### 10. Row cap and job call budget

- **Options:** (a) refuse a set above 1,000 with a translated message; (b)
  print the first 1,000 with a notice; (c) raise the job call budget; (d) add
  filters first so a viewer can narrow the set.
- **Recommended:** (a). Ten job calls × 100 rows = 1,000. The POST reads the
  total with a one-row query and refuses over the cap or an empty set before
  creating a row, so the viewer gets an immediate answer. The job re-checks
  the first page's reported total against the cap and marks the export failed
  if the set is over it. No upstream call runs inside a database transaction
  (BE-20). Fetch pages sequentially first; use
  `Rafelo::Core::Executor` only if the measured time needs it, because
  concurrency must stay inside the budget (BE-16). The job deadline is the
  core 30 seconds.
- **Failure state:** core's `core_exports` has no failure reason column. The
  recommended job rescues a render or upstream failure, sets
  `status: "failed"` on the BFF-owned row (no migration), and the status page
  shows a generic "Could not prepare the export; try again" message. If a
  person prefers not to add that status write, the page can show a generic
  "still preparing or failed" state until expiry; the trade-off is a worse
  message.
- **What changes:** the action's pre-check, the job's page guard and failure
  status, the copy, and the tests. (c) is a guard-file change; (d) is a
  product change to the list page. If the real data can already exceed 1,000,
  choose (b) or (d) before implementation.
- **Why a person:** the cap and the truncation policy are product decisions;
  raising a budget is a guard change.

### 11. Upstream contract and field allow-list

- **Options:** reuse the read page's contract, or add fields such as tax,
  payment, or a per-invoice status history.
- **Recommended:** reuse it. The list gateway expects an `items` envelope, a
  `pagination.total`, and a row with `id`, `number`, `customer.name`,
  `status`, `total_minor`, `currency`, and `issued_on`; the fixture carries
  it. The PDF prints only the number, customer name, status label, total, and
  issue date (CT-10), with the list's status labels. Confirm that the real
  upstream matches the fixture; the repository only holds the synthetic one.
  Two implementation checks: `total_minor` must be coerced or validated as an
  integer before summing, and a missing `pagination.total` changes the
  empty/cap check. Adding a field would also change the read page's
  allow-list, fixture, props, and schema.
- **What changes:** the gateway's list call and the PDF columns. A new field
  is a contract change to the read page too.
- **Why a person:** the real upstream truth is outside the repository.

### 12. Accessibility and archival requirements

- **Options:** (a) require a tagged PDF (PDF/UA); (b) accept an untagged
  document for v1 and record the choice; (c) require PDF/A for archival.
- **Recommended:** (a) if the chosen renderer produces tagged output at no
  extra cost (verify the pinned Grover/Chromium `tagged` option); otherwise
  (b) with the choice written in the PR. The app's WCAG 2.2 AA target (ADR-24)
  governs pages; a downloaded document is a separate commitment a person
  should make. PDF/A only if a records policy asks for it.
- **What changes:** the renderer option, the PDF test, and any notices. A
  tagged PDF changes the test: it asserts structure, not only visible text.
- **Why a person:** it is an accessibility and records commitment.

### 13. Retention, privacy, audit, and throttling

- **Options:** (a) use core's six-hour TTL and sweep; (b) keep the PDF longer;
  (c) email it; (d) archive it; (e) add a different audit or throttle.
- **Recommended:** (a). Keep the row bound to the viewer; do not email or
  archive it; rely on core's `event: "export"` audit on download, the
  five-minute signed URL, `no-store`, and the sweep. Throttle the POST with
  core's `throttle` macro (the example uses 30 per minute; a lower per-viewer
  limit is reasonable) and rely on core's existing download throttle
  (BE-12). Confirm that invoice data may leave the app as a PDF and that a
  six-hour copy is allowed by the privacy policy. `core_exports` is not an
  archive; a retention requirement needs a different store and an ADR.
- **What changes:** the throttle configuration, the copy, the tests, and the
  privacy/operations review.
- **Why a person:** it is a privacy and retention decision.

## Design under the recommended choices

This is what the implementation would look like if each recommendation is
accepted. It is not implemented by this pull request. The task skills for the
follow-up are `add-write-action` for the POST, `add-read-page` for the status
page, and `add-copy` for the `en`/`th` strings; no new design-system component
is needed because `DownloadLink` exists.

### A. Permission, routes, and contract

- Add `export` under `invoice` in
  `engines/billing/config/permissions.yml`; regenerate the Ruby constant in
  `engines/billing/app/public/rafelo_trials/billing/permissions.rb` and the
  TypeScript constant in
  `engines/billing/app/frontend/permissions.generated.ts` with
  `npm run permissions:generate`.
- Add `billing:invoice:export` to `config/grants.json` for the synthetic
  viewer (the grant catalog keeps it in step).
- Add `InvoicePolicy#export?` and a `capability` entry in
  `InvoicesIndexProps`, so the page's `can` map exposes the key (BE-03,
  CT-01, BE-25). Add the form token to the index props' `meta` and the page
  schema, because the POST is an idempotent write (BE-15); this is an additive
  contract change (CT-12).
- Routes:
  - `POST /billing/invoices/exports` → `invoices#export`;
  - `GET /billing/invoices/exports/:id` → `invoice_exports#show` (status page);
  - `GET /billing/invoices/exports/:id/download` → `invoice_exports#download`
    (the core-flow redirect).
- The list page gains a design-system `Button` that submits the export form
  with the form token; it renders only when the `can` map allows
  `billing:invoice:export`, and it carries a `testId` (FE-07, FE-09).
- The POST is throttled (BE-12) and authorizes before any upstream call
  (BE-01).

### B. The export request

1. Authorize `:invoice, :export?`.
2. Claim the form token through `Rafelo::Core::IdempotencyClaim` with the
   session id and viewer id, as `example_orders` does (BE-15).
3. Read the total with a one-row `list(page: 1, per_page: 1)` call. Refuse an
   empty set or a set over the cap with a translated flash and `303` back to
   the list; no export row is created.
4. Create the row and enqueue the job:

   ```ruby
   export = Rafelo::Core::Export.build_for(
     viewer: Rafelo::Core::Current.viewer,
     filename: "billing-invoices-#{Date.current.iso8601}.pdf"
   )
   InvoiceExportJob.perform_later(Rafelo::Core::Current.session.id, export.id)
   ```

   The arguments carry the session id and the export id, never a token
   (BE-19).

5. Answer `303 See Other` to the status page with a "queued" notice (BE-13).

### C. The job and the PDF

- `RafeloTrials::Billing::InvoiceExportJob < Rafelo::Core::ExportJob`; `perform`
  runs inside `with_viewer_session` and finds the row with
  `Rafelo::Core::Export.readable_format.find(export_id)`.
- It builds the gateway with `job_token_provider` and `job_budget`, fetches
  pages at `ListQuery.max_per_page` (100) until the reported total is reached
  or the 10-call budget is exhausted, and never starts an upstream call
  inside a transaction (BE-16, BE-20).
- It renders the PDF:
  - title at the top (the list title in the viewer's locale);
  - a table with the invoice number, customer, status, total, and issue date;
  - status labels reused from the list;
  - dates through `Rafelo::Core::DateFormatter`, so `th` is Buddhist Era
    (FE-20);
  - one total line per currency after the last row;
  - page numbers in the footer.
- It calls `attach!` with the PDF, the export's filename, and
  `content_type: "application/pdf"`, which marks the row ready and extends the
  expiry. `attach!` is idempotent for a second run, as core's spec proves.
- A failure marks the row `status: "failed"` and logs only the job class and
  ids (OPS-01); it does not fall back to the service token (SEC-10).
- A viewer who signs out mid-job stops at the next upstream call; the job
  discards the stop and leaves no failed execution (BE-19).

### D. Status page and download

- The status page is a read page with its own props, schema, and contract. It
  shows the filename, the state (preparing, ready, failed, expired), the
  expiry through core's formatted expiry (Buddhist Era in `th`), and a
  `DownloadLink` when the row is ready. It authorizes the export permission
  and the viewer's ownership.
- The download action is a billing subclass of
  `Rafelo::Core::ExportsController`; it checks the export permission and then
  delegates to core's action, which checks ownership and answers `303` to the
  five-minute signed URL. The signed URL is never placed in props, logs, or
  the database (BE-18, SEC-02).
- The file is streamed as an attachment with `no-store` and the 50 MiB cap;
  the core download controller audits the `export` event (OPS-08).

### E. Tests and evidence

- Request specs: a viewer without the export grant gets `403` and calls no
  upstream; the POST enqueues one job, creates one `core_exports` row, and
  answers `303`; a duplicate token replays the redirect; an empty or over-cap
  set is refused before a row is created; the status page refuses another
  viewer; the download action answers `303` to a signed URL, and another
  viewer cannot download.
- Job specs: the job reads every page within the 10-call budget, attaches a
  PDF, sets `format_version`, expires in six hours, and can run twice without
  a second attachment; a stopped session creates no failed execution; a
  render or upstream failure marks the row `failed`.
- PDF specs: extract the text and assert the title, the rows, the per-currency
  totals, and a Buddhist Era year under `th`; assert the total is at the end
  of the document, not on every page.
- Budget specs: the list page keeps its three-call budget; the job stays
  inside ten calls and the 30-second deadline; no N+1 query or per-row
  upstream call (TS-02).
- Copy: every new key exists in `en` and `th` (CT-08); the page's `can` map
  matches the policy (TS-02, `match_policy_capabilities`).
- `bin/check billing`, then `bin/ci`, green. The PR lists every guard-file
  change for a person: the `Gemfile` and lockfile, `package.json` and
  lockfile, `Dockerfile`, `.devcontainer/`, `THIRD_PARTY_NOTICES.md`, and the
  ADR for the renderer. A budget, ratchet, or baseline rise would need its own
  approval; this plan proposes none.

## Guard files and approvals

If the recommended renderer and font are accepted, the implementation changes
these protected, guarded, or person-owned paths. Each needs a person's
approval or decision in the pull request (ADR-32):

- `Gemfile` and `Gemfile.lock` (Grover and a PDF text test tool, or Prawn);
- `package.json` and `package-lock.json` (Puppeteer, if Chromium is chosen);
- `Dockerfile` and `.devcontainer/` (Node and Chromium in the runtime, or an
  OS font package);
- `THIRD_PARTY_NOTICES.md` (the font and any new library notice);
- a new ADR under `docs/architecture/10_decisions.md` for a framework-level
  renderer (WF-06).

No budget, ratchet, visual baseline, canary, or CI workflow is changed by
this plan.

## Risks and open questions

- Thai shaping is the main technical risk. Prawn cannot render it correctly
  today; Chromium can, at the cost of a browser in the runtime.
- The real upstream may not match the synthetic fixture, may not grant
  `billing:invoice:export`, or may not report `pagination.total`.
- `total_minor` is passed through untyped; summing without validation would
  raise or silently coerce.
- `core_exports` has no failure reason; the status page's failure message is
  generic unless a person accepts a status write or a kernel change.
- A 1,000-row cap may be too low or too high for real data; the list has no
  filters to narrow the set yet.
- The production image and CI time grow if Chromium is chosen; the download
  cap and the PDF's size must be measured.
- Previous rounds opened the same request as #97 and #127, with draft plans
  #98 and #129 on other bases. This plan is the round-10 re-plan on the
  current base; it does not reuse their paths or decisions.

## Related

- #139 — billing product module.
- #141 — read-only invoices page (the input to this export).
- #145 — this plan and its draft pull request.
- #97, #127 — earlier rounds' versions of the same request, kept for history.
