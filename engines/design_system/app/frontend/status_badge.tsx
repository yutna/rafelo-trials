import { tv } from "./internal/tailwind";

const statusBadge = tv({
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

type StatusBadgeProps = {
  testId: string;
  label: string;
  tone?: "neutral" | "success" | "warning";
};

export function StatusBadge({ testId, label, tone }: StatusBadgeProps) {
  return (
    <span role="status" aria-label={label} data-testid={testId} className={statusBadge({ tone })}>
      {label}
    </span>
  );
}
