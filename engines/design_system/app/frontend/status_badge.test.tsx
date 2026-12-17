import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { i18nName } from "./internal/test_i18n";
import { StatusBadge } from "./status_badge";

const TONES = ["neutral", "success", "warning"] as const;

describe("StatusBadge", () => {
  it("renders its label as text and as its accessible name", () => {
    render(<StatusBadge testId="invoices.status" label={i18nName("status_badge.label")} />);

    const badge = screen.getByRole("status", { name: i18nName("status_badge.label") });
    expect(badge).toBeVisible();
    expect(badge).toHaveTextContent(i18nName("status_badge.label"));
    expect(badge).toHaveAttribute("data-testid", "invoices.status");
  });

  it.each(TONES)("renders the %s tone with its accessible label", (tone) => {
    render(
      <StatusBadge
        testId={`invoices.status.${tone}`}
        tone={tone}
        label={i18nName("status_badge.label")}
      />,
    );

    const badge = screen.getByTestId(`invoices.status.${tone}`);
    expect(badge).toBeVisible();
    expect(badge).toHaveAccessibleName(i18nName("status_badge.label"));
    expect(badge).toHaveTextContent(i18nName("status_badge.label"));
  });

  it("defaults to the neutral tone and renders each tone with a distinct style", () => {
    render(
      <>
        <StatusBadge testId="status.default" label={i18nName("status_badge.label")} />
        {TONES.map((tone) => (
          <StatusBadge
            key={tone}
            testId={`status.${tone}`}
            tone={tone}
            label={i18nName("status_badge.label")}
          />
        ))}
      </>,
    );

    expect(screen.getByTestId("status.default").className).toBe(
      screen.getByTestId("status.neutral").className,
    );
    const classes = TONES.map((tone) => screen.getByTestId(`status.${tone}`).className);
    expect(new Set(classes).size).toBe(TONES.length);
  });
});
