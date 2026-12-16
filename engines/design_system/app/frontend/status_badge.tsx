import { tv } from "./internal/tailwind";

const statusBadge = tv({
  base: "inline-flex items-center rounded-card px-2.5 py-1 text-sm font-medium text-slate-900",
  variants: {
    tone: {
      neutral: "bg-muted",
      success: "bg-success/10",
      warning: "bg-warning/10",
    },
  },
  defaultVariants: { tone: "neutral" },
});

type StatusBadgeTone = "neutral" | "success" | "warning";

type StatusBadgeProps = {
  testId: string;
  label: string;
  tone?: StatusBadgeTone;
};

export function StatusBadge({ testId, label, tone = "neutral" }: StatusBadgeProps) {
  return (
    <span role="status" aria-label={label} data-testid={testId} className={statusBadge({ tone })}>
      {label}
    </span>
  );
}
