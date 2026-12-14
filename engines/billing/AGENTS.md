# RafeloTrials::Billing

The billing product module. It will own invoices; today it has no pages, no
routes of its own, no gateways and no upstream calls. Read the root AGENTS.md
first. Pages render one screen, containers own hooks and state, components
stay presentational (FE-01), domain/ and forms/ are framework-free (OOP-04),
and all user-facing copy lives in config/locales (CT-08).

- It depends on `core` and `design_system` only, declared in
  `engines/billing/package.yml`, and uses each through its public surface
  (ARCH-08, ARCH-09).
- `engines/billing/config/module.rb` is its registry entry: the `/billing`
  path, the `billing` permission prefix, and the nav label and `receipt` icon.
  Core shows the nav item once the engine has a `root` route and the viewer
  can read the prefix; the module generator adds `root` with the first index
  page (ARCH-06, GEN-02).
- `engines/billing/config/permissions.yml` stays empty until its first page
  declares a resource. That page adds the grant and the generated permission
  constant (BE-03).
- Its Ruby public surface is `engines/billing/app/public/` and its TypeScript
  public surface is `engines/billing/app/frontend/public/`; another engine
  reaches billing only through those paths (ARCH-09).
