import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import i18next from "i18next";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const inertia = vi.hoisted(() => ({
  delete: vi.fn(),
  transform: vi.fn(),
}));

vi.mock("@inertiajs/react", () => ({
  Link: ({ href, children, ...props }: { href: string; children: React.ReactNode }) => (
    <a href={href} data-inertia="true" {...props}>
      {children}
    </a>
  ),
  useForm: (data: Record<string, string>) => ({
    data,
    errors: {},
    processing: false,
    transform: inertia.transform,
    delete: inertia.delete,
  }),
}));

import type { InvoiceListRow } from "@billing/components/invoices/list.types";

import { InvoicesIndexContainer } from "./index_container";

const invoice: InvoiceListRow = {
  id: "inv_1",
  number: "INV-001",
  customerName: "Ada Example",
  customerEmail: "ada@example.test",
  status: "draft",
  total: { minor: 1250, currency: "THB", exponent: 2 },
  issuedOn: "2026-11-12",
  deleteHref: "/en/billing/invoices/inv_1",
};

beforeAll(async () => {
  await i18next.init({
    lng: "en",
    resources: {
      en: {
        billing: {
          invoices: {
            title: "Invoices",
            add: "Add invoice",
            empty: "No invoices yet.",
            number: "Invoice number",
            customer: "Customer",
            status: "Status",
            total: "Total",
            issued_on: "Issue date",
            pagination: "Invoice pagination",
            previous: "Previous",
            next: "Next",
            actions: "Actions",
            delete: "Delete",
            cancel: "Cancel",
            delete_title: "Delete invoice",
            delete_message: "Delete invoice {{number}}? This cannot be undone.",
            statuses: { draft: "Draft" },
          },
        },
      },
    },
  });
});

beforeEach(() => {
  inertia.delete.mockClear();
  inertia.transform.mockClear();
});

function renderContainer({
  canCreate = false,
  canDelete = false,
  items = [] as InvoiceListRow[],
  errors = {} as Record<string, string>,
} = {}) {
  render(
    <InvoicesIndexContainer
      items={items}
      newHref="/en/billing/invoices/new"
      previousHref={null}
      nextHref={null}
      meta={{ formToken: "token" }}
      errors={errors}
      can={{
        "invoice.create": { allowed: canCreate, reason: null },
        "invoice.delete": { allowed: canDelete, reason: null },
      }}
    />,
  );
}

describe("InvoicesIndexContainer", () => {
  it("links to the new invoice page when the create grant allows it", () => {
    renderContainer({ canCreate: true });

    expect(screen.getByTestId("billing.invoices.index.new.link")).toHaveAttribute(
      "href",
      "/en/billing/invoices/new",
    );
  });

  it("hides the new invoice link when the create grant does not allow it", () => {
    renderContainer({ canCreate: false });

    expect(screen.queryByTestId("billing.invoices.index.new.link")).toBeNull();
  });

  it("hides the row delete control when the delete grant does not allow it", () => {
    renderContainer({ canDelete: false, items: [invoice] });

    expect(screen.queryByTestId("billing.invoices.index.list.row.inv_1.delete")).toBeNull();
  });

  it("asks before deleting a row and cancels without a request", async () => {
    const user = userEvent.setup();
    renderContainer({ canDelete: true, items: [invoice] });

    await user.click(await screen.findByTestId("billing.invoices.index.list.row.inv_1.delete"));

    expect(screen.getByTestId("billing.invoices.index.delete")).toHaveTextContent("INV-001");

    await user.click(screen.getByTestId("billing.invoices.index.delete.cancel"));

    expect(screen.queryByTestId("billing.invoices.index.delete")).toBeNull();
    expect(inertia.delete).not.toHaveBeenCalled();
  });

  it("deletes the row after confirmation", async () => {
    const user = userEvent.setup();
    renderContainer({ canDelete: true, items: [invoice] });

    await user.click(await screen.findByTestId("billing.invoices.index.list.row.inv_1.delete"));
    await user.click(screen.getByTestId("billing.invoices.index.delete.confirm"));

    expect(inertia.delete).toHaveBeenCalledWith("/en/billing/invoices/inv_1", {
      preserveScroll: true,
    });
    expect(screen.queryByTestId("billing.invoices.index.delete")).toBeNull();
  });

  it("shows the translated base error after a failed delete", () => {
    renderContainer({ errors: { base: "The invoice no longer exists." } });

    expect(screen.getByTestId("billing.invoices.index.error")).toHaveTextContent(
      "The invoice no longer exists.",
    );
  });
});
