# RafeloTrials::Billing

The billing product module. It owns invoices and serves the invoices index at
`/billing`, where a viewer with the delete grant can delete an invoice from its
row after confirming. Read the root AGENTS.md first. Pages render one screen,
containers own hooks and state, components stay presentational (FE-01),
domain/ and forms/ are framework-free (OOP-04), and all user-facing copy lives
in config/locales (CT-08).

- It depends on `core` and `design_system` only, declared in
  `engines/billing/package.yml`, and uses each through its public surface
  (ARCH-08, ARCH-09).
- `engines/billing/config/module.rb` is its registry entry: the `/billing`
  path, the `billing` permission prefix, and the nav label and `receipt` icon.
  Core shows the nav item once the engine has a `root` route and the viewer
  can read the prefix (ARCH-06, GEN-02). The invoices index supplies that
  `root` route.
- `engines/billing/config/permissions.yml` declares `billing:invoice:read`,
  `billing:invoice:create`, and `billing:invoice:delete`; `InvoicePolicy`
  gates the page, the create flow, and deleting a row on their generated
  constants (BE-03). InvoicesGateway is the only upstream caller and maps each
  row into the private `Invoice` value object (BE-06).
- Its Ruby public surface is `engines/billing/app/public/` and its TypeScript
  public surface is `engines/billing/app/frontend/public/`; another engine
  reaches billing only through those paths (ARCH-09).
