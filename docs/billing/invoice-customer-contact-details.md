# Customer contact details on the billing invoices list

Status: implemented. Tracking issue: #109.

The owner answered the four decisions below on 13 December 2026. The questions
stay in this page with their answers as the record.

## Outcome

Every viewer with `billing:invoice:read` sees the customer's email next to the
customer name on `/billing/invoices`. The upstream adds a flat `customer_email`
to every `GET /invoices` item; Rails maps it through `InvoicesGateway` and
`InvoicesIndexProps`, and the React list renders it as plain text in the
Customer cell.

## Decisions

1. **Which contact details, and what does the upstream return?** Email only.
   The upstream adds a flat `customer_email` to each `GET /invoices` item, so
   no new endpoint or nested `customer.email` is read.
2. **Who may see them?** Every viewer with `billing:invoice:read`. No new
   permission key and no masking.
3. **What does a row show when a detail is missing or empty?** Nothing special:
   the upstream guarantees the value is present and non-empty, so there is no
   placeholder and no missing-value behaviour.
4. **Plain text or links?** Plain text. No `mailto:` or `tel:` link, and no
   safe-URL policy change.

## What the repository showed before the change

- `engines/billing/spec/fixtures/upstream/invoices/index.json` carried
  `customer: { id, name }` and no contact field on any item.
- `engines/billing/app/gateways/rafelo_trials/billing/invoices_gateway.rb`
  mapped only `customer.id` and `customer.name`.
- The app has no upstream API document, OpenAPI file, customer endpoint, or
  customers engine.
- The fixture is synthetic (TS-03); it records only what the page needs today,
  so it is not proof that the real upstream has no contact fields.
- Earlier rounds of this request in this repository (issues #54, #75, #95)
  answered email only from a flat `customer_email`.

## Delivered slice

- `InvoicesGateway::Invoice` and `InvoicesGateway#invoice` read the flat
  `customer_email` field and keep it beside `customer_name`.
- `InvoicesIndexProps` exposes it as `customerEmail`, picked by allow-list
  (CT-10).
- The invoices index Zod schema and generated page contract gain the field
  additively (CT-12).
- The Customer cell renders the email under the name with a stable `testId`
  (FE-09), as plain text.
- Every synthetic invoice item in the index fixture carries a synthetic
  `customer_email`; no real address is recorded (BE-08).
- The request spec proves the `customerEmail` prop through the real gateway and
  props object, and the Vitest component spec proves the rendered email
  (TS-01, TS-02, TS-04).

## Out of scope

- A new upstream endpoint or customer lookup.
- A new permission or masking rule.
- The new-invoice form and any page other than the billing invoices index.
- Sorting or filtering by a contact detail.
