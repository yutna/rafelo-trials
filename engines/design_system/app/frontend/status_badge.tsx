import { tv } from "./internal/tailwind";

const statusBadge = tv({
  base: "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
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
  label: string;
};

export function StatusBadge({ testId, tone, label }: StatusBadgeProps) {
  return (
    <span role="status" aria-label={label} data-testid={testId} className={statusBadge({ tone })}>
      {label}
    </span>
  );
}
