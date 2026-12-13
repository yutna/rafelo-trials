# RafeloTrials::Billing

A product module that owns invoices. Read the root AGENTS.md first.

- Kind: product module. It owns `/billing`, its registry entry, and the
  `billing` permission prefix.
- Dependencies: `core` and `design_system` only (ARCH-08).
- Public surface: the generated `Permissions` constants under
  `engines/billing/app/public/rafelo_trials/billing/` and `MODULE_NAME` in
  `engines/billing/app/frontend/public/` (ARCH-09).
- Pages: `billing/invoices/index` is a paginated list gated by
  `billing:invoice:read` (BE-03); it shows the customer name and email and
  offers the new-invoice link only while `billing:invoice:create` is allowed.
  `billing/invoices/new` is the new-invoice form.
- Upstream: `InvoicesGateway` calls the `api` upstream (`GET /invoices`,
  `POST /invoices`, `DELETE /invoices/:id`) and maps rows to `Invoice` value
  objects. Fixtures live in
  `engines/billing/spec/fixtures/upstream/invoices/`.
- Writes: `POST /billing/invoices` validates shape in `InvoiceForm`, claims the
  form token through `IdempotencyClaim`, and answers 303 on success and on a
  validation failure (BE-13, BE-15). `DELETE /billing/invoices/:id` claims the
  form token and answers 303 back to the list.
- The registry entry declares the navigation label and icon
  (`billing.nav.title`, `receipt`); navigation shows the module now that its
  engine has a `root` route (ARCH-06).
