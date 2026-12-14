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

## Open questions (asked once in issue #160)

1. Which contact details, and their exact upstream keys and shape on
   `GET /invoices`? Are they already returned, or must the upstream add them?
2. Who may see them: every viewer with `billing:invoice:read`, or a new
   permission key, masking, or a page `can` entry?
3. What does a row show when a detail is missing or empty? Is the value
   guaranteed?
4. Plain text, or `mailto:`/`tel:` links built by Rails through `context.urls`?
5. Placement and labels: the same Customer cell with the name first, a
   separate Contact column, or an inline line; labelled or unlabelled?

No implementation code lands until the answers are recorded here and in the
pull request.
