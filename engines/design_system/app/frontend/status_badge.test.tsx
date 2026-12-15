import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { StatusBadge } from "./status_badge";

describe("StatusBadge", () => {
  it.each([
    ["neutral", "Draft"],
    ["success", "Paid"],
    ["warning", "Overdue"],
  ] as const)("renders the %s tone with its text as the accessible label", (tone, label) => {
    render(
      <StatusBadge testId={`badge.${tone}`} tone={tone}>
        {label}
      </StatusBadge>,
    );

    const badge = screen.getByTestId(`badge.${tone}`);

    expect(badge).toBeVisible();
    expect(badge).toHaveTextContent(label);
    expect(badge).toHaveAccessibleName(label);
  });

  it("uses the neutral tone by default", () => {
    render(<StatusBadge testId="badge.default">Draft</StatusBadge>);

    expect(screen.getByTestId("badge.default").className).toContain("bg-muted");
  });
});
