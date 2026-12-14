import "@testing-library/jest-dom/vitest";
import en from "@billing/locales/en.json";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import i18next from "i18next";
import { beforeAll, describe, expect, it, vi } from "vitest";

import { InvoicesList } from "./list";

const invoice = {
  id: "inv-1",
  number: "INV-2026-0001",
  customerName: "Ada Lovelace",
  customerEmail: "ada@example.test",
  status: "issued",
  total: { minor: 125_000, currency: "THB", exponent: 2 },
  issuedOn: "2026-01-01",
  deleteHref: "/en/billing/invoices/inv-1",
};

describe("InvoicesList", () => {
  beforeAll(async () => {
    await i18next.init({
      lng: "en",
      fallbackLng: "en",
      interpolation: { escapeValue: false },
      resources: { en: { billing: en } },
    });
  });

  it("renders the invoice number, customer, status, total and issue date", () => {
    render(<InvoicesList items={[invoice]} emptyLabel="No invoices yet." />);

    expect(screen.getByTestId("billing.invoices.index.list")).toBeVisible();
    expect(screen.getByTestId("billing.invoices.index.row.inv-1.number")).toHaveTextContent(
      "INV-2026-0001",
    );
    const customerCell = screen.getByTestId("billing.invoices.index.row.inv-1.customer");
    expect(customerCell).toHaveTextContent("Ada Lovelace");
    const customerEmail = screen.getByTestId("billing.invoices.index.row.inv-1.customer-email");
    expect(customerEmail).toHaveTextContent("ada@example.test");
    expect(customerEmail.closest("a")).toBeNull();
    expect(customerCell.textContent).toBe("Ada Lovelaceada@example.test");
    expect(screen.getByTestId("billing.invoices.index.row.inv-1.status")).toHaveTextContent(
      "issued",
    );
    expect(screen.getByTestId("billing.invoices.index.row.inv-1.total")).toHaveTextContent(
      "1,250.00 THB",
    );
    expect(screen.getByTestId("billing.invoices.index.row.inv-1.issued-on")).toHaveTextContent(
      "Jan 1, 2026",
    );
  });

  it("renders the list and create-form status vocabularies", () => {
    const items = [
      { ...invoice, id: "inv-draft", status: "draft" },
      { ...invoice, id: "inv-void", status: "void" },
      { ...invoice, id: "inv-open", status: "open" },
      { ...invoice, id: "inv-cancelled", status: "cancelled" },
    ];
    render(<InvoicesList items={items} emptyLabel="No invoices yet." />);

    expect(screen.getByTestId("billing.invoices.index.row.inv-draft.status")).toHaveTextContent(
      "draft",
    );
    expect(screen.getByTestId("billing.invoices.index.row.inv-void.status")).toHaveTextContent(
      "void",
    );
    expect(screen.getByTestId("billing.invoices.index.row.inv-open.status")).toHaveTextContent(
      "open",
    );
    expect(screen.getByTestId("billing.invoices.index.row.inv-cancelled.status")).toHaveTextContent(
      "cancelled",
    );
  });

  it("renders the translated empty state", () => {
    render(<InvoicesList items={[]} emptyLabel="No invoices yet." />);

    expect(screen.getByTestId("billing.invoices.index.empty")).toHaveTextContent(
      "No invoices yet.",
    );
  });

  it("hides the delete control when the viewer cannot delete invoices", () => {
    render(<InvoicesList items={[invoice]} emptyLabel="No invoices yet." />);

    expect(screen.queryByTestId("billing.invoices.index.row.inv-1.delete")).not.toBeInTheDocument();
    expect(screen.queryByTestId("billing.invoices.index.header.actions")).not.toBeInTheDocument();
  });

  it("asks the container to delete the row from its own control", async () => {
    const onDeleteRequest = vi.fn();
    render(
      <InvoicesList
        items={[invoice]}
        emptyLabel="No invoices yet."
        onDeleteRequest={onDeleteRequest}
      />,
    );

    expect(screen.getByTestId("billing.invoices.index.header.actions")).toBeVisible();
    const control = screen.getByTestId("billing.invoices.index.row.inv-1.delete");
    expect(control).toHaveAccessibleName("Delete INV-2026-0001");

    await userEvent.click(control);

    expect(onDeleteRequest).toHaveBeenCalledWith("inv-1");
  });
});
