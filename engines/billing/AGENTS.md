# Billing module

`engines/billing` is a product module (ARCH-04). Read the root AGENTS.md
first and load the task skill the work matches (`add-read-page`,
`add-write-action`, `add-copy`).

- Kind: product module. It owns the billing product area and its invoices
  page.
- Declared dependencies: `engines/core` and `engines/design_system` only
  (`engines/billing/package.yml`, ARCH-08). A new dependency is a guard
  change.
- Registry entry: `engines/billing/config/module.rb` declares key `billing`,
  path `/billing`, permission prefix `billing`, and navigation label key
  `billing.nav.title` with icon `receipt` (ARCH-06). Its `root` route is
  `billing/invoices/index`, so the navigation entry shows to viewers with
  `billing:invoice:read`.
- Permissions: `engines/billing/config/permissions.yml` declares
  `billing:invoice:read` and `billing:invoice:delete` (BE-03). Never hand-write
  permission keys; change the manifest through the page generator or the
  manifest itself and regenerate the constants.
- Public surface: reusable Ruby and TypeScript live under
  `engines/billing/app/public/rafelo_trials/billing/` and
  `engines/billing/app/frontend/public/` (ARCH-09).
- Upstreams: the `api` upstream through `InvoicesGateway` (`GET /invoices` and
  `DELETE /invoices/:id`); fixtures live under
  `engines/billing/spec/fixtures/upstream/api/invoices/` (ARCH-02, BE-06,
  TS-03).
- Copy: user-facing strings live in `engines/billing/config/locales/en.yml`
  and `engines/billing/config/locales/th.yml`, then run
  `npm run i18n:generate` (CT-08).

`engines/example_orders` remains the example for the deeper flows (forms,
conflict, export); the invoices page here is the reference for a read slice
with row deletion.
