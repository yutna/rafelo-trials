# Invoice customer contact details — plan

Issue: #130. Request, in the user's words:

> On the billing invoices page, show the customer's contact details next to
> their name.

This is a plan only. It changes no code, fixture, contract, locale, or config.
The draft pull request that carries it is a hand-over: the decisions below
belong to a person (ADR-32), and the implementation starts after the answers.

## What the page is today

`billing/invoices/index` (#123) is a read-only, paginated list gated by
`billing:invoice:read`.

- Gateway: `engines/billing/app/gateways/rafelo_trials/billing/invoices_gateway.rb`
  maps one upstream row to a frozen `Invoice` value object with `id`, `number`,
  `customer_name`, `status`, `total_minor`, `currency`, and `issued_on`.
- Props: `engines/billing/app/props/rafelo_trials/billing/invoices_index_props.rb`
  allow-lists those fields into `data.items` and keeps `can: {}`.
- Schema: `engines/billing/app/frontend/pages/invoices/index.schema.ts` is
  strict; the generated contract is
  `engines/billing/config/contracts/pages/invoices/index.json`.
- UI: `engines/billing/app/frontend/components/invoices/list.tsx` renders one
  Customer cell per row with `customerName`; `InvoicesList` uses
  `data-testid` on every value.
- Fixture: `engines/billing/spec/fixtures/upstream/invoices/index.json` has
  `customer: { id, name }` and nothing else.

## What the files already answer

These are constraints, not questions:

- **One upstream call per page.** The request makes one `GET /invoices`;
  `config/budgets.yml` allows three `api` calls per request (BE-16). A
  per-invoice `GET /customers/:id` would be an N+1 of up to 100 calls at the
  maximum page size and is not an option.
- **The data must arrive in the invoice list payload**, or through a batch
  customer endpoint called once per page.
- **Props are an allow-list** (CT-10). The props object names each contact
  field it copies; it never serializes the upstream customer.
- **Contact links are server-built** (FE-18). `Rafelo::Core::Urls#mailto` and
  `#tel` build and record `mailto:`/`tel:` hrefs; the frontend validates them
  with `isSafeUrl` and renders them through the design system `Link`, which
  already renders contact URLs as plain anchors.
- **Every string exists in `en` and `th`** (CT-08); the locale JSON is
  generated from `engines/billing/config/locales/{en,th}.yml`.
- **The props budget is 64 KiB at the maximum page size** (TS-02). Two short
  strings per row at 100 rows leave ample room; the request spec measures it.
- **Dates stay Gregorian on the wire** (FE-20). This change adds no date.
- **No new design system component is needed.** `Link` covers contact links;
  the cell is text, not a control (FE-07).

## Decisions for a person

### 1. Which contact details, and where they come from

The fixture only proves `customer.id` and `customer.name`, and the repository
has no upstream API document. The invoice list payload must carry the fields.

- (a) **Email and phone as `customer.email` and `customer.phone` in the
  invoice list payload.** Recommended: "contact details" usually means both,
  and the page can show them without a second call.
- (b) Email only (`customer.email`).
- (c) Phone only (`customer.phone`).
- (d) Email, phone, and postal address.

If the data exists only on a customer endpoint, the options are a **batch**
endpoint called once per page (give its path and field shape), or an upstream
change before this issue can ship. The fixture and gateway change with
whichever answer, and (d) also changes how much a row wraps on a narrow screen.

### 2. Who may see them

- (a) **Every viewer with `billing:invoice:read`.** Recommended: the page and
  its customer names and amounts are already behind that grant, and the contact
  fields are the same customer record.
- (b) A new `billing:invoice:contact:read`, with the fields rendered only when
  granted. This adds the key to `engines/billing/config/permissions.yml`, the
  generated Ruby/TypeScript constants, `config/grants.json`, the policy, the
  page `can` map, and a matching grant in the real upstream. The page's `can`
  is empty today, so `match_policy_capabilities` gains a second key.
- (c) Reuse the read grant but hide the fields for some statuses (for example
  `paid` and `void`). This is a business rule, not a permission.

### 3. Missing or null values

- (a) **A neutral dash when neither value exists; the present value alone when
  one exists.** Recommended: the row keeps its shape and the reader sees that
  the data is absent rather than that the page is broken.
- (b) Hide the contact lines when empty; only the name shows.
- (c) A localized "No contact details" sentence (a new key in both locales).

The chosen rule decides whether the schema fields are nullable and whether the
gateway tolerates a missing key (`fetch` fails fast; a value object that allows
null reads it with a default). The upstream contract should state whether the
key is always present with `null` or may be absent.

### 4. Link or plain text

- (a) **Email as `mailto:` and phone as `tel:`, built by Rails through
  `context.urls`.** Recommended: it is what a staff member does with a contact
  next; `have_resolvable_hrefs` proves the hrefs, and `Link` handles the anchor.
- (b) Plain text only. The props carry strings, not hrefs.
- (c) One linked, one plain (say which).

For (a), the props object turns the upstream strings into hrefs; the schema
uses `hrefSchema`; the request spec's `have_resolvable_hrefs` covers the page;
the component test checks the anchor's accessible name and `href`.

### 5. Where "next to their name" sits

- (a) **The same Customer cell: name first, contact lines beneath.**
  Recommended: no new column, and the existing table width holds.
- (b) A separate "Contact" column directly after Customer (a new header key in
  both locales).
- (c) One inline line after the name, separated by a middle dot.

This decides the markup and the `testId` names; the values keep one `testId`
each (FE-09).

## Implementation after the answers

The shape assumes the recommended answers (a) for each; the answers can change
the field list, nullability, hrefs, and cell layout, not the steps.

1. **Gateway.** Extend `Invoice` with the chosen customer fields and map them
   from `row.fetch("customer")`; keep the values as upstream strings, not hrefs.
   Add the chosen fields to the committed fixture.
2. **Props.** Build `customerContact` per item from the allow-listed fields,
   with `mailto:`/`tel:` hrefs through `context.urls` when links are chosen.
   Keep `can` unchanged unless answer 2 is (b).
3. **Contract.** Extend `index.schema.ts`, run `npm run contracts:generate`,
   and commit the regenerated `engines/billing/config/contracts/pages/invoices/index.json`.
4. **Types and UI.** Extend `InvoiceListRow`; render the contact lines in the
   Customer cell (or the chosen column) with a `testId` per value and
   `data-testid` on the row; use `Link` for hrefs.
5. **Copy.** Add only the keys the answers need (a Contact header, or the
   no-contact sentence) to both `en.yml` and `th.yml`; run
   `npm run i18n:generate` and commit the generated JSON.
6. **Tests.** Request spec: the first row carries the chosen fields, the page
   stays within budgets and the props budget at `per_page` max, the schema
   matches, hrefs resolve, and the refusal path still makes no upstream call.
   Component spec: values render, the missing-value rule holds, and links have
   the right `href` and accessible name. No e2e journey exists for billing
   today; adding one is out of scope.
7. **Checks.** `bin/check billing`, then `bin/ci`.

## Guard files

The recommended answers change no guard file: no dependency, budget, ratchet,
canary, CI workflow, CODEOWNERS, or `package.yml`. `permissions.yml`,
`config/grants.json`, the certificates and locale files are ordinary code.
Answer 2(b) still changes no guard file, but it needs the real upstream to
grant the new key. If a reviewer asks for a new design system control instead
of `Link`, that is a guard-file change and a separate decision (FE-07, TS-11).

## Out of scope

- Changing the upstream API or adding an upstream.
- A customer detail page, or editing contact details.
- Contact details anywhere but the invoices list.
- A billing e2e journey.

## Risks

- **Upstream shape unknown.** The fixture is the only evidence; if the real
  endpoint does not carry the chosen fields, the page cannot show them without
  the upstream change described in decision 1.
- **Privacy.** Email and phone are more sensitive than a display name. If the
  answer is (a) for decision 2, the field stays behind the invoice read grant
  and the strict schema; CT-10 still asks a reviewer whether this viewer may
  see it.
- **Width.** A stacked email and phone in the Customer cell wraps on a narrow
  screen; a separate column (5b) is wider. The component test does not measure
  layout, so a person checks the page at mobile width.
