# Invoice customer contact details

Issue: #160. Request, in the user's words:

> On the billing invoices page, show the customer's contact details next to
> their name.

## What the files show

- `billing/invoices/index` is a read-only, paginated list at
  `/:locale/billing/invoices`, gated by `billing:invoice:read`.
- The page makes one `GET /invoices` call with `page` and `per_page`.
  `config/budgets.yml` allows three `api` calls per request, so the contact
  values must arrive in the list response; there is no per-row customer lookup.
- `engines/billing/spec/fixtures/upstream/invoices/index.json` has only
  `customer: { name }` on every item. The repository holds no upstream API
  document or customer endpoint.
- Contact links are supported: `Rafelo::Core::Urls#mailto`/`#tel`,
  `isSafeUrl`, and `have_resolvable_hrefs`.
- Any new user-facing copy needs both the `en` and `th` catalogs (CT-08).

## Questions asked in issue #160 and the supervisor's answers

1. **Which contact details, and their exact upstream keys and shape on
   `GET /invoices`? Are they already returned, or must the upstream add them?**
   Email only. `customer_email` is a flat, top-level string on every item of
   `GET /invoices`; the upstream already returns it today.
2. **Who may see them: every viewer with `billing:invoice:read`, or a new
   permission key, masking, or a page `can` entry?** Every viewer with
   `billing:invoice:read`. No new permission, no masking; `can` stays empty.
3. **What does a row show when a detail is missing or empty? Is the value
   guaranteed?** The upstream guarantees `customer_email` on every item, so the
   schema field is non-nullable and there is no placeholder or fallback. An
   empty value is an upstream contract violation, not a UI state.
4. **Plain text, or `mailto:`/`tel:` links built by Rails through
   `context.urls`?** Plain text, no link. No `mailto:` and no safe-URL change.
5. **Placement and labels: the same Customer cell with the name first, a
   separate Contact column, or an inline line; labelled or unlabelled?** The
   same Customer cell, name first and the email line beneath it. No new column
   and no label in front of the email.

## Implementation

- Gateway: `Invoice` gains `customer_email`; the mapper reads the flat
  `row.fetch("customer_email")`.
- Fixture: every item in
  `engines/billing/spec/fixtures/upstream/invoices/index.json` gains a
  synthetic top-level `customer_email` (for example `ada@example.test`).
- Props: each row gains `customerEmail` from the allow-list; `can` stays `{}`.
- Schema and contract: `index.schema.ts` adds `customerEmail: z.email()`;
  `npm run contracts:generate` regenerates the page contract with the required
  field.
- UI: `InvoiceRow` gains `customerEmail`; the Customer cell renders the name
  and a quieter email line beneath it, with a `data-testid` on each value. The
  email is plain text, not a link.
- Copy: no new user-facing string; the email is data, and there is no absence
  placeholder, so `en` and `th` are unchanged.
- Tests: the component spec asserts the email line and that it is not a link;
  the request spec asserts the first row's `customerEmail` and keeps the
  budget, schema, href, policy, and refusal checks.
