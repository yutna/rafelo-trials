import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { i18nName } from "./internal/test_i18n";
import { StatusBadge } from "./status_badge";

describe("StatusBadge", () => {
  it.each([
    ["neutral", "status_badge.draft", "Draft"],
    ["success", "status_badge.paid", "Paid"],
    ["warning", "status_badge.overdue", "Overdue"],
  ] as const)("renders the %s tone with its text as the accessible name", (tone, key, text) => {
    render(
      <StatusBadge testId={`billing.invoices.status.${tone}`} tone={tone}>
        {text}
      </StatusBadge>,
    );

    const badge = screen.getByRole("status", { name: i18nName(key) });
    expect(badge).toHaveTextContent(text);
    expect(badge).toHaveAttribute("data-testid", `billing.invoices.status.${tone}`);
  });

  it("defaults to the neutral tone", () => {
    render(<StatusBadge testId="billing.invoices.status.default">Draft</StatusBadge>);

    expect(screen.getByTestId("billing.invoices.status.default")).toHaveClass("bg-muted");
  });
});
