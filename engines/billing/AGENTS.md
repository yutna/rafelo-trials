# Billing module

Read the root AGENTS.md first. This module follows the app layering:
pages render one screen, containers own hooks and state, components
stay presentational, domain/ and forms/ are framework-free, and all
user-facing copy lives in config/locales.

It has an invoices page backed by the `api` upstream: a list, a create
form, and row deletion gated by the delete permission.
