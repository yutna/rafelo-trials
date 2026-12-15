import { tv } from "./internal/tailwind";

const statusBadge = tv({
  base: "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium",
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
  tone?: "neutral" | "success" | "warning";
  children: string;
};

export function StatusBadge({ testId, tone, children }: StatusBadgeProps) {
  return (
    <span
      role="status"
      aria-label={children}
      data-testid={testId}
      className={statusBadge({ tone })}
    >
      {children}
    </span>
  );
}
