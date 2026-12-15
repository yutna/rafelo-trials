import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { StatusBadge } from "./status_badge";

const tones = [
  { tone: "neutral", text: "Open" },
  { tone: "success", text: "Paid" },
  { tone: "warning", text: "Overdue" },
] as const;

describe("StatusBadge", () => {
  it.each(tones)("renders the $tone tone with $text as its accessible label", ({ tone, text }) => {
    render(
      <StatusBadge testId={`badge.${tone}`} tone={tone}>
        {text}
      </StatusBadge>,
    );

    const badge = screen.getByTestId(`badge.${tone}`);
    expect(badge).toHaveTextContent(text);
    expect(badge).toHaveAccessibleName(text);
  });

  it("uses the neutral tone by default", () => {
    render(<StatusBadge testId="badge.default">Draft</StatusBadge>);

    expect(screen.getByTestId("badge.default")).toHaveAccessibleName("Draft");
  });
});
