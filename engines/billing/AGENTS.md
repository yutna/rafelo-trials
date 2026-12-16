# Billing module

`engines/billing` is a product module (ARCH-04). Read the root AGENTS.md
first and load the task skill the work matches (`add-read-page`,
`add-write-action`, `add-copy`).

- Kind: product module. It owns the billing product area, starting with the
  read-only invoices index at `/billing/invoices` (its `root` route).
- Declared dependencies: `engines/core` and `engines/design_system` only
  (`engines/billing/package.yml`, ARCH-08). A new dependency is a guard
  change.
- Registry entry: `engines/billing/config/module.rb` declares key `billing`,
  path `/billing`, permission prefix `billing`, and navigation label key
  `billing.nav.title` with icon `receipt` (ARCH-06). The invoices index is its
  `root` route, so the module appears in visible navigation when the viewer
  has `billing:invoice:read`.
- Permissions: `engines/billing/config/permissions.yml` declares the
  `invoice` resource with `read` (BE-03). Declare resources and actions
  through the page generator; never hand-write permission keys or add a
  placeholder resource.
- Public surface: reusable Ruby and TypeScript live under
  `engines/billing/app/public/rafelo_trials/billing/` and
  `engines/billing/app/frontend/public/` (ARCH-09).
- Upstreams: `api` through `InvoicesGateway` (`GET /invoices`), with fixtures
  under `engines/billing/spec/fixtures/upstream/api/invoices/` (ARCH-02,
  BE-06, TS-03). Add further gateways and fixtures through the page workflow.
- Copy: user-facing strings live in `engines/billing/config/locales/en.yml`
  and `engines/billing/config/locales/th.yml`, then run
  `npm run i18n:generate` (CT-08).

Until this module has its own exemplar, `engines/example_orders` shows the
same layering end to end.
