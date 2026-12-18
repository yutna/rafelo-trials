import { tv } from "./internal/tailwind";

type StatusBadgeTone = "neutral" | "success" | "warning";

const statusBadge = tv({
  base: "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
  variants: {
    tone: {
      neutral: "bg-slate-100 text-slate-700",
      success: "bg-emerald-100 text-emerald-800",
      warning: "bg-amber-100 text-amber-900",
    },
  },
  defaultVariants: { tone: "neutral" },
});

type StatusBadgeProps = {
  testId: string;
  label: string;
  tone?: StatusBadgeTone;
};

export function StatusBadge({ testId, label, tone }: StatusBadgeProps) {
  return (
    <span role="status" aria-label={label} data-testid={testId} className={statusBadge({ tone })}>
      {label}
    </span>
  );
}
