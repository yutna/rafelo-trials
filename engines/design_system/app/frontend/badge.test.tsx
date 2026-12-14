import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Badge } from "./badge";

describe("Badge", () => {
  it("renders its text as the accessible label with the neutral tone by default", () => {
    render(<Badge testId="badge" label="Open" />);

    const badge = screen.getByTestId("badge");
    expect(badge).toHaveTextContent("Open");
    expect(badge).toHaveAccessibleName("Open");
    expect(badge).toHaveClass("bg-slate-100");
  });

  it.each([
    { tone: "neutral", label: "Open", className: "bg-slate-100" },
    { tone: "success", label: "Paid", className: "bg-emerald-100" },
    { tone: "warning", label: "Overdue", className: "bg-amber-100" },
  ] as const)("renders the $tone tone with its label", ({ tone, label, className }) => {
    render(<Badge testId={`badge.${tone}`} tone={tone} label={label} />);

    const badge = screen.getByTestId(`badge.${tone}`);
    expect(badge).toHaveTextContent(label);
    expect(badge).toHaveAccessibleName(label);
    expect(badge).toHaveClass(className);
  });
});
