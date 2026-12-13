import "@testing-library/jest-dom/vitest";
import { I18nProvider } from "@design_system/i18n_provider";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { InvoicesList } from "./list";

const invoice = {
  id: "inv_1",
  number: "INV-1000",
  customerName: "Ada",
  customerEmail: "ada@example.test",
  status: "draft" as const,
  total: { minor: 125000, currency: "THB", exponent: 2 },
  issuedOn: "2026-01-15",
};

const labels = {
  caption: "Invoices",
  number: "Invoice number",
  customer: "Customer",
  status: "Status",
  total: "Total",
  issuedOn: "Issue date",
};

const statusLabels = {
  draft: "Draft",
  issued: "Issued",
  paid: "Paid",
  void: "Void",
  open: "Open",
  cancelled: "Cancelled",
};

describe("InvoicesList", () => {
  it("renders every invoice column with its formatted value", () => {
    render(
      <InvoicesList
        items={[invoice]}
        emptyLabel="No invoices yet."
        labels={labels}
        statusLabels={statusLabels}
      />,
    );

    expect(screen.getByTestId("billing.invoices.index.list")).toBeVisible();
    expect(screen.getByTestId("billing.invoices.index.header.number")).toHaveTextContent(
      "Invoice number",
    );
    expect(screen.getByTestId("billing.invoices.index.row.inv_1.number")).toHaveTextContent(
      "INV-1000",
    );
    expect(screen.getByTestId("billing.invoices.index.row.inv_1.customer")).toHaveTextContent(
      "Ada",
    );
    expect(screen.getByTestId("billing.invoices.index.row.inv_1.customer-email")).toHaveTextContent(
      "ada@example.test",
    );
    expect(screen.getByTestId("billing.invoices.index.row.inv_1.status")).toHaveTextContent(
      "Draft",
    );
    expect(screen.getByTestId("billing.invoices.index.row.inv_1.total")).toHaveTextContent(
      "1,250.00 THB",
    );
    expect(screen.getByTestId("billing.invoices.index.row.inv_1.issued-on")).toHaveTextContent(
      "Jan 15, 2026",
    );
  });

  it("renders the translated empty state", () => {
    render(
      <InvoicesList
        items={[]}
        emptyLabel="No invoices yet."
        labels={labels}
        statusLabels={statusLabels}
      />,
    );

    expect(screen.getByTestId("billing.invoices.index.empty")).toHaveTextContent(
      "No invoices yet.",
    );
  });

  it("formats the issue date in the Thai Buddhist calendar", () => {
    render(
      <I18nProvider locale="th" timeZone="UTC">
        <InvoicesList
          items={[invoice]}
          emptyLabel="ยังไม่มีใบแจ้งหนี้"
          labels={labels}
          statusLabels={statusLabels}
        />
      </I18nProvider>,
    );

    expect(screen.getByTestId("billing.invoices.index.row.inv_1.issued-on")).toHaveTextContent(
      "2569",
    );
  });
});
