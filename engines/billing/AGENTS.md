# Billing module

A product module (`RafeloTrials::Billing`, `@billing/`) that owns invoices. It
has a registry entry, its own permission manifest, the paginated
`billing/invoices/index` page, and the `billing/invoices/new` form; the gateway
it reads and writes through is private to this module (BE-06).

Read the root AGENTS.md first. This module follows the app layering:
pages render one screen, containers own hooks and state, components
stay presentational, domain/ and forms/ are framework-free, and all
user-facing copy lives in config/locales.

- Kind: product module; it owns routes, pages, and its registry entry
  (`engines/billing/config/module.rb`, ARCH-06).
- Dependencies: `engines/core` and `engines/design_system` only, declared in
  `engines/billing/package.yml` (ARCH-08).
- Public surface: `engines/billing/app/public/` (the generated permission
  constants) and `engines/billing/app/frontend/public/` (ARCH-09).
- Permissions: `engines/billing/config/permissions.yml` declares the `billing`
  prefix; its constants come from `npm run permissions:generate` (BE-03).
- Pages: `billing/invoices/index` is paginated by the upstream and gated by
  `billing:invoice:read`; it deletes an invoice from its row through
  `billing:invoice:delete` after a confirmation. `billing/invoices/new`
  creates an invoice and is gated by `billing:invoice:create`.
