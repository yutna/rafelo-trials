# RafeloTrials::Billing

The billing product module. Read the root AGENTS.md first. It owns the
`billing` registry entry and permission prefix and will later own invoices; it
has no pages or upstream calls yet.

It follows the app layering: pages render one screen, containers own hooks and
state, components stay presentational (FE-01), domain/ and forms/ are
framework-free (OOP-04), and all user-facing copy lives in config/locales
(CT-08). Declare only the engines it uses (ARCH-08), and expose its own surface
through `engines/billing/app/public/` and
`engines/billing/app/frontend/public/` (ARCH-09).
