import type { ReactNode } from "react";
import { ArrowDown, ArrowUp, Box, Cpu, HardDrive, MemoryStick, Activity } from "lucide-react";
import { Card, CardContent } from "@/components/ui/Card";
import { Progress, progressTone } from "@/components/ui/Progress";
import { Skeleton } from "@/components/ui/Skeleton";
import { formatBytes, formatBytesPerSecond, formatPercent } from "@/utils/format";
import type { CpuInfo, DiskInfo, MemoryInfo, NetworkInterface } from "@/types/system";
import type { InterfaceRates } from "@/hooks/useNetworkRates";

function UsageCard({
  title,
  percent,
  used,
  total,
  icon,
  hint,
}: {
  title: string;
  percent: number;
  used: string;
  total: string;
  icon: ReactNode;
  hint?: string;
}) {
  return (
    <Card className="overflow-hidden">
      <CardContent className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-text">
            <span className="text-primary">{icon}</span>
            {title}
          </div>
          <span className="text-lg font-bold tabular-nums text-text">{formatPercent(percent)}</span>
        </div>
        <Progress value={percent} />
        <div className="flex items-center justify-between text-xs text-muted">
          <span>
            {used} <span className="text-muted/70">of</span> {total}
          </span>
          {hint ? <span className="max-w-[45%] truncate" title={hint}>{hint}</span> : null}
        </div>
      </CardContent>
    </Card>
  );
}

export function ResourceCards({
  cpu,
  memory,
  disks,
  network,
  rates,
  loading,
}: {
  cpu: CpuInfo | null;
  memory: MemoryInfo | null;
  disks: DiskInfo[] | null;
  network: NetworkInterface[] | null;
  rates: InterfaceRates[];
  loading: boolean;
}) {
  if (loading && !cpu && !memory) {
    return (
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-28 rounded-xl" />
        ))}
      </div>
    );
  }

  const mainDisk = disks?.find((d) => d.mountPoint === "/") ?? disks?.[0];
  const netRate = rates[0];

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
      <UsageCard
        title="CPU"
        percent={cpu?.usagePercent ?? 0}
        used={cpu ? formatPercent(cpu.usagePercent, 1) : "—"}
        total={cpu ? `${cpu.cores} cores / ${cpu.threads} threads` : "—"}
        icon={<Cpu className="size-4" aria-hidden />}
        hint={cpu?.model ?? undefined}
      />
      <UsageCard
        title="Memory"
        percent={memory?.usedPercent ?? 0}
        used={memory ? formatBytes(memory.usedBytes) : "—"}
        total={memory ? formatBytes(memory.totalBytes) : "—"}
        icon={<MemoryStick className="size-4" aria-hidden />}
        hint={
          memory && memory.cachedBytes > 0 ? `${formatBytes(memory.cachedBytes)} cached` : undefined
        }
      />
      <UsageCard
        title="Disk"
        percent={mainDisk?.usedPercent ?? 0}
        used={mainDisk ? formatBytes(mainDisk.usedBytes) : "—"}
        total={mainDisk ? formatBytes(mainDisk.totalBytes) : "—"}
        icon={<HardDrive className="size-4" aria-hidden />}
        hint={mainDisk ? mainDisk.mountPoint : undefined}
      />
      <UsageCard
        title="Swap"
        percent={memory?.swapUsedPercent ?? 0}
        used={memory ? formatBytes(memory.swapUsedBytes) : "—"}
        total={memory ? formatBytes(memory.swapTotalBytes) : "—"}
        icon={<Box className="size-4" aria-hidden />}
      />
      <Card className="overflow-hidden xl:col-span-2">
        <CardContent className="space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-text">
            <Activity className="size-4 text-primary" aria-hidden />
            Network Activity
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="flex items-center gap-3 rounded-lg bg-success-soft px-3 py-2.5">
              <ArrowDown className="size-4 text-success" aria-hidden />
              <div>
                <p className="text-[10px] font-medium uppercase tracking-wider text-muted">Download</p>
                <p className="text-sm font-semibold tabular-nums text-text">
                  {netRate ? formatBytesPerSecond(netRate.rxBytesPerSec) : "—"}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-lg bg-info-soft px-3 py-2.5">
              <ArrowUp className="size-4 text-info" aria-hidden />
              <div>
                <p className="text-[10px] font-medium uppercase tracking-wider text-muted">Upload</p>
                <p className="text-sm font-semibold tabular-nums text-text">
                  {netRate ? formatBytesPerSecond(netRate.txBytesPerSec) : "—"}
                </p>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-muted">
            <span>{network?.filter((i) => i.carrier === true).length ?? 0} active interface(s)</span>
            <span>
              Up:{" "}
              {formatBytes(
                network?.reduce((sum, i) => sum + i.txBytes, 0) ?? 0,
                0,
              )}
            </span>
            <span>
              Down:{" "}
              {formatBytes(
                network?.reduce((sum, i) => sum + i.rxBytes, 0) ?? 0,
                0,
              )}
            </span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export function progressColor(percent: number) {
  return progressTone(percent);
}
