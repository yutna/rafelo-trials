# RafeloTrials::Billing

The `billing` product module (ARCH-04). Its registry entry lives in
`engines/billing/config/module.rb` (ARCH-06), it depends only on
`engines/core` and `engines/design_system` (ARCH-08), and it exposes only its
public surface (ARCH-09). It has no pages, routes, or upstream calls yet;
invoices will live here later.
