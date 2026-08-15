import { cn } from "@/utils/cn";

export function StatusDot({
  tone,
  pulse,
  className,
  label,
}: {
  tone: "success" | "warning" | "danger" | "neutral" | "info";
  pulse?: boolean;
  className?: string;
  label?: string;
}) {
  const tones = {
    success: "bg-success",
    warning: "bg-warning",
    danger: "bg-danger",
    neutral: "bg-muted",
    info: "bg-info",
  };
  return (
    <span
      className={cn(
        "inline-block size-2 shrink-0 rounded-full",
        tones[tone],
        pulse && "animate-pulse",
        className,
      )}
      aria-label={label}
    />
  );
}
