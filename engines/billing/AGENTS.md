# RafeloTrials::Billing

A product module that owns billing: the invoice list and row deletion. Read the
root `AGENTS.md` first. This module follows the app layering: pages render one
screen, containers own hooks and state, components stay presentational,
`domain/` and `forms/` are framework-free (OOP-04), and all user-facing copy
lives in `engines/billing/config/locales` (CT-08).

- Kind: product module. It owns its registry entry in
  `engines/billing/config/module.rb`, its routes, permissions, and pages.
- Pages: `billing/invoices/index` at `/<locale>/billing/invoices` (the module
  root) lists invoice number, customer name and email, status, total, and issue
  date from the `api` upstream `GET /invoices`, paginated. The email is the flat
  `customer_email` the `GET /invoices` list response carries for every invoice.
  Each row offers a delete control with a confirmation dialog when the viewer
  may delete invoices.
- Permissions: `engines/billing/config/permissions.yml` declares
  `billing:invoice:read` and `billing:invoice:delete`; `InvoicePolicy#index?`
  requires read and `#destroy?` requires delete. The Billing navigation entry
  appears only for a viewer who may read invoices, and the row delete control
  only for a viewer who may delete them.
- Gateway: `InvoicesGateway` is the only upstream caller (`upstream :api`,
  `token :viewer`), maps list rows into `Invoice` value objects, and sends
  `DELETE /invoices/:id`; `InvoicesIndexProps` allow-lists the fields the page
  shows.
- Declared dependencies: `engines/core` and `engines/design_system` only
  (`engines/billing/package.yml`).
- Public surface: Ruby in `engines/billing/app/public/` and TypeScript in
  `engines/billing/app/frontend/public/` (`@billing/public/...`). Everything
  else in the engine is private (ARCH-09).
