import "@testing-library/jest-dom/vitest";
import { I18nProvider } from "@design_system/i18n_provider";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { InvoicesList } from "./list";

const labels = {
  number: "Number",
  customer: "Customer",
  status: "Status",
  total: "Total",
  issuedOn: "Issue date",
  actions: "Actions",
  delete: "Delete",
  statuses: {
    draft: "Draft",
    issued: "Issued",
    paid: "Paid",
    void: "Void",
  },
};

const invoice = {
  id: "inv-1",
  number: "INV-1000",
  customerName: "Customer 1",
  status: "draft" as const,
  total: { minor: 10000, currency: "THB", exponent: 2 },
  issuedOn: "2026-01-01",
  deleteHref: "/en/billing/invoices/inv-1",
};

function renderList(props: Partial<Parameters<typeof InvoicesList>[0]> = {}) {
  return render(
    <I18nProvider locale="en" timeZone="UTC">
      <InvoicesList items={[invoice]} emptyLabel="No invoices yet." labels={labels} {...props} />
    </I18nProvider>,
  );
}

describe("InvoicesList", () => {
  it("renders the invoice row fields", () => {
    renderList();

    expect(screen.getByTestId("billing.invoices.index.list")).toBeVisible();
    expect(screen.getByTestId("billing.invoices.index.row.inv-1.number")).toHaveTextContent(
      "INV-1000",
    );
    expect(screen.getByTestId("billing.invoices.index.row.inv-1.customer")).toHaveTextContent(
      "Customer 1",
    );
    expect(screen.getByTestId("billing.invoices.index.row.inv-1.status")).toHaveTextContent(
      "Draft",
    );
    expect(screen.getByTestId("billing.invoices.index.row.inv-1.total")).toHaveTextContent(
      "100.00 THB",
    );
    expect(screen.getByTestId("billing.invoices.index.row.inv-1.issued_on")).toHaveTextContent(
      "Jan 1, 2026",
    );
    expect(screen.queryByTestId("billing.invoices.index.row.inv-1.delete")).not.toBeInTheDocument();
  });

  it("renders the translated empty state", () => {
    render(
      <I18nProvider locale="en" timeZone="UTC">
        <InvoicesList items={[]} emptyLabel="No invoices yet." labels={labels} />
      </I18nProvider>,
    );

    expect(screen.getByTestId("billing.invoices.index.empty")).toHaveTextContent(
      "No invoices yet.",
    );
  });

  it("offers delete only when allowed and reports the chosen invoice", async () => {
    const onDeleteRequest = vi.fn();
    renderList({ canDelete: true, onDeleteRequest });

    await userEvent.click(screen.getByTestId("billing.invoices.index.row.inv-1.delete"));

    expect(onDeleteRequest).toHaveBeenCalledWith(invoice);
  });
});
