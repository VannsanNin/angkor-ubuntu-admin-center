import { useCallback, useMemo, useState } from "react";
import { LayoutDashboard, Cpu } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { ErrorState } from "@/components/ui/ErrorState";
import { Badge } from "@/components/ui/Badge";
import { toast } from "@/stores/toast";
import { CommandError } from "@/services/tauri";
import { getCpuInfo, getDiskUsage, getHealthSummary, getMemoryInfo, getNetworkInterfaces, getSystemInfo } from "@/services/system";
import { usePolling } from "@/hooks/usePolling";
import { useNetworkRates } from "@/hooks/useNetworkRates";
import { SystemOverviewCard } from "@/features/dashboard/SystemOverviewCard";
import { ResourceCards } from "@/features/dashboard/ResourceCards";
import { HealthCard } from "@/features/dashboard/HealthCard";
import { QuickActions } from "@/features/dashboard/QuickActions";
import { formatBytes, formatDuration, formatPercent } from "@/utils/format";
import type { HealthSummary } from "@/types/system";

export function DashboardPage() {
  const system = usePolling(getSystemInfo, { manualOnly: true });
  const cpu = usePolling(getCpuInfo);
  const memory = usePolling(getMemoryInfo);
  const disks = usePolling(getDiskUsage);
  const network = usePolling(getNetworkInterfaces);
  const [health, setHealth] = useState<HealthSummary | null>(null);
  const [healthLoading, setHealthLoading] = useState(true);
  const [healthRefreshing, setHealthRefreshing] = useState(false);

  const loadHealth = useCallback(async () => {
    setHealthRefreshing(true);
    try {
      const result = await getHealthSummary();
      setHealth(result);
      setHealthLoading(false);
    } catch (err) {
      setHealthLoading(false);
      toast.fromCommandError(err as CommandError, "Could not load system health");
    } finally {
      setHealthRefreshing(false);
    }
  }, []);

  const rates = useNetworkRates(network.data);

  // Health is refreshed on demand and on a slow background cadence.
  useMemo(() => {
    void loadHealth();
    const id = window.setInterval(() => void loadHealth(), 60_000);
    return () => window.clearInterval(id);
  }, [loadHealth]);

  const handleCheckUpdates = useCallback(() => {
    void loadHealth().then(() => {
      const updates = health?.items.find((i) => i.id === "updates");
      if (!updates) return;
      if (updates.status === "ok") {
        toast.success("System is up to date");
      } else {
        toast.warning(updates.message, updates.detail);
      }
    });
  }, [loadHealth, health]);

  const fatalError = system.error ?? cpu.error ?? memory.error;

  return (
    <div>
      <PageHeader
        title="Dashboard"
        description={
          system.data
            ? `${system.data.os.prettyName} · ${system.data.hostname} · up ${formatDuration(system.data.uptimeSeconds)}`
            : "System overview"
        }
        icon={<LayoutDashboard className="size-5" aria-hidden />}
        actions={
          system.data ? (
            <Badge variant="primary" dot>
              {formatPercent(cpu.data?.usagePercent ?? 0)} CPU
            </Badge>
          ) : undefined
        }
      />

      {fatalError ? (
        <ErrorState error={fatalError} onRetry={() => system.reload()} />
      ) : (
        <div className="space-y-6">
          <ResourceCards
            cpu={cpu.data}
            memory={memory.data}
            disks={disks.data}
            network={network.data}
            rates={rates}
            loading={system.loading}
          />

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <SystemOverviewCard system={system.data} loading={system.loading} />
            </div>
            <div className="flex flex-col gap-6">
              <HealthCard
                health={health}
                loading={healthLoading}
                onRefresh={() => void loadHealth()}
                refreshing={healthRefreshing}
              />
              <QuickActions
                onCheckUpdates={handleCheckUpdates}
                checkingUpdates={healthRefreshing}
              />
            </div>
          </div>

          <p className="flex items-center gap-2 text-xs text-muted">
            <Cpu className="size-3.5" aria-hidden />
            Memory: {memory.data ? formatBytes(memory.data.totalBytes) : "—"} total · Disk:{" "}
            {disks.data?.[0] ? formatBytes(disks.data[0].totalBytes) : "—"} root · Load:{" "}
            {cpu.data ? cpu.data.loadAverage1.toFixed(2) : "—"}
          </p>
        </div>
      )}
    </div>
  );
}
