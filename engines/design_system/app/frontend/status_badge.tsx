import { tv } from "./internal/tailwind";

const badge = tv({
  base: "inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium",
  variants: {
    tone: {
      neutral: "bg-muted text-slate-900",
      success: "bg-emerald-100 text-emerald-900",
      warning: "bg-amber-100 text-amber-900",
    },
  },
  defaultVariants: { tone: "neutral" },
});

type StatusBadgeProps = {
  testId: string;
  tone?: "neutral" | "success" | "warning";
  children: string;
};

export function StatusBadge({ testId, tone, children }: StatusBadgeProps) {
  return (
    <span role="status" aria-label={children} data-testid={testId} className={badge({ tone })}>
      {children}
    </span>
  );
}
