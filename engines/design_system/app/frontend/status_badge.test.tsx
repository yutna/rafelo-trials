import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { i18nName } from "./internal/test_i18n";
import { StatusBadge } from "./status_badge";

describe("StatusBadge", () => {
  it("renders each tone with its label as its visible text and accessible name", () => {
    render(
      <>
        <StatusBadge
          testId="invoice.status.neutral"
          tone="neutral"
          label={i18nName("status_badge.neutral")}
        />
        <StatusBadge
          testId="invoice.status.success"
          tone="success"
          label={i18nName("status_badge.success")}
        />
        <StatusBadge
          testId="invoice.status.warning"
          tone="warning"
          label={i18nName("status_badge.warning")}
        />
      </>,
    );

    const neutral = screen.getByRole("status", { name: i18nName("status_badge.neutral") });
    expect(neutral).toBe(screen.getByTestId("invoice.status.neutral"));
    expect(neutral).toHaveTextContent(i18nName("status_badge.neutral"));
    expect(neutral).toHaveClass("bg-muted");

    const success = screen.getByRole("status", { name: i18nName("status_badge.success") });
    expect(success).toBe(screen.getByTestId("invoice.status.success"));
    expect(success).toHaveTextContent(i18nName("status_badge.success"));
    expect(success).toHaveClass("bg-emerald-100");

    const warning = screen.getByRole("status", { name: i18nName("status_badge.warning") });
    expect(warning).toBe(screen.getByTestId("invoice.status.warning"));
    expect(warning).toHaveTextContent(i18nName("status_badge.warning"));
    expect(warning).toHaveClass("bg-amber-100");
  });

  it("defaults to the neutral tone", () => {
    render(
      <StatusBadge testId="invoice.status.default" label={i18nName("status_badge.neutral")} />,
    );

    const badge = screen.getByRole("status", { name: i18nName("status_badge.neutral") });
    expect(badge).toBe(screen.getByTestId("invoice.status.default"));
    expect(badge).toHaveClass("bg-muted");
    expect(badge).not.toHaveClass("bg-emerald-100");
    expect(badge).not.toHaveClass("bg-amber-100");
  });
});
