import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { StatusBadge } from "./status_badge";

describe("StatusBadge", () => {
  it.each([
    ["neutral", "Draft"],
    ["success", "Paid"],
    ["warning", "Overdue"],
  ] as const)("renders the %s tone with its text as the accessible label", (tone, label) => {
    render(<StatusBadge testId={`invoice.status.${tone}`} tone={tone} label={label} />);

    const badge = screen.getByTestId(`invoice.status.${tone}`);
    expect(badge).toHaveTextContent(label);
    expect(badge).toHaveAttribute("role", "status");
    expect(badge).toHaveAccessibleName(label);
  });

  it("defaults to the neutral tone", () => {
    const { rerender } = render(
      <StatusBadge testId="invoice.status.default" tone="neutral" label="Draft" />,
    );
    const neutralClass = screen.getByTestId("invoice.status.default").className;

    rerender(<StatusBadge testId="invoice.status.default" label="Draft" />);

    expect(screen.getByTestId("invoice.status.default").className).toBe(neutralClass);
  });
});
