import { tv } from "./internal/tailwind";

type BadgeTone = "neutral" | "success" | "warning";

type BadgeProps = {
  testId: string;
  label: string;
  tone?: BadgeTone;
};

const badge = tv({
  base: "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium",
  variants: {
    tone: {
      neutral: "bg-slate-100 text-slate-700",
      success: "bg-emerald-100 text-emerald-800",
      warning: "bg-amber-100 text-amber-800",
    },
  },
  defaultVariants: { tone: "neutral" },
});

export function Badge({ testId, label, tone }: BadgeProps) {
  return (
    <span role="status" aria-label={label} data-testid={testId} className={badge({ tone })}>
      {label}
    </span>
  );
}
