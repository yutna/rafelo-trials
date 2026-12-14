import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { StatusBadge } from "./status_badge";

const TONES = ["neutral", "success", "warning"] as const;
const LABELS: Record<(typeof TONES)[number], string> = {
  neutral: "Draft",
  success: "Paid",
  warning: "Overdue",
};

function renderTones() {
  render(
    <>
      {TONES.map((tone) => (
        <StatusBadge key={tone} testId={`badge.${tone}`} tone={tone} label={LABELS[tone]} />
      ))}
    </>,
  );
}

describe("StatusBadge", () => {
  it("uses the badge text as the accessible label for every tone", () => {
    renderTones();

    for (const tone of TONES) {
      const badge = screen.getByTestId(`badge.${tone}`);
      expect(badge).toHaveTextContent(LABELS[tone]);
      expect(badge).toHaveAccessibleName(LABELS[tone]);
    }
  });

  it("renders each tone with its own presentation", () => {
    renderTones();

    const classes = TONES.map((tone) => screen.getByTestId(`badge.${tone}`).className);
    expect(new Set(classes).size).toBe(TONES.length);
  });

  it("defaults to the neutral tone", () => {
    renderTones();
    render(<StatusBadge testId="badge.default" label={LABELS.neutral} />);

    expect(screen.getByTestId("badge.default").className).toBe(
      screen.getByTestId("badge.neutral").className,
    );
  });
});
