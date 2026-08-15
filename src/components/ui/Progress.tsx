import { cn } from "@/utils/cn";

export type ProgressTone = "default" | "success" | "warning" | "danger" | "info";

const toneClasses: Record<ProgressTone, string> = {
  default: "bg-primary",
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-danger",
  info: "bg-info",
};

export function progressTone(value: number): ProgressTone {
  if (value >= 90) return "danger";
  if (value >= 75) return "warning";
  return "success";
}

interface ProgressProps {
  value: number;
  tone?: ProgressTone;
  className?: string;
  animated?: boolean;
  label?: string;
}

export function Progress({ value, tone, className, animated, label }: ProgressProps) {
  const clamped = Math.min(100, Math.max(0, value));
  const resolvedTone = tone ?? progressTone(clamped);
  return (
    <div
      className={cn("relative h-2 w-full overflow-hidden rounded-full bg-surface-2", className)}
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
    >
      <div
        className={cn(
          "h-full rounded-full transition-[width] duration-500 ease-out",
          toneClasses[resolvedTone],
          animated && "after:absolute after:inset-0 after:animate-pulse",
        )}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}
