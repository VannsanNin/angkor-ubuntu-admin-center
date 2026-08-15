import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface AppSettings {
  /** Monitoring refresh interval in milliseconds. */
  refreshIntervalMs: number;
  /** Whether live charts are enabled. */
  chartsEnabled: boolean;
  /** Sidebar collapsed state. */
  sidebarCollapsed: boolean;
  /** System tray notifications enabled. */
  notificationsEnabled: boolean;
}

interface AppState extends AppSettings {
  setSettings: (patch: Partial<AppSettings>) => void;
  toggleSidebar: () => void;
}

const DEFAULT_SETTINGS: AppSettings = {
  refreshIntervalMs: 2000,
  chartsEnabled: true,
  sidebarCollapsed: false,
  notificationsEnabled: true,
};

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      ...DEFAULT_SETTINGS,
      setSettings: (patch) => set(patch),
      toggleSidebar: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
    }),
    {
      name: "angkor.settings",
      partialize: (state) => ({
        refreshIntervalMs: state.refreshIntervalMs,
        chartsEnabled: state.chartsEnabled,
        sidebarCollapsed: state.sidebarCollapsed,
        notificationsEnabled: state.notificationsEnabled,
      }),
    },
  ),
);
