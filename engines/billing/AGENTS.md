# RafeloTrials::Billing

A product module that owns invoices. Read the root AGENTS.md first.

- Kind: product module. It owns `/billing`, its registry entry, and the
  `billing` permission prefix.
- Dependencies: `core` and `design_system` only (ARCH-08).
- Public surface: the generated `Permissions` constants under
  `engines/billing/app/public/rafelo_trials/billing/` and `MODULE_NAME` in
  `engines/billing/app/frontend/public/` (ARCH-09).
- Pages: `billing/invoices/index` is a read-only, paginated list gated by
  `billing:invoice:read` (BE-03). It deletes an invoice from its row through
  `billing:invoice:delete` after a confirmation. Its gateway is private to
  this module (BE-06).
- The registry entry declares the navigation label and icon
  (`billing.nav.title`, `receipt`); navigation shows the module once its
  engine has a `root` route (ARCH-06).
