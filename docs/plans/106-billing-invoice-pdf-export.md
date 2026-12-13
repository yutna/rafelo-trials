# Billing invoice list — PDF export plan

- Issue: #106
- Base: `round-8`
- Status: draft hand-over. The decisions below are **not made**; this pull
  request changes no code, gem, font, lockfile, or migration. A person decides
  each item, then the implementation follows in one or more pull requests
  (ADR-32).
- Prerequisite: #105, the read-only invoices page. The billing module on this
  branch has no list, no gateway, and no invoice data, so the export cannot be
  built or tried before that page exists.

## The request (the user's words)

> Add a PDF export of the billing invoice list, with a title and the invoice
> total at the bottom.

## Where the work starts

- `engines/billing` is a product-module shell: a registry entry, empty routes,
  the `billing:invoice:read` and `billing:invoice:create` permissions, and no
  pages or gateway. Its own `AGENTS.md` names the first slice as
  `bin/rails generate rafelo:page billing invoices`.
- #105 is open for that read-only list. This plan treats it as the
  prerequisite, not as part of #106.
- Core already owns the export shape: `Rafelo::Core::Export`,
  `Rafelo::Core::ExportJob`, the short-lived signed download, and the sweep
  job (BE-18). The example module shows the job and CSV side
  (`OrderExportJob`) but stops at a "queued" flash and has no download
  affordance; billing has to add one so the PDF is usable.
- There is no PDF renderer, font asset, or PDF-related gem in the repository.
  The only invoice data is the synthetic fixture under
  `engines/core/spec/fixtures/upstream/api/invoices/`; its envelope (`data`)
  differs from the example module's (`items`), so the upstream contract is an
  open input (decision 11).
- The upstream carries `total_minor`, `currency`, and `issued_on` per invoice,
  and the job budget is 10 upstream calls with a maximum page size of 100
  (`config/budgets.yml`, `Rafelo::Core::ListQuery::MAX_PER_PAGE`). That gives
  the 1,000-invoice ceiling in decision 10.

## Decisions for a person

The pull request description repeats these at the top. Recommended options are
prepared, not chosen.

| #   | Decision                               | Options                                                                                                               | Recommendation                                                                                      | Why a person (ADR-32)                                                                                                                         |
| --- | -------------------------------------- | --------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Scope and prerequisite                 | Export after #105 as its own issue; or fold the list into this outcome                                                | Keep #105 as the prerequisite, then the export                                                      | It changes what ships together (WF-01)                                                                                                        |
| 2   | PDF renderer and dependency            | (a) Headless Chromium through Grover/Ferrum; (b) Prawn plus `prawn-table`; (c) an external PDF service                | (a) for correct Thai shaping and HTML reuse, if the browser and image cost are accepted             | New dependency and likely framework-level library: ADR (WF-06); `Gemfile`, `Gemfile.lock`, `Dockerfile`, and `.devcontainer/` are guard files |
| 3   | Thai font and licence                  | Noto Sans Thai, Sarabun, another OFL font, or a licensed font                                                         | Noto Sans Thai or Sarabun, recorded in `THIRD_PARTY_NOTICES.md`                                     | A new licensed asset; with Chromium, another image guard change                                                                               |
| 4   | Invoices in the PDF                    | All invoices matching the current filter across all pages; only the current page; a fixed all-time set                | All matching the current filter, mirroring the existing CSV export                                  | A product rule the files do not state                                                                                                         |
| 5   | Meaning of the bottom total            | Sum of the printed invoices' stored `total_minor`; outstanding/unpaid; paid; tax-exclusive; excluding draft/cancelled | Sum of the printed invoices' stored totals, labelled "Total"                                        | The fixture has one `total_minor` but no tax or status semantics                                                                              |
| 6   | Multi-currency                         | One total line per currency; assume THB only; refuse a mixed export; convert to one currency                          | One line per currency, shown with its ISO code                                                      | Each invoice carries its own currency; the business rule is not in the code, and the app has no FX source                                     |
| 7   | Title and subtitle copy                | A fixed title; the list page's title; a title with the filter and generation date                                     | The list page's title plus the filter label and generation date                                     | User-facing copy, and the list page's title does not exist yet                                                                                |
| 8   | Who may export                         | Reuse `billing:invoice:read`; or add `billing:invoice:export`                                                         | Add `billing:invoice:export`, matching the example module                                           | Changes what a viewer may do and needs the upstream grant; the key is not in `config/grants.json` today                                       |
| 9   | Delivery of the finished PDF           | Async job plus a download affordance; or synchronous generation and an immediate download                             | Async job plus a small billing export route/affordance; sync only if the person wants a single page | User-visible workflow; the core flow is async, but the example has no download link                                                           |
| 10  | Row cap and over-budget behaviour      | Refuse a filtered set above 1,000 with a message; cap at 1,000 with a notice; raise the job budget                    | Refuse above 1,000 and tell the viewer to narrow the filter                                         | User-visible behaviour; a budget rise is a person's decision                                                                                  |
| 11  | Upstream contract and field allow-list | The endpoint, envelope (`data` or `items`), pagination/filter/sort keys, and the fields a viewer may see              | Use only the fields the approved list page shows; do not add fields in the PDF                      | The upstream is undocumented here; CT-10 needs a chosen allow-list                                                                            |

