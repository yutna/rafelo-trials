# Billing module

A product module (`RafeloTrials::Billing`, `@billing/`) that will own invoices.
It has a registry entry, an empty route set, and its own permission manifest,
but no pages and no upstream calls yet; the first slice is
`bin/rails generate rafelo:page billing invoices`.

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
- No gateway and no upstream yet: when the first page reads invoices, the
  gateway is private to this module (BE-06).
