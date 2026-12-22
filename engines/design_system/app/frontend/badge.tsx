import type { ReactNode } from "react";

import { tv } from "./internal/tailwind";

const badge = tv({
  base: "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium",
  variants: {
    tone: {
      neutral: "bg-muted text-muted-foreground",
      success: "bg-emerald-100 text-emerald-900",
      warning: "bg-amber-100 text-amber-900",
    },
  },
  defaultVariants: { tone: "neutral" },
});

type BadgeProps = {
  testId: string;
  tone?: "neutral" | "success" | "warning";
  children: ReactNode;
};

export function Badge({ testId, tone, children }: BadgeProps) {
  return (
    <span role="status" data-testid={testId} className={badge({ tone })}>
      {children}
    </span>
  );
}
