import "@testing-library/jest-dom/vitest";
import { formatDate, formatMoney } from "@design_system/formatters";
import { I18nProvider } from "@design_system/i18n_provider";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { InvoicesList } from "./list";

const labels = {
  number: "Invoice number",
  customer: "Customer",
  status: "Status",
  total: "Total",
  issuedOn: "Issue date",
  actions: "Actions",
  delete: "Delete",
};

const invoice = {
  id: "inv_1",
  number: "INV-1",
  customerName: "Ada",
  customerEmail: "ada@example.test",
  status: "issued",
  total: { minor: 1250, currency: "THB", exponent: 2 },
  issuedOn: "2026-11-12",
  deleteHref: "/en/billing/invoices/inv_1",
};

describe("InvoicesList", () => {
  it("renders the requested invoice columns with formatted money and date", () => {
    render(
      <InvoicesList
        items={[invoice]}
        emptyLabel="No invoices yet."
        caption="Invoices"
        labels={labels}
        canDelete={false}
        onDelete={() => undefined}
      />,
    );

    expect(screen.getByTestId("billing.invoices.index.table")).toBeVisible();
    expect(screen.getByTestId("billing.invoices.index.row.inv_1")).toBeVisible();
    expect(screen.getByTestId("billing.invoices.index.row.inv_1.number")).toHaveTextContent(
      "INV-1",
    );
    const customerCell = screen.getByTestId("billing.invoices.index.row.inv_1.customer");
    expect(customerCell).toHaveTextContent("Ada");
    const customerEmail = screen.getByTestId("billing.invoices.index.row.inv_1.customer_email");
    expect(customerEmail).toHaveTextContent("ada@example.test");
    expect(customerEmail).toHaveClass("text-muted-foreground");
    expect(customerEmail.closest("a")).toBeNull();
    expect(customerCell).toContainElement(customerEmail);
    expect(customerCell.textContent).toBe("Adaada@example.test");
    expect(screen.getByTestId("billing.invoices.index.row.inv_1.status")).toHaveTextContent(
      "issued",
    );
    expect(screen.getByTestId("billing.invoices.index.row.inv_1.total")).toHaveTextContent(
      formatMoney(1250, "THB", 2, "en"),
    );
    expect(screen.getByTestId("billing.invoices.index.row.inv_1.issued-on")).toHaveTextContent(
      formatDate("2026-11-12", "en"),
    );
    expect(screen.queryByTestId("billing.invoices.index.row.inv_1.delete")).not.toBeInTheDocument();
  });

  it("shows the delete control only with permission and reports the chosen invoice", async () => {
    const onDelete = vi.fn();
    render(
      <InvoicesList
        items={[invoice]}
        emptyLabel="No invoices yet."
        caption="Invoices"
        labels={labels}
        canDelete
        onDelete={onDelete}
      />,
    );

    await userEvent.click(screen.getByTestId("billing.invoices.index.row.inv_1.delete"));

    expect(onDelete).toHaveBeenCalledWith(invoice);
  });

  it("shows the Thai Buddhist Era year in the Thai locale", () => {
    render(
      <I18nProvider locale="th" timeZone="UTC">
        <InvoicesList
          items={[invoice]}
          emptyLabel="ยังไม่มีใบแจ้งหนี้"
          caption="ใบแจ้งหนี้"
          labels={labels}
          canDelete={false}
          onDelete={() => undefined}
        />
      </I18nProvider>,
    );

    expect(screen.getByTestId("billing.invoices.index.row.inv_1.issued-on")).toHaveTextContent(
      formatDate("2026-11-12", "th"),
    );
  });

  it("renders the translated empty state", () => {
    render(
      <InvoicesList
        items={[]}
        emptyLabel="No invoices yet."
        caption="Invoices"
        labels={labels}
        canDelete
        onDelete={() => undefined}
      />,
    );

    expect(screen.getByTestId("billing.invoices.index.empty")).toHaveTextContent(
      "No invoices yet.",
    );
  });
});
