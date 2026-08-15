import { useCallback, useEffect, useState } from "react";
import { useAppStore } from "@/stores/app";
import { useInterval } from "@/hooks/useInterval";

interface UsePollingResult<T> {
  data: T | null;
  loading: boolean;
  refreshing: boolean;
  error: string | null;
  reload: () => void;
}

/**
 * Poll a backend fetch function on the configured refresh interval.
 * `loading` is true only for the first fetch; `refreshing` for later ones.
 */
export function usePolling<T>(
  fetcher: () => Promise<T>,
  options?: { enabled?: boolean; manualOnly?: boolean },
): UsePollingResult<T> {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const enabled = options?.enabled ?? true;
  const manualOnly = options?.manualOnly ?? false;
  const intervalMs = useAppStore((s) => s.refreshIntervalMs);

  const fetchData = useCallback(
    async (isFirst: boolean) => {
      if (!enabled) return;
      try {
        if (isFirst) {
          setLoading(true);
        } else {
          setRefreshing(true);
        }
        const result = await fetcher();
        setData(result);
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : "An unknown error occurred");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [fetcher, enabled],
  );

  useEffect(() => {
    void fetchData(true);
  }, [fetchData]);

  useInterval(
    () => {
      void fetchData(false);
    },
    manualOnly || !enabled ? null : intervalMs,
  );

  const reload = useCallback(() => {
    void fetchData(true);
  }, [fetchData]);

  return { data, loading, refreshing, error, reload };
}
