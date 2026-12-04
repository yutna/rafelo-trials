import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import i18next from "i18next";
import { beforeAll, describe, expect, it, vi } from "vitest";

import type { InvoiceListRow } from "./list.types";

import { InvoicesList } from "./list";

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

describe("InvoicesList", () => {
  beforeAll(async () => {
    await i18next.init({
      lng: "en",
      resources: {
        en: {
          billing: {
            invoices: {
              number: "Invoice number",
              customer: "Customer",
              status: "Status",
              total: "Total",
              issued_on: "Issue date",
              actions: "Actions",
              delete: "Delete",
              statuses: { draft: "Draft", open: "Open", cancelled: "Cancelled" },
            },
          },
        },
      },
    });
  });

  it("renders every requested invoice field in its row", async () => {
    render(
      <InvoicesList
        items={[invoice]}
        emptyLabel="No invoices yet."
        canDelete={false}
        onDeleteRequest={() => undefined}
      />,
    );

    expect(await screen.findByTestId("billing.invoices.index.list.row.inv_1")).toBeVisible();
    expect(screen.getByTestId("billing.invoices.index.list.cell.inv_1.number")).toHaveTextContent(
      "INV-001",
    );
    const customer = screen.getByTestId("billing.invoices.index.list.cell.inv_1.customer");
    expect(customer).toHaveTextContent("Ada Example");
    expect(customer).toHaveTextContent("ada@example.test");

    const email = screen.getByTestId("billing.invoices.index.list.cell.inv_1.customer-email");
    expect(email).toHaveTextContent("ada@example.test");
    expect(email.closest("a")).toBeNull();
    expect(screen.getByTestId("billing.invoices.index.list.cell.inv_1.status")).toHaveTextContent(
      "Draft",
    );
    expect(screen.getByTestId("billing.invoices.index.list.cell.inv_1.total")).toHaveTextContent(
      "12.50 THB",
    );
    expect(screen.getByTestId("billing.invoices.index.list.cell.inv_1.issuedOn")).toHaveTextContent(
      "Nov 12, 2026",
    );
  });

  it("renders the statuses a new invoice can carry", () => {
    render(
      <InvoicesList
        items={[
          { ...invoice, id: "inv_open", status: "open" },
          { ...invoice, id: "inv_cancelled", status: "cancelled" },
        ]}
        emptyLabel="No invoices yet."
        canDelete={false}
        onDeleteRequest={() => undefined}
      />,
    );

    expect(
      screen.getByTestId("billing.invoices.index.list.cell.inv_open.status"),
    ).toHaveTextContent("Open");
    expect(
      screen.getByTestId("billing.invoices.index.list.cell.inv_cancelled.status"),
    ).toHaveTextContent("Cancelled");
  });

  it("renders the translated empty state", () => {
    render(
      <InvoicesList
        items={[]}
        emptyLabel="No invoices yet."
        canDelete={false}
        onDeleteRequest={() => undefined}
      />,
    );

    expect(screen.getByTestId("billing.invoices.index.empty")).toHaveTextContent(
      "No invoices yet.",
    );
  });

  it("asks to delete a row only when the delete grant allows it", async () => {
    const onDeleteRequest = vi.fn();
    const { rerender } = render(
      <InvoicesList
        items={[invoice]}
        emptyLabel="No invoices yet."
        canDelete={false}
        onDeleteRequest={onDeleteRequest}
      />,
    );

    expect(screen.queryByTestId("billing.invoices.index.list.row.inv_1.delete")).toBeNull();

    rerender(
      <InvoicesList
        items={[invoice]}
        emptyLabel="No invoices yet."
        canDelete
        onDeleteRequest={onDeleteRequest}
      />,
    );

    await userEvent.click(
      await screen.findByTestId("billing.invoices.index.list.row.inv_1.delete"),
    );

    expect(onDeleteRequest).toHaveBeenCalledWith({
      id: "inv_1",
      number: "INV-001",
      deleteHref: "/en/billing/invoices/inv_1",
    });
  });
});
