import { create } from "zustand";
import { persist } from "zustand/middleware";

export type ThemeMode = "light" | "dark" | "system";
export type ResolvedTheme = "light" | "dark";

const STORAGE_KEY = "angkor.theme";
const prefersDark = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-color-scheme: dark)").matches;

export function resolveTheme(mode: ThemeMode): ResolvedTheme {
  if (mode === "system") return prefersDark() ? "dark" : "light";
  return mode;
}

interface ThemeState {
  mode: ThemeMode;
  theme: ResolvedTheme;
  setMode: (mode: ThemeMode) => void;
}

/** Apply the resolved theme class to <html>. */
export function applyTheme(theme: ResolvedTheme): void {
  const root = document.documentElement;
  root.classList.toggle("dark", theme === "dark");
  root.style.colorScheme = theme;
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set) => ({
      mode: "system",
      theme: "light",
      setMode: (mode) =>
        set((state) => ({ mode, theme: resolveTheme(mode) === state.theme ? state.theme : resolveTheme(mode) })),
    }),
    {
      name: STORAGE_KEY,
      partialize: (state) => ({ mode: state.mode }),
    },
  ),
);

let mediaListenerAttached = false;

/** Initialize the theme on startup and react to system theme changes. */
export function initTheme(): void {
  const { mode } = useThemeStore.getState();
  const theme = resolveTheme(mode);
  useThemeStore.setState({ theme });
  applyTheme(theme);

  if (!mediaListenerAttached && typeof window !== "undefined") {
    mediaListenerAttached = true;
    window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
      if (useThemeStore.getState().mode === "system") {
        const resolved = resolveTheme("system");
        useThemeStore.setState({ theme: resolved });
        applyTheme(resolved);
      }
    });
  }

  useThemeStore.subscribe((state) => applyTheme(state.theme));
}
