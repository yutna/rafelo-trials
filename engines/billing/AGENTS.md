# RafeloTrials::Billing

A product module that will later own invoices. Read the root `AGENTS.md`
first. This module follows the app layering: pages render one screen,
containers own hooks and state, components stay presentational, `domain/` and
`forms/` are framework-free (OOP-04), and all user-facing copy lives in
`engines/billing/config/locales` (CT-08).

- Kind: product module. It owns its registry entry in
  `engines/billing/config/module.rb`, its routes, permissions, and pages.
- Declared dependencies: `engines/core` and `engines/design_system` only
  (`engines/billing/package.yml`).
- Public surface: Ruby in `engines/billing/app/public/` and TypeScript in
  `engines/billing/app/frontend/public/` (`@billing/public/...`). Everything
  else in the engine is private (ARCH-09).
- No pages, resource routes, gateways, or upstream calls yet. The registry
  entry carries the navigation metadata (label "Billing", icon `receipt`) and
  the permission prefix `billing`; `engines/billing/config/permissions.yml`
  is `billing: {}`
  and the engine has no `root` route, so the module stays out of visible
  navigation until its first `index` page declares a resource and adds `root`
  (ARCH-06, GEN-01, GEN-02).
