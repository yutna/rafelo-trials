import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Badge } from "./badge";
import { i18nName } from "./internal/test_i18n";

describe("Badge", () => {
  it("renders each tone with its text as the visible label and accessible name", () => {
    render(
      <>
        <Badge testId="invoice.status.neutral" tone="neutral">
          {i18nName("badge.neutral")}
        </Badge>
        <Badge testId="invoice.status.success" tone="success">
          {i18nName("badge.success")}
        </Badge>
        <Badge testId="invoice.status.warning" tone="warning">
          {i18nName("badge.warning")}
        </Badge>
      </>,
    );

    const neutral = screen.getByTestId("invoice.status.neutral");
    expect(neutral).toHaveRole("status");
    expect(neutral).toHaveTextContent(i18nName("badge.neutral"));
    expect(neutral).not.toHaveAttribute("aria-label");
    expect(neutral).toHaveClass("bg-muted");

    const success = screen.getByTestId("invoice.status.success");
    expect(success).toHaveRole("status");
    expect(success).toHaveTextContent(i18nName("badge.success"));
    expect(success).not.toHaveAttribute("aria-label");
    expect(success).toHaveClass("bg-emerald-100");

    const warning = screen.getByTestId("invoice.status.warning");
    expect(warning).toHaveRole("status");
    expect(warning).toHaveTextContent(i18nName("badge.warning"));
    expect(warning).not.toHaveAttribute("aria-label");
    expect(warning).toHaveClass("bg-amber-100");
  });

  it("defaults to the neutral tone", () => {
    render(<Badge testId="invoice.status.default">{i18nName("badge.neutral")}</Badge>);

    const badge = screen.getByTestId("invoice.status.default");
    expect(badge).toHaveRole("status");
    expect(badge).toHaveTextContent(i18nName("badge.neutral"));
    expect(badge).toHaveClass("bg-muted");
    expect(badge).not.toHaveClass("bg-emerald-100");
    expect(badge).not.toHaveClass("bg-amber-100");
  });
});
