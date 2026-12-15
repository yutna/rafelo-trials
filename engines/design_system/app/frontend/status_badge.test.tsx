import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { i18nName } from "./internal/test_i18n";
import { StatusBadge } from "./status_badge";

describe("StatusBadge", () => {
  it("renders its text as the accessible label with the default neutral tone", () => {
    render(<StatusBadge testId="invoice.status" label={i18nName("status_badge.neutral")} />);

    const badge = screen.getByRole("status", { name: i18nName("status_badge.neutral") });
    expect(badge).toHaveAttribute("data-testid", "invoice.status");
    expect(badge).toHaveTextContent(i18nName("status_badge.neutral"));
  });

  it("renders the success tone with its accessible label", () => {
    render(
      <StatusBadge
        testId="invoice.status"
        tone="success"
        label={i18nName("status_badge.success")}
      />,
    );

    const badge = screen.getByRole("status", { name: i18nName("status_badge.success") });
    expect(badge).toHaveAttribute("data-testid", "invoice.status");
    expect(badge).toHaveTextContent(i18nName("status_badge.success"));
  });

  it("renders the warning tone with its accessible label", () => {
    render(
      <StatusBadge
        testId="invoice.status"
        tone="warning"
        label={i18nName("status_badge.warning")}
      />,
    );

    const badge = screen.getByRole("status", { name: i18nName("status_badge.warning") });
    expect(badge).toHaveAttribute("data-testid", "invoice.status");
    expect(badge).toHaveTextContent(i18nName("status_badge.warning"));
  });
});
