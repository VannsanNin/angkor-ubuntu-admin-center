import { useCallback, useEffect } from "react";
import { create } from "zustand";
import { getCapabilities } from "@/services/system";
import type { Capabilities } from "@/types/system";

interface CapabilitiesState {
  capabilities: Capabilities | null;
  loading: boolean;
  error: string | null;
  loaded: boolean;
  load: () => Promise<void>;
}

export const useCapabilitiesStore = create<CapabilitiesState>((set, get) => ({
  capabilities: null,
  loading: false,
  error: null,
  loaded: false,
  load: async () => {
    if (get().loading || get().loaded) return;
    set({ loading: true, error: null });
    try {
      const capabilities = await getCapabilities();
      set({ capabilities, loading: false, loaded: true });
    } catch (err) {
      set({
        loading: false,
        error: err instanceof Error ? err.message : "Failed to load capabilities",
      });
    }
  },
}));

/**
 * Load feature detection once on startup. Returns the detected capabilities so
 * the UI can enable or disable whole feature areas.
 */
export function useCapabilities(): {
  capabilities: Capabilities | null;
  loading: boolean;
  error: string | null;
  loaded: boolean;
} {
  const load = useCallback(() => {
    void useCapabilitiesStore.getState().load();
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return {
    capabilities: useCapabilitiesStore((s) => s.capabilities),
    loading: useCapabilitiesStore((s) => s.loading),
    error: useCapabilitiesStore((s) => s.error),
    loaded: useCapabilitiesStore((s) => s.loaded),
  };
}
