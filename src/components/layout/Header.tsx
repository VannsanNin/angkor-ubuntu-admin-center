import { Moon, Sun, Monitor, Bell, RotateCw } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import { useThemeStore, type ThemeMode } from "@/stores/theme";
import { useToastStore } from "@/stores/toast";
import { cn } from "@/utils/cn";
import { findNavItem } from "@/routes/nav";

const themeIcon: Record<ThemeMode, typeof Sun> = {
  light: Sun,
  dark: Moon,
  system: Monitor,
};

const themeLabel: Record<ThemeMode, string> = {
  light: "Light theme",
  dark: "Dark theme",
  system: "System theme",
};

const themeOrder: ThemeMode[] = ["system", "light", "dark"];

function ThemeToggle() {
  const mode = useThemeStore((s) => s.mode);
  const setMode = useThemeStore((s) => s.setMode);
  const Icon = themeIcon[mode];

  const cycle = () => {
    const index = themeOrder.indexOf(mode);
    const next = themeOrder[index >= 0 ? (index + 1) % themeOrder.length : 0] ?? "system";
    setMode(next);
  };

  return (
    <button
      onClick={cycle}
      className="flex size-9 items-center justify-center rounded-lg text-text-secondary transition-colors hover:bg-surface-2 hover:text-text"
      title={themeLabel[mode]}
      aria-label={`Theme: ${themeLabel[mode]}. Click to change.`}
    >
      <Icon className="size-4.5" aria-hidden />
    </button>
  );
}

export function Header({ onRefresh }: { onRefresh?: () => void }) {
  const location = useLocation();
  const navigate = useNavigate();
  const item = findNavItem(location.pathname);
  const title = item?.label ?? "Angkor Ubuntu Admin Center";

  return (
    <header className="flex h-14 shrink-0 items-center justify-between gap-4 border-b border-border bg-surface px-5">
      <div className="min-w-0">
        <h2 className="truncate text-sm font-semibold text-text">{title}</h2>
      </div>
      <div className="flex items-center gap-1">
        {onRefresh ? (
          <button
            onClick={onRefresh}
            className="flex size-9 items-center justify-center rounded-lg text-text-secondary transition-colors hover:bg-surface-2 hover:text-text"
            title="Refresh"
            aria-label="Refresh"
          >
            <RotateCw className="size-4" aria-hidden />
          </button>
        ) : null}
        <ThemeToggle />
        <button
          onClick={() => navigate("/settings")}
          className="flex size-9 items-center justify-center rounded-lg text-text-secondary transition-colors hover:bg-surface-2 hover:text-text"
          title="Notifications"
          aria-label="Notifications"
        >
          <Bell className="size-4" aria-hidden />
        </button>
      </div>
    </header>
  );
}

export function NotificationBadge({ className }: { className?: string }) {
  const has = useToastStore((s) => s.toasts.length > 0);
  return (
    <span
      className={cn(
        "absolute -right-0.5 -top-0.5 size-2 rounded-full",
        has ? "bg-danger" : "bg-transparent",
        className,
      )}
    />
  );
}
