import { NavLink, useLocation } from "react-router-dom";
import { ChevronsLeft, ChevronsRight, Landmark } from "lucide-react";
import { NAV_SECTIONS, isNavItemAvailable } from "@/routes/nav";
import { useAppStore } from "@/stores/app";
import { useCapabilities } from "@/hooks/useCapabilities";
import { cn } from "@/utils/cn";

export function Sidebar() {
  const collapsed = useAppStore((s) => s.sidebarCollapsed);
  const toggleSidebar = useAppStore((s) => s.toggleSidebar);
  const { capabilities } = useCapabilities();
  const location = useLocation();

  return (
    <aside
      className={cn(
        "flex h-full shrink-0 flex-col border-r border-border bg-surface transition-[width] duration-200",
        collapsed ? "w-[68px]" : "w-[248px]",
      )}
      aria-label="Main navigation"
    >
      <div className="flex h-14 items-center gap-3 border-b border-border px-4">
        <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-primary to-accent text-white">
          <Landmark className="size-4.5" aria-hidden />
        </div>
        {!collapsed ? (
          <div className="min-w-0">
            <p className="truncate text-sm font-bold leading-tight text-text">
              Angkor Admin Center
            </p>
            <p className="text-[10px] font-medium uppercase tracking-wider text-muted">
              Ubuntu Administration
            </p>
          </div>
        ) : null}
      </div>

      <nav className="flex-1 overflow-y-auto overflow-x-hidden px-2 py-3">
        {NAV_SECTIONS.map((section) => {
          const items = section.items.filter((item) =>
            isNavItemAvailable(item, capabilities),
          );
          if (items.length === 0) return null;

          return (
            <div key={section.id} className="mb-4">
              {!collapsed ? (
                <p className="mb-1 px-3 text-[10px] font-semibold uppercase tracking-wider text-muted">
                  {section.label}
                </p>
              ) : (
                <div className="mx-2 mb-2 border-t border-border" aria-hidden />
              )}
              <ul className="space-y-0.5">
                {items.map((item) => {
                  const Icon = item.icon;
                  const active =
                    location.pathname === item.path ||
                    (item.path !== "/" && location.pathname.startsWith(item.path));
                  return (
                    <li key={item.path}>
                      <NavLink
                        to={item.path}
                        title={collapsed ? item.label : undefined}
                        className={cn(
                          "group relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                          collapsed && "justify-center px-2",
                          active
                            ? "bg-primary-soft text-primary"
                            : "text-text-secondary hover:bg-surface-hover hover:text-text",
                        )}
                      >
                        <Icon className="size-4 shrink-0" aria-hidden />
                        {!collapsed ? <span className="truncate">{item.label}</span> : null}
                        {item.status === "planned" && !collapsed ? (
                          <span
                            className="ml-auto rounded-full bg-surface-2 px-1.5 py-px text-[9px] font-semibold uppercase tracking-wide text-muted"
                            title="Planned for a later development phase"
                          >
                            Soon
                          </span>
                        ) : null}
                        {active ? (
                          <span className="absolute left-0 top-1/2 h-5 w-0.5 -translate-y-1/2 rounded-full bg-primary" />
                        ) : null}
                      </NavLink>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </nav>

      <div className="border-t border-border p-2">
        <button
          onClick={toggleSidebar}
          className={cn(
            "flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-text-secondary transition-colors hover:bg-surface-hover hover:text-text",
            collapsed && "justify-center px-2",
          )}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? (
            <ChevronsRight className="size-4" aria-hidden />
          ) : (
            <>
              <ChevronsLeft className="size-4" aria-hidden />
              <span>Collapse</span>
            </>
          )}
        </button>
      </div>
    </aside>
  );
}
