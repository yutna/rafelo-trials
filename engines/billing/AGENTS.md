# RafeloTrials::Billing

A product module that owns billing, currently the invoice list and create form.
Read the root `AGENTS.md` first. This module follows the app layering: pages
render one screen, containers own hooks and state, components stay
presentational, `domain/` and `forms/` are framework-free (OOP-04), and all
user-facing copy lives in `engines/billing/config/locales` (CT-08).

- Kind: product module. It owns its registry entry in
  `engines/billing/config/module.rb`, its routes, permissions, and pages.
- Pages: `billing/invoices/index` at `/<locale>/billing/invoices` (the module
  root) lists invoice number, customer name, status, total, and issue date
  from the `api` upstream `GET /invoices`, paginated and read-only; the index
  offers a new-invoice link only when the viewer may create.
  `billing/invoices/new` at `/<locale>/billing/invoices/new` renders customer
  name, status (`open`, `paid`, or `cancelled`), and total (THB major units),
  and `POST /<locale>/billing/invoices` validates and creates through
  `POST /invoices`, redirecting `303` to the invoice list.
- Permissions: `engines/billing/config/permissions.yml` declares
  `billing:invoice:read` and `billing:invoice:create`; `InvoicePolicy#index?`
  requires read and `#new?`/`#create?` require create. The Billing navigation
  entry appears only for a viewer who may read invoices.
- Gateway: `InvoicesGateway` is the only upstream caller (`upstream :api`,
  `token :viewer`) and maps rows into `Invoice` value objects;
  `InvoicesIndexProps` and `InvoicesNewProps` allow-list the fields each page
  receives.
- Declared dependencies: `engines/core` and `engines/design_system` only
  (`engines/billing/package.yml`).
- Public surface: Ruby in `engines/billing/app/public/` and TypeScript in
  `engines/billing/app/frontend/public/` (`@billing/public/...`). Everything
  else in the engine is private (ARCH-09).
