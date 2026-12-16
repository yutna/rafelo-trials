import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { i18nName } from "./internal/test_i18n";
import { StatusBadge } from "./status_badge";

const TONES = ["neutral", "success", "warning"] as const;

describe("StatusBadge", () => {
  it.each(TONES)("renders the %s tone with its text as the accessible label", (tone) => {
    render(
      <StatusBadge testId={`badge.${tone}`} tone={tone} label={i18nName("status_badge.label")} />,
    );

    const badge = screen.getByRole("status", { name: i18nName("status_badge.label") });

    expect(badge).toHaveAttribute("data-testid", `badge.${tone}`);
    expect(badge).toHaveTextContent(i18nName("status_badge.label"));
  });

  it("gives every tone its own styling and defaults to neutral", () => {
    const { rerender } = render(
      <StatusBadge testId="badge.default" label={i18nName("status_badge.label")} />,
    );
    const defaultClass = screen.getByTestId("badge.default").className;
    const classes = new Set([defaultClass]);

    for (const tone of TONES) {
      rerender(
        <StatusBadge testId="badge.tone" tone={tone} label={i18nName("status_badge.label")} />,
      );
      classes.add(screen.getByTestId("badge.tone").className);
    }

    expect(classes.size).toBe(TONES.length);
  });
});
