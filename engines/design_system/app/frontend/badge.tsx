import type { ReactNode } from "react";

import type { BadgeTone } from "./badge.types";

import { tv } from "./internal/tailwind";

type BadgeProps = {
  testId: string;
  tone?: BadgeTone;
  children: ReactNode;
};

const badge = tv({
  base: "inline-flex items-center rounded-full px-2 py-0.5 text-sm font-medium",
  variants: {
    tone: {
      neutral: "bg-muted text-slate-900",
      success: "bg-emerald-100 text-emerald-800",
      warning: "bg-amber-100 text-amber-800",
    },
  },
  defaultVariants: { tone: "neutral" },
});

export function Badge({ testId, tone, children }: BadgeProps) {
  return (
    <span data-testid={testId} className={badge({ tone })}>
      {children}
    </span>
  );
}
