import "@testing-library/jest-dom/vitest";
import { I18nProvider } from "@design_system/i18n_provider";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { InvoicesList } from "./list";

const labels = {
  number: "Invoice number",
  customer: "Customer",
  status: "Status",
  total: "Total",
  issuedOn: "Issue date",
};

const invoice = {
  id: "invoice-1",
  number: "INV-1001",
  customerName: "Ada Lovelace",
  status: "open",
  total: { minor: 125000, currency: "THB", exponent: 2 },
  issuedOn: "2026-11-12",
};

function renderList(locale: "en" | "th", items = [invoice]) {
  return render(
    <I18nProvider locale={locale} timeZone={locale === "th" ? "Asia/Bangkok" : "UTC"}>
      <InvoicesList items={items} emptyLabel="No invoices yet." labels={labels} />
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
});
