import type { ReactNode } from "react";

import { tv } from "./internal/tailwind";

const badge = tv({
  base: "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium leading-5",
  variants: {
    tone: {
      neutral: "bg-muted text-muted-foreground",
      success: "bg-success-surface text-success-foreground",
      warning: "bg-warning-surface text-warning-foreground",
    },
  },
  defaultVariants: { tone: "neutral" },
});

type StatusBadgeProps = {
  testId: string;
  tone?: "neutral" | "success" | "warning";
  children: ReactNode;
};

// The badge's text is its accessible label: no aria-label overrides it and no
// colour alone carries the state (FE-07, FE-09).
export function StatusBadge({ testId, tone, children }: StatusBadgeProps) {
  return (
    <span data-testid={testId} className={badge({ tone })}>
      {children}
    </span>
  );
}
