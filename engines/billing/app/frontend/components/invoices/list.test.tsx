import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { InvoicesList } from "./list";

describe("InvoicesList", () => {
  it("renders a row and its show link", () => {
    render(
      <InvoicesList
        items={[{ id: "1", label: "Widget", showHref: "/widgets/1", editHref: null }]}
        emptyLabel="No widgets"
        editLabel="Edit"
      />,
    );

    expect(screen.getByTestId("billing.invoices.index.row.1")).toHaveTextContent("Widget");
    expect(screen.getByTestId("billing.invoices.index.row.1.show")).toHaveAttribute(
      "href",
      "/widgets/1",
    );
  });

  it("renders the empty state with the translated label", () => {
    render(<InvoicesList items={[]} emptyLabel="No widgets" editLabel="Edit" />);

    expect(screen.getByTestId("billing.invoices.index.empty")).toHaveTextContent("No widgets");
  });
});
