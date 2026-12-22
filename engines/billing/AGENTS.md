# Billing module

`RafeloTrials::Billing` is a product module. Its registry entry in
`engines/billing/config/module.rb` declares key `billing`, path `/billing`,
permission prefix `billing`, and navigation metadata (label key
`billing.nav.title`, icon `receipt`).

- Its declared dependencies are `engines/core` and `engines/design_system`.
- Its public surface is `engines/billing/app/public/` and
  `engines/billing/app/frontend/public/`; everything else is private.
- It has no pages, routes, permission resources, gateways, or upstream calls
  yet. Its first page will declare its resource and actions in
  `engines/billing/config/permissions.yml` and add the engine's `root` route.

Read the root AGENTS.md first. This module follows the app layering:
pages render one screen, containers own hooks and state, components
stay presentational, domain/ and forms/ are framework-free, and all
user-facing copy lives in config/locales.
