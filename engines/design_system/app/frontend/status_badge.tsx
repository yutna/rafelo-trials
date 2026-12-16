import { tv } from "./internal/tailwind";

const badge = tv({
  base: "inline-flex items-center rounded-card px-2 py-0.5 text-xs font-medium",
  variants: {
    tone: {
      neutral: "bg-muted text-slate-700",
      success: "bg-emerald-50 text-emerald-800",
      warning: "bg-amber-50 text-amber-800",
    },
  },
  defaultVariants: { tone: "neutral" },
});

type StatusBadgeProps = {
  testId: string;
  label: string;
  tone?: "neutral" | "success" | "warning";
  className?: string;
};

export function StatusBadge({ testId, label, tone, className }: StatusBadgeProps) {
  return (
    <span
      role="status"
      aria-label={label}
      data-testid={testId}
      className={badge({ tone, className })}
    >
      {label}
    </span>
  );
}
