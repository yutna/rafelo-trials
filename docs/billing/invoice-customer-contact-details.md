# Customer contact details on the billing invoices list

Status: blocked on owner decisions. Tracking issue: #109.

This page records the plan and the open decisions. It does not decide them.

## Outcome

A viewer on `/billing/invoices` sees each customer's contact details next to
the customer name in the invoice row. Rails reads the values from the `api`
upstream through `InvoicesGateway`, maps them through the invoice value and
`InvoicesIndexProps`, and the React list renders them in the Customer cell.

## What the repository shows

- `engines/billing/spec/fixtures/upstream/invoices/index.json` is the only
  invoice list-response shape in the repository. Every item carries
  `customer: { id, name }` and no contact field.
- `engines/billing/app/gateways/rafelo_trials/billing/invoices_gateway.rb` maps
  only `customer.id` and `customer.name`.
- The app has no upstream API document, OpenAPI file, customer endpoint, or
  customers engine.
- The fixture is synthetic (TS-03); it records only what the page needs today,
  so it is not proof that the real upstream has no contact fields.
- Earlier rounds of this request in this repository (issues #54, #75, #95)
  answered email only from a flat `customer_email`. This round's recorded item
  nests `customer` and carries no email, so that answer cannot be transplanted
  without confirming the current upstream shape.

## Open decisions

1. **Which contact details, and what does the upstream return?** Decide which
   details to show (for example email, phone, postal address, or a subset) and
   give their exact keys and shape. Are they nested on each `GET /invoices`
   item (`customer: { email, phone }`) or flat (`customer_email`)? Are they
   already on the list response, or must the upstream add a field or endpoint
   first? An example response settles it.
2. **Who may see them?** Every viewer with `billing:invoice:read` sees the
   customer name today. Decide whether every contact detail is visible under
   that same grant, or whether a detail needs its own permission key or masking
   (BE-03, CT-10).
3. **What does a row show when a detail is missing or empty?** Hide the detail,
   or show a localized label? If a label, it must exist in `en` and `th`
   (CT-08), and the owner supplies the wording or approves it.
4. **Plain text or links?** Plain text needs no URL. A `mailto:` or `tel:` link
   is a server-built URL (ARCH-10); `Urls#mailto` and `Urls#tel` and the
   contact schemes in `isSafeUrl` already exist (FE-18), so a link is possible,
   but it changes what a click does in the browser.

## Proposed slice after the decisions

- Extend `Invoice`, `InvoicesGateway#invoice`, and `InvoicesIndexProps` with the
  confirmed fields, picked by allow-list (CT-10).
- Extend the invoices index Zod schema and regenerate the page contract
  additively (CT-12).
- Render the details in the Customer cell with a stable `testId` per detail
  (FE-09); add copy only for a decided missing-value label (CT-08). Use
  `@design_system/formatters` only where the decided value needs formatting
  (FE-11), and `Link` only for a decided contact link, with the href built by
  Rails (FE-18).
- Add the confirmed fields to the synthetic index fixture, and to every other
  fixture that carries an invoice item.
- Cover the props through the real gateway and props objects, and the row
  rendering in Vitest; keep the schema, SQL and upstream-call budget, props
  budget at the maximum page size, resolvable hrefs, and policy capability
  checks (TS-01, TS-02, TS-04).
- Run `bin/check billing` and `bin/ci`; change no guard file.

## Out of scope

- Implementing before the four decisions are answered.
- A new upstream endpoint or customer lookup unless the list response has no
  contact fields.
- A new permission or masking rule unless decision 2 chooses one.
- The new-invoice form and any page other than the billing invoices index.
- Sorting or filtering by a contact detail.
