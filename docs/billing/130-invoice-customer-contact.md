# Invoice customer contact details

Issue: #130. Request, in the user's words:

> On the billing invoices page, show the customer's contact details next to
> their name.

The answers below are the supervisor's decisions. The implementation lands in
the same pull request: the gateway, the committed fixture, the props
allow-list, the page schema and generated contract, the list component, and
the tests.

## Answers

1. **Contact details and upstream shape:** email only, a flat `customer_email`
   on every `GET /invoices` item. Not a nested customer object, not phone, not
   address. The fixture gains `customer_email`; there is no customer endpoint
   and no per-row call.
2. **Who may see it:** every viewer with `billing:invoice:read`. No new
   permission, no masking, and the page's `can` map stays empty.
3. **Missing values:** the upstream guarantees a value on every item, so the
   schema field is non-nullable and there is no placeholder or absence copy.
4. **Link or plain text:** plain text. No `mailto:`/`tel:` href, no safe-URL
   change.
5. **Placement:** the same Customer cell, the name first and the email line
   beneath.

## What the page is

`billing/invoices/index` (#123) is a read-only, paginated list gated by
`billing:invoice:read`.

- Gateway: `engines/billing/app/gateways/rafelo_trials/billing/invoices_gateway.rb`
  maps one upstream row to a frozen `Invoice` value object with `id`, `number`,
  `customer_name`, `customer_email`, `status`, `total_minor`, `currency`, and
  `issued_on`.
- Props: `engines/billing/app/props/rafelo_trials/billing/invoices_index_props.rb`
  allow-lists those fields into `data.items`; `can` stays `{}`.
- Schema: `engines/billing/app/frontend/pages/invoices/index.schema.ts` is
  strict; `customerEmail` is `z.email()`. The generated contract is
  `engines/billing/config/contracts/pages/invoices/index.json`.
- UI: `engines/billing/app/frontend/components/invoices/list.tsx` renders one
  Customer cell per row: the name, then the email in a quieter line. Each value
  has a `data-testid`.
- Fixture: `engines/billing/spec/fixtures/upstream/invoices/index.json` has a
  `customer_email` on every item, for example `customer.1@example.test`.

## Constraints the files fix

- **One upstream call per page.** The request makes one `GET /invoices`;
  `config/budgets.yml` allows three `api` calls per request (BE-16). There is no
  per-invoice customer lookup.
- **The data arrives in the invoice list payload**, so the email adds no call.
- **Props are an allow-list** (CT-10). The props object copies `customerEmail`
  and never serializes the upstream customer.
- **The value is plain text** (FE-18 does not apply): no href is built and
  `isSafeUrl` has nothing to check.
- **No new string exists.** The email is data, not copy; there is no absence
  placeholder, so `en` and `th` are unchanged.
- **The props budget is 64 KiB at the maximum page size** (TS-02). One short
  string per row at 100 rows stays well inside it; the request spec measures it.
- **Dates stay Gregorian on the wire** (FE-20). This change adds no date.
- **No new design system component is needed.** The cell is text, not a
  control (FE-07).

## Changes in this pull request

1. **Gateway.** `Invoice` gains `customer_email`; the mapper reads
   `row.fetch("customer_email")` beside the existing `customer.name`.
2. **Fixture.** Every item in
   `engines/billing/spec/fixtures/upstream/invoices/index.json` gains a
   synthetic `customer_email`.
3. **Props.** Each row gains `customerEmail` from the allow-list; `can` is
   unchanged.
4. **Contract.** `index.schema.ts` adds `customerEmail: z.email()`; `npm run
contracts:generate` regenerates the page contract, including the required
   field and `format: email`.
5. **Types and UI.** `InvoiceListRow` gains `customerEmail`; the Customer cell
   renders the name and the email line beneath, with a `testId` per value.
6. **Tests.** The component spec asserts the email line; the request spec
   asserts the first row's `customerEmail` and keeps the budget, schema, href,
   policy, and refusal checks.

## Verification

- `bin/check billing`
- `bin/ci`

## Guard files

This change touches no guard file: no dependency, budget, ratchet, canary, CI
workflow, CODEOWNERS, `package.yml`, `permissions.yml`, or `config/grants.json`.
The generated contract is regenerated, not hand-edited.

## Out of scope

- Phone, address, or any field beyond the email.
- A customer detail page, or editing contact details.
- Contact details anywhere but the invoices list.
- A billing e2e journey.

## Risks

- **Upstream shape.** The flat `customer_email` is a contract with the upstream;
  an item without it fails the gateway's `fetch` and the request, which is the
  intended strictness for a guaranteed field.
- **Privacy.** The email is more sensitive than the display name. It stays
  behind `billing:invoice:read` and the strict schema; CT-10 still asks a
  reviewer whether this viewer may see it.
- **Width.** The email wraps under the name on a narrow screen. A component
  test does not measure layout, so a person checks the page at mobile width.
