import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import i18next from "i18next";
import { beforeAll, describe, expect, it } from "vitest";

import type { InvoiceListRow } from "./list.types";

import { InvoicesList } from "./list";

const invoice: InvoiceListRow = {
  id: "inv_1",
  number: "INV-001",
  customerName: "Ada Example",
  status: "draft",
  total: { minor: 1250, currency: "THB", exponent: 2 },
  issuedOn: "2026-11-12",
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
              statuses: { draft: "Draft", open: "Open", cancelled: "Cancelled" },
            },
          },
        },
      },
    });
  });

  it("renders every requested invoice field in its row", async () => {
    render(<InvoicesList items={[invoice]} emptyLabel="No invoices yet." />);

    expect(await screen.findByTestId("billing.invoices.index.list.row.inv_1")).toBeVisible();
    expect(screen.getByTestId("billing.invoices.index.list.cell.inv_1.number")).toHaveTextContent(
      "INV-001",
    );
    expect(screen.getByTestId("billing.invoices.index.list.cell.inv_1.customer")).toHaveTextContent(
      "Ada Example",
    );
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
    render(<InvoicesList items={[]} emptyLabel="No invoices yet." />);

    expect(screen.getByTestId("billing.invoices.index.empty")).toHaveTextContent(
      "No invoices yet.",
    );
  });
});
