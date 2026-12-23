import "@testing-library/jest-dom/vitest";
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
  id: "invoice-1",
  number: "INV-1001",
  customerName: "Ada Lovelace",
  customerEmail: "ada@example.com",
  status: "open",
  total: { minor: 125000, currency: "THB", exponent: 2 },
  issuedOn: "2026-11-12",
  deleteHref: "/en/billing/invoices/invoice-1",
};

function renderList(
  locale: "en" | "th",
  items = [invoice],
  options: { canDelete?: boolean; onDelete?: (item: typeof invoice) => void } = {},
) {
  return render(
    <I18nProvider locale={locale} timeZone={locale === "th" ? "Asia/Bangkok" : "UTC"}>
      <InvoicesList
        items={items}
        emptyLabel="No invoices yet."
        labels={labels}
        canDelete={options.canDelete ?? true}
        onDelete={options.onDelete}
      />
    </I18nProvider>,
  );
}

describe("InvoicesList", () => {
  it("renders the five invoice fields with translated column labels", () => {
    renderList("en");

    expect(screen.getByTestId("billing.invoices.index.column.number")).toHaveTextContent(
      "Invoice number",
    );
    expect(screen.getByTestId("billing.invoices.index.column.customer_name")).toHaveTextContent(
      "Customer",
    );
    expect(screen.getByTestId("billing.invoices.index.column.status")).toHaveTextContent("Status");
    expect(screen.getByTestId("billing.invoices.index.column.total")).toHaveTextContent("Total");
    expect(screen.getByTestId("billing.invoices.index.column.issued_on")).toHaveTextContent(
      "Issue date",
    );
    expect(screen.getByTestId("billing.invoices.index.row.invoice-1")).toBeVisible();
    expect(screen.getByTestId("billing.invoices.index.row.invoice-1.number")).toHaveTextContent(
      "INV-1001",
    );
    expect(
      screen.getByTestId("billing.invoices.index.row.invoice-1.customer_name"),
    ).toHaveTextContent("Ada Lovelace");
    expect(screen.getByTestId("billing.invoices.index.row.invoice-1.status")).toHaveTextContent(
      "open",
    );
    expect(screen.getByTestId("billing.invoices.index.row.invoice-1.total")).toHaveTextContent(
      "1,250.00 THB",
    );
    expect(screen.getByTestId("billing.invoices.index.row.invoice-1.issued_on")).toHaveTextContent(
      "2026",
    );
  });

  it("shows the issue date in a Buddhist Era year in Thai", () => {
    renderList("th");

    const issuedOn = screen.getByTestId("billing.invoices.index.row.invoice-1.issued_on");
    expect(issuedOn).toHaveTextContent("2569");
    expect(issuedOn).not.toHaveTextContent("2026");
  });

  it("renders the translated empty state", () => {
    renderList("en", []);

    expect(screen.getByTestId("billing.invoices.index.empty")).toHaveTextContent(
      "No invoices yet.",
    );
    expect(screen.queryByTestId("billing.invoices.index.list")).not.toBeInTheDocument();
  });

  it("shows a delete control in each row only when deletion is allowed", async () => {
    const onDelete = vi.fn();

    renderList("en", [invoice], { canDelete: true, onDelete });

    expect(screen.getByTestId("billing.invoices.index.column.actions")).toHaveTextContent(
      "Actions",
    );
    await userEvent.click(screen.getByTestId("billing.invoices.index.row.invoice-1.delete"));

    expect(onDelete).toHaveBeenCalledWith(invoice);
  });

  it("hides the delete control from a viewer who may not delete invoices", () => {
    renderList("en", [invoice], { canDelete: false });

    expect(
      screen.queryByTestId("billing.invoices.index.row.invoice-1.delete"),
    ).not.toBeInTheDocument();
    expect(screen.queryByTestId("billing.invoices.index.column.actions")).not.toBeInTheDocument();
  });

  it("shows the customer email beneath the name as muted plain text with its own test id", () => {
    renderList("en");

    const customerCell = screen.getByTestId("billing.invoices.index.row.invoice-1.customer_name");
    const email = screen.getByTestId("billing.invoices.index.row.invoice-1.customer_email");

    expect(email).toHaveTextContent(/^ada@example\.com$/);
    expect(email).toHaveClass("block", "text-muted-foreground");
    expect(email.tagName).toBe("SPAN");
    expect(email.closest("a")).toBeNull();
    expect(customerCell.children[0]).toHaveTextContent("Ada Lovelace");
    expect(customerCell.children[1]).toBe(email);
    expect(customerCell).not.toHaveTextContent("Email");
  });
});
