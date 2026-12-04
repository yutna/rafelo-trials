# Billing module

Read the root AGENTS.md first. This engine is a product module: it owns its
registry entry, routes, pages, and permissions; it is not a domain engine.

- The registry entry is `engines/billing/config/module.rb`: key `billing`, path
  `/billing`, permission prefix `billing`, and the navigation metadata (label
  key `billing.nav.title`, icon `receipt`) (ARCH-06).
- It depends only on `engines/core` and `engines/design_system` (ARCH-08). A
  new dependency is a guard change a person approves.
- Anything another engine needs goes through `engines/billing/app/public/`
  (Ruby) or `engines/billing/app/frontend/public/` (TypeScript, imported as
  `@billing/public/...`); everything else is private (ARCH-09).
- Permissions are the `billing` prefix declared in
  `engines/billing/config/permissions.yml`; use the generated constants, never
  string keys (BE-03).
- Follow the app layering: a page renders one screen, containers own hooks and
  state, components stay presentational, `domain/` and `forms/` stay
  framework-free, and every user-facing string lives under
  `engines/billing/config/locales` (FE-01, OOP-04, CT-08).

The module's invoice list lives at `/billing` (also `/billing/invoices`), is
gated by `billing:invoice:read`, and reads `GET /invoices` through
`RafeloTrials::Billing::InvoicesGateway`. It lists invoice number, customer
name and email, status, total, and issue date. The email is the flat
`customer_email` the `GET /invoices` list response carries for every invoice.
A viewer with `billing:invoice:create` can open `/billing/invoices/new` and
create through `POST /invoices`. A viewer with `billing:invoice:delete` can
delete a row after the confirmation dialog and `DELETE /invoices/:id`. The
module's `root` route
is what makes its navigation entry resolve (GEN-02, ARCH-06).
