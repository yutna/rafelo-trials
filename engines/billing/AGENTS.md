# RafeloTrials::Billing

A product module that will own invoices. Read the root AGENTS.md first.

- Kind: product module. It owns `/billing`, its registry entry, and the
  `billing` permission prefix.
- Dependencies: `core` and `design_system` only (ARCH-08).
- Public surface: the generated `Permissions` constants under
  `engines/billing/app/public/rafelo_trials/billing/` and `MODULE_NAME` in
  `engines/billing/app/frontend/public/` (ARCH-09).
- No pages, routes, upstream calls, or upstream fixtures yet. Add a page with
  `rafelo:page billing invoices` and declare its permissions under the
  `billing` prefix (BE-03).
- The registry entry declares the navigation label and icon
  (`billing.nav.title`, `receipt`); navigation shows the module once its
  engine has a `root` route (ARCH-06).