If the PDF must be tagged and accessible (PDF/UA), say so with decision 2: the
renderer's accessibility support is part of that choice. The app targets WCAG
2.2 AA (ADR-24); whether a downloaded PDF must be tagged is a separate call a
person should make.

## Proposed slices

The file list below assumes the recommended options. Each decision changes the
marked part; none of it is implemented by this pull request.

### Slice A — the invoice list (prerequisite, #105)

Tracked by #105, not by #106. It starts from
`bin/rails generate rafelo:page billing invoices --actions=index` and fills the
read slice: gateway, `Invoice` value object, index props, schema, page, screen,
container, list component, copy, request spec, and fixtures. The export needs
three things from it:

- a stable way to read the filtered list, so the export can reuse the same
  gateway query (BE-06);
- the columns and status labels the PDF will print, so the PDF does not grow a
  second field list (CT-10);
- the list title copy that decision 7 can reuse (CT-08).

### Slice B — the PDF export (#106)

**B1. Permission and trigger.**
If decision 8 adds the key, `engines/billing/config/permissions.yml` gets
`export` under `invoice`, `npm run permissions:generate` rewrites the Ruby and
TypeScript constants, and `config/grants.json` gets
`billing:invoice:export` for the drift and e2e specs. The list page's `can`
map declares the key (CT-01), and the export control is absent without it.

The action is a POST next to the list (`post "invoices/export"`), because it
changes state (BE-13). It authorizes `export?`, takes the filter and the form
token, runs `Rafelo::Core::IdempotencyClaim` around
`Rafelo::Core::Export.build_for`, enqueues the job with the session id, the
export id, and the filter, and answers 303 to the list with the queued notice
(BE-15). A duplicate POST with the same token enqueues once.

**B2. The job and the data.**
`InvoiceExportJob < Rafelo::Core::ExportJob` follows `OrderExportJob`
(BE-18, BE-19): `with_viewer_session`, a gateway built with the job token
provider, `ListQuery` with `per_page: 100`, one call per page until the
reported total, and the job call budget. After the first page it can compare
the reported total with the 1,000 ceiling from decision 10 and stop with a
translated message instead of exhausting the budget.

The job wraps the render in the session's locale, because the PDF title, dates,
status labels, and total label are localized. A small billing value object sums
in minor units per currency, using `Rafelo::Core::Money.exponent` for the
display precision (decision 6), so the total is not computed in a template.
Dates go through
`Rafelo::Core::DateFormatter` (FE-20), never `strftime` in the PDF code. The
file is attached with `content_type: "application/pdf"` and an ISO-Gregorian
filename such as `invoices-2026-12-13.pdf`.

**B3. The renderer.**
The renderer is the only place that changes with decision 2. Keep it behind one
billing object (for example `InvoicePdf`) with a single `render` call that
takes the invoices, the locale, the title, and the total lines, and returns an
IO or a string. The job and its tests then depend on that object, not on a gem.

- Chromium: a dedicated Rails view with inline print CSS and a table header
  that repeats; A4, margins, page numbers, and a footer. The font is installed
  in the image (decision 3).
- Prawn: `prawn-table`, an embedded Thai font, and a repeatable header; Thai
  shaping has to be proven in a spec before the rest of the slice is built.
- External service: a gateway for the service and a secret; the PDF never leaves
  the export job's viewer session.

The layout carries the title at the top, the table, and the total line or lines
at the very bottom, exactly as requested.

**B4. Delivery.**
The export row is bound to the viewer. After creating it, the action redirects
to the list with the export id in the query, so a refresh keeps it; the
controller looks the row up for the viewer, and the index props expose a
download link when it is ready or a short "preparing" state while it is
pending. A small billing controller inheriting
`Rafelo::Core::ExportsController` (the pattern the dummy engine uses) exposes
`GET /billing/invoices/exports/:id`; it authorizes ownership and hands over to
the existing 303 to the signed URL (BE-18). There is no migration and no new
endpoint. If decision 9 chooses a separate exports page instead, that is a
small extra read slice and needs its own props, schema, copy, and spec.

**B5. Copy and formatting.**
`en` and `th` get the title, subtitle, total label(s), status labels, export
button, queued notice, pending notice, and the over-cap message (CT-08). The
list page and the PDF share the status and total keys. `npm run i18n:generate`
writes the generated JSON. Money presentation (currency code or symbol,
decimals, separators) is part of decision 6; the server formatter lives in
billing because the design system formatters are frontend-only.

**B6. Tests and checks.**

- Request spec: the list schema and budgets at the maximum page size, the
  `can` map, the export POST (permission refusal, 303, one enqueue per token,
  bad token), and the download authorization (another viewer gets the hidden
  not-found answer).
