import { tv } from "./internal/tailwind";

const badge = tv({
  base: "inline-flex items-center rounded-card px-2 py-1 text-sm font-medium",
  variants: {
    tone: {
      neutral: "bg-muted text-slate-900",
      success: "bg-emerald-50 text-emerald-800",
      warning: "bg-amber-50 text-amber-900",
    },
  },
  defaultVariants: { tone: "neutral" },
});

type StatusBadgeTone = "neutral" | "success" | "warning";

type StatusBadgeProps = {
  testId: string;
  tone?: StatusBadgeTone;
  label: string;
};

export function StatusBadge({ testId, tone, label }: StatusBadgeProps) {
  return (
    <span role="status" aria-label={label} data-testid={testId} className={badge({ tone })}>
      {label}
    </span>
  );
}
