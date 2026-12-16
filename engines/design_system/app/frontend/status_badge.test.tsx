import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { i18nName } from "./internal/test_i18n";
import { StatusBadge } from "./status_badge";

describe("StatusBadge", () => {
  it("renders every tone with its text as the accessible label", () => {
    render(
      <>
        <StatusBadge
          testId="invoice.status.neutral"
          tone="neutral"
          label={i18nName("status_badge.draft")}
        />
        <StatusBadge
          testId="invoice.status.success"
          tone="success"
          label={i18nName("status_badge.paid")}
        />
        <StatusBadge
          testId="invoice.status.warning"
          tone="warning"
          label={i18nName("status_badge.overdue")}
        />
      </>,
    );

    for (const [testId, name] of [
      ["invoice.status.neutral", i18nName("status_badge.draft")],
      ["invoice.status.success", i18nName("status_badge.paid")],
      ["invoice.status.warning", i18nName("status_badge.overdue")],
    ] as const) {
      expect(screen.getByTestId(testId)).toHaveTextContent(name);
      expect(screen.getByTestId(testId)).toHaveAccessibleName(name);
    }

    expect(screen.getByRole("status", { name: i18nName("status_badge.draft") })).toHaveTextContent(
      i18nName("status_badge.draft"),
    );
    expect(screen.getByRole("status", { name: i18nName("status_badge.paid") })).toHaveTextContent(
      i18nName("status_badge.paid"),
    );
    expect(
      screen.getByRole("status", { name: i18nName("status_badge.overdue") }),
    ).toHaveTextContent(i18nName("status_badge.overdue"));
  });

  it("defaults to the neutral tone", () => {
    const { rerender } = render(
      <StatusBadge testId="invoice.status" label={i18nName("status_badge.draft")} />,
    );
    const defaultClass = screen.getByTestId("invoice.status").className;

    rerender(
      <StatusBadge testId="invoice.status" tone="neutral" label={i18nName("status_badge.draft")} />,
    );

    expect(screen.getByTestId("invoice.status").className).toBe(defaultClass);
  });
});
