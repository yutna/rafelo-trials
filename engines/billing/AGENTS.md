# RafeloTrials::Billing

A product module that owns billing, currently the read-only invoice list.
Read the root `AGENTS.md` first. This module follows the app layering: pages
render one screen, containers own hooks and state, components stay
presentational, `domain/` and `forms/` are framework-free (OOP-04), and all
user-facing copy lives in `engines/billing/config/locales` (CT-08).

- Kind: product module. It owns its registry entry in
  `engines/billing/config/module.rb`, its routes, permissions, and pages.
- Pages: `billing/invoices/index` at `/<locale>/billing/invoices` (the module
  root) lists invoice number, customer name, status, total, and issue date
  from the `api` upstream `GET /invoices`, paginated and read-only.
- Permissions: `engines/billing/config/permissions.yml` declares
  `billing:invoice:read`; `InvoicePolicy#index?` requires it, and the Billing
  navigation entry appears only for a viewer who may read invoices.
- Gateway: `InvoicesGateway` is the only upstream caller (`upstream :api`,
  `token :viewer`) and maps rows into `Invoice` value objects;
  `InvoicesIndexProps` allow-lists the fields the page shows.
- Declared dependencies: `engines/core` and `engines/design_system` only
  (`engines/billing/package.yml`).
- Public surface: Ruby in `engines/billing/app/public/` and TypeScript in
  `engines/billing/app/frontend/public/` (`@billing/public/...`). Everything
  else in the engine is private (ARCH-09).
