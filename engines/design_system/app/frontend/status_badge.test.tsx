import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { StatusBadge } from "./status_badge";

describe("StatusBadge", () => {
  it.each([
    ["neutral", "Draft", "bg-muted"],
    ["success", "Paid", "bg-success-surface"],
    ["warning", "Overdue", "bg-warning-surface"],
  ] as const)(
    "renders the %s tone with its text as the accessible label",
    (tone, label, surface) => {
      render(
        <StatusBadge testId={`invoice.status.${tone}`} tone={tone}>
          {label}
        </StatusBadge>,
      );

      const badge = screen.getByTestId(`invoice.status.${tone}`);
      expect(badge).toBeVisible();
      expect(badge).toHaveTextContent(label);
      // The text is the label: no aria-label overrides it and nothing hides it.
      expect(badge).not.toHaveAttribute("aria-label");
      expect(badge).not.toHaveAttribute("aria-hidden");
      expect(badge).toHaveClass(surface);
    },
  );

  it("defaults to the neutral tone", () => {
    render(<StatusBadge testId="invoice.status">Draft</StatusBadge>);

    expect(screen.getByTestId("invoice.status")).toHaveClass("bg-muted");
  });
});
