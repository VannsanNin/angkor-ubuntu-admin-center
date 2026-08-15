import type { ReactNode } from "react";
import { Cpu, MemoryStick, Monitor, Box, Globe, Timer, CpuIcon, MonitorCheck } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { Badge } from "@/components/ui/Badge";
import { formatBytes, formatDuration } from "@/utils/format";
import type { SystemInfo } from "@/types/system";

function InfoRow({ icon, label, value }: { icon: ReactNode; label: string; value: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2">
      <div className="flex items-center gap-2.5 text-text-secondary">
        <span className="text-muted">{icon}</span>
        <span className="text-sm">{label}</span>
      </div>
      <div className="text-right text-sm font-medium text-text">{value}</div>
    </div>
  );
}

export function SystemOverviewCard({
  system,
  loading,
}: {
  system: SystemInfo | null;
  loading: boolean;
}) {
  return (
    <Card>
      <CardHeader
        title="System"
        description="Hardware and operating system overview"
        icon={<Monitor className="size-4" aria-hidden />}
        action={
          system?.isVirtualMachine ? (
            <Badge variant="info">Virtual machine</Badge>
          ) : system?.productName ? (
            <Badge variant="default">{system.productName}</Badge>
          ) : undefined
        }
      />
      <CardContent className="divide-y divide-border">
        {loading && !system ? (
          <div className="space-y-3 py-2">
            {Array.from({ length: 7 }).map((_, i) => (
              <Skeleton key={i} className="h-5" />
            ))}
          </div>
        ) : system ? (
          <>
            <InfoRow
              icon={<MonitorCheck className="size-4" aria-hidden />}
              label="Hostname"
              value={system.hostname}
            />
            <InfoRow
              icon={<Globe className="size-4" aria-hidden />}
              label="Ubuntu version"
              value={system.os.prettyName}
            />
            <InfoRow
              icon={<CpuIcon className="size-4" aria-hidden />}
              label="Kernel"
              value={system.kernel}
            />
            <InfoRow
              icon={<Cpu className="size-4" aria-hidden />}
              label="CPU"
              value={
                system.cpuModel ? (
                  <span className="line-clamp-1 max-w-[280px]">{system.cpuModel}</span>
                ) : (
                  "—"
                )
              }
            />
            <InfoRow
              icon={<MemoryStick className="size-4" aria-hidden />}
              label="RAM"
              value={formatBytes(system.physicalMemoryBytes)}
            />
            <InfoRow
              icon={<Box className="size-4" aria-hidden />}
              label="GPU"
              value={
                system.gpus.length > 0 ? (
                  <span className="line-clamp-1 max-w-[280px]">
                    {system.gpus.map((g) => g.model).join(" · ")}
                  </span>
                ) : (
                  "—"
                )
              }
            />
            <InfoRow
              icon={<Timer className="size-4" aria-hidden />}
              label="Uptime"
              value={formatDuration(system.uptimeSeconds)}
            />
          </>
        ) : null}
      </CardContent>
    </Card>
  );
}