- Job spec: a fake gateway returns two pages; a fake renderer records its
  arguments; assert every page was read, the total was passed, the attachment
  has the PDF type, the expiry was reset, and no query beyond the session
  reads (the pattern in `engines/example_orders/spec/order_export_job_spec.rb`).
- Renderer spec: render a real PDF with a known invoice set and assert its text
  contains the title, the numbers, and the total; assert the Thai Buddhist Era
  year in `th`. This spec needs the chosen renderer's runtime in the test
  image, which decision 2 covers.
- Value-object spec: the per-currency total, including several invoices and,
  if chosen, several currencies.
- Playwright: the export control is visible only with the permission and the
  queued notice appears; the bytes are covered by the RSpec specs (TS-01).
- `bin/check billing`, then `bin/ci`. Regenerate the permissions, i18n, and
  page contracts with their `:generate` scripts and commit the outputs.

### Slice C — the decision record and the image

If decision 2 is a framework-level library (the recommended Chromium and the
Prawn option both are), the implementation pull request adds the required ADR
to `docs/architecture/10_decisions.md` with the renderer, licence, font, image
impact, and test strategy, and updates `THIRD_PARTY_NOTICES.md`. The guard-file
changes are named in the pull request description for a person to approve.

## Guard files and approvals

This pull request changes none. The implementation can touch:

- `Gemfile`, `Gemfile.lock` — a new gem (CODEOWNERS).
- `Dockerfile`, `.devcontainer/` — Chromium, OS fonts, image digest
  (CODEOWNERS; OPS-09).
- `config/budgets.yml` — only if decision 10 raises the job budget
  (CODEOWNERS).
- `docs/architecture/10_decisions.md` — an ADR, which a person decides
  (ADR-32).
- `config/grants.json` and `engines/billing/config/permissions.yml` — a
  permission change, not a guard file, but it changes authorization and
  depends on the upstream grant.
- `THIRD_PARTY_NOTICES.md` — the renderer and font licences.

No budget, ratchet, baseline, or guard is loosened to make the slice pass. If
a guard fails, the cause is fixed in the code (ADR-32).

## Risks and open questions

- The list does not exist yet; starting the export first would duplicate the
  gateway and the field list. #105 avoids that.
- Chromium in the production image is a real cost: image size, memory, and a
  process per render. A pure-Ruby renderer avoids the image cost but may
  misplace Thai marks; the renderer spec should settle it before the slice.
- The 1,000-invoice ceiling is a budget result, not a product limit. If the
  business needs more, an upstream totals/summary endpoint is the cheap route;
  raising the job budget is a person's decision.
- The upstream envelope is open. The core fixture uses `data`; the example
  gateway expects `items`. The gateway cannot be finished until decision 11.
- The example's export has no download link. B4 adds one; if a person wants
  only the queued flash, the request is not usable end to end.
- A PDF is a snapshot: it can be stale by the time it downloads. Decision 7's
  generation date makes that visible; a freshness label is copy, not a new
  data source.

## Definition of done

- The list slice (#105) is merged and the export builds on its gateway and
  field list.
- The chosen renderer, font, permission, total definition, currency rule,
  title copy, delivery, and cap are recorded in the pull request and, where
  required, the ADR and notices.
- Every new string exists in `en` and `th`; generated files are regenerated.
- The page and job budgets hold at the maximum size; the PDF text spec proves
  the title, the rows, the total, and the Thai year.
- `bin/check billing` and `bin/ci` are green; a guard-file change is approved
  by a person, not by the author.

## References

| Rule                       | Where it applies                                                                                                           |
| -------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| ARCH-05, ARCH-08, ARCH-09  | Billing owns the export; core is used through its public surface; no new engine dependency without a declared graph change |
| ARCH-13                    | The PDF lives in Active Storage, not on the host                                                                           |
| BE-01, BE-03               | Controller action shape and permission constants                                                                           |
| BE-06                      | The gateway stays the only upstream caller                                                                                 |
| BE-13, BE-15               | The POST, 303, form token, and idempotency claim                                                                           |
| BE-16                      | The job stays within its call budget; concurrency only through the executor                                                |
| BE-18, BE-19               | Export job, Active Storage, signed download, viewer session                                                                |
| CT-01, CT-08, CT-10        | Page envelope and `can` keys, every locale, the field allow-list                                                           |
| FE-01, FE-07, FE-09, FE-11 | Page layers, design-system controls, test ids, formatters                                                                  |
| FE-20                      | Dates in `th` are Buddhist Era; the wire stays Gregorian                                                                   |
| OOP-05                     | No class instances in props                                                                                                |
| SEC-02, SEC-10             | No tokens in props or logs; the job uses the viewer session                                                                |
| TS-01–TS-04                | Test level, page budgets, no network, selectors                                                                            |
| WF-01, WF-02, WF-06        | One outcome per issue, one issue per pull request, a new dependency/ADR                                                    |
