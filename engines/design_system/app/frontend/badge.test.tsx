import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Badge } from "./badge";

describe("Badge", () => {
  it("renders its text as the label for every tone", () => {
    const { rerender } = render(
      <Badge testId="invoice.badge" tone="neutral">
        Open
      </Badge>,
    );

    expect(screen.getByTestId("invoice.badge")).toHaveTextContent("Open");

    rerender(
      <Badge testId="invoice.badge" tone="success">
        Paid
      </Badge>,
    );

    expect(screen.getByTestId("invoice.badge")).toHaveTextContent("Paid");

    rerender(
      <Badge testId="invoice.badge" tone="warning">
        Overdue
      </Badge>,
    );

    expect(screen.getByTestId("invoice.badge")).toHaveTextContent("Overdue");
  });

  it("shows the visible text as the accessible label without a separate one", () => {
    render(
      <Badge testId="invoice.badge" tone="success">
        Paid
      </Badge>,
    );

    const badge = screen.getByTestId("invoice.badge");

    expect(badge).toHaveTextContent("Paid");
    expect(badge).not.toHaveAttribute("aria-label");
    expect(badge).not.toHaveAttribute("aria-labelledby");
  });
});
