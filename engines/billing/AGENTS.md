# Billing module

`RafeloTrials::Billing` is a product module. Its registry entry in
`engines/billing/config/module.rb` declares key `billing`, path `/billing`,
permission prefix `billing`, and navigation metadata (label key
`billing.nav.title`, icon `receipt`).

- Its declared dependencies are `engines/core` and `engines/design_system`.
- Its public surface is `engines/billing/app/public/` and
  `engines/billing/app/frontend/public/`; everything else is private.
- It has an invoices index page at the engine's `root` route and
  `/billing/invoices`, gated by the `billing:invoice:read` permission declared
  in `engines/billing/config/permissions.yml`. A viewer with
  `billing:invoice:delete` can delete an invoice from its row after confirming.
  The gateway in `engines/billing/app/gateways/` calls the `api` upstream's
  `invoices` endpoint (`GET /invoices`, `POST /invoices`, and
  `DELETE /invoices/:id`).
- It has an invoice create slice at `/billing/invoices/new` and
  `POST /billing/invoices`, gated by `billing:invoice:create`. The form asks
  for customer name, status (`open`, `paid`, or `cancelled`), and total minor
  units (THB); saving redirects to the list with a notice, and invalid input or
  an upstream `422` redirects back to the form with translated field errors.
- It has no show page, edit/update action, or export.

Read the root AGENTS.md first. This module follows the app layering: pages
render one screen, containers own hooks and state, components stay
presentational, domain/ and forms/ are framework-free, and all user-facing copy
lives in config/locales.
