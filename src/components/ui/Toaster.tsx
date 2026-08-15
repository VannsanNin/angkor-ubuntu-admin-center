import { createPortal } from "react-dom";
import { CheckCircle2, AlertTriangle, XCircle, Info, X } from "lucide-react";
import { useToastStore, type ToastItem, type ToastVariant } from "@/stores/toast";
import { cn } from "@/utils/cn";

const variantConfig: Record<
  ToastVariant,
  { icon: typeof Info; classes: string; bar: string }
> = {
  success: { icon: CheckCircle2, classes: "text-success", bar: "bg-success" },
  warning: { icon: AlertTriangle, classes: "text-warning", bar: "bg-warning" },
  error: { icon: XCircle, classes: "text-danger", bar: "bg-danger" },
  info: { icon: Info, classes: "text-info", bar: "bg-info" },
};

function ToastView({ toast: item }: { toast: ToastItem }) {
  const dismiss = useToastStore((s) => s.dismiss);
  const { icon: Icon, classes, bar } = variantConfig[item.variant];

  return (
    <div
      className="pointer-events-auto relative w-80 overflow-hidden rounded-xl border border-border bg-surface shadow-pop"
      role="status"
      aria-live="polite"
    >
      <div className={cn("absolute inset-y-0 left-0 w-1", bar)} />
      <div className="flex items-start gap-3 px-4 py-3 pl-5">
        <Icon className={cn("mt-0.5 size-5 shrink-0", classes)} aria-hidden />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-text">{item.title}</p>
          {item.description ? (
            <p className="mt-0.5 break-words text-xs leading-relaxed text-text-secondary">
              {item.description}
            </p>
          ) : null}
        </div>
        <button
          onClick={() => dismiss(item.id)}
          className="rounded-md p-1 text-muted transition-colors hover:bg-surface-2 hover:text-text"
          aria-label="Dismiss notification"
        >
          <X className="size-3.5" />
        </button>
      </div>
    </div>
  );
}

export function Toaster() {
  const toasts = useToastStore((s) => s.toasts);
  if (toasts.length === 0) return null;

  return createPortal(
    <div className="pointer-events-none fixed right-4 top-4 z-[60] flex flex-col gap-2">
      {toasts.map((item) => (
        <ToastView key={item.id} toast={item} />
      ))}
    </div>,
    document.body,
  );
}
