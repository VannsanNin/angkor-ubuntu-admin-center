import { AlertTriangle, RotateCw } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { friendlyMessage } from "@/services/tauri";
import type { CommandError } from "@/services/tauri";

export function ErrorState({
  error,
  title = "Something went wrong",
  onRetry,
}: {
  error: CommandError | string | null;
  title?: string;
  onRetry?: () => void;
}) {
  const message =
    typeof error === "string"
      ? error
      : error
        ? friendlyMessage(error)
        : "An unexpected error occurred.";

  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-danger/30 bg-danger-soft px-6 py-10 text-center">
      <div className="flex size-11 items-center justify-center rounded-full bg-danger/10 text-danger">
        <AlertTriangle className="size-5" aria-hidden />
      </div>
      <div>
        <p className="text-sm font-semibold text-text">{title}</p>
        <p className="mt-1 max-w-md text-xs text-text-secondary">{message}</p>
      </div>
      {onRetry ? (
        <Button variant="outline" size="sm" icon={<RotateCw className="size-3.5" />} onClick={onRetry}>
          Retry
        </Button>
      ) : null}
    </div>
  );
}
