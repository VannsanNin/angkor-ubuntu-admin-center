import { Monitor } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card, CardContent, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Progress, progressTone } from "@/components/ui/Progress";
import { ErrorState } from "@/components/ui/ErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import { usePolling } from "@/hooks/usePolling";
import { getCpuInfo, getDiskUsage, getMemoryInfo, getNetworkInterfaces, getSystemInfo } from "@/services/system";
import { formatBytes, formatDuration, formatMhz, formatPercent } from "@/utils/format";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Card>
      <CardHeader title={title} />
      <CardContent>{children}</CardContent>
    </Card>
  );
}

function KV({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2">
      <span className="text-sm text-text-secondary">{k}</span>
      <span className="max-w-[65%] truncate text-right text-sm font-medium text-text">{v}</span>
    </div>
  );
}

export function SystemPage() {
  const system = usePolling(getSystemInfo, { manualOnly: true });
  const cpu = usePolling(getCpuInfo);
  const memory = usePolling(getMemoryInfo);
  const disks = usePolling(getDiskUsage);
  const network = usePolling(getNetworkInterfaces);

  const error = system.error ?? cpu.error;

  if (error) {
    return (
      <div>
        <PageHeader title="System" description="Detailed system information" />
        <ErrorState error={error} onRetry={system.reload} />
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="System"
        description="Operating system, hardware and resource details"
        icon={<Monitor className="size-5" aria-hidden />}
      />
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <Section title="Operating System">
            {system.loading && !system.data ? (
              <Skeleton className="h-40" />
            ) : system.data ? (
              <div className="grid grid-cols-1 gap-x-8 sm:grid-cols-2">
                <KV k="Hostname" v={system.data.hostname} />
                <KV k="Ubuntu version" v={system.data.os.prettyName} />
                <KV k="Version code" v={system.data.os.versionCodename || "—"} />
                <KV k="Kernel" v={system.data.kernel} />
                <KV k="Architecture" v={system.data.architecture} />
                <KV k="Boot time" v={new Date(system.data.bootTimeUnix * 1000).toLocaleString()} />
                <KV k="Uptime" v={formatDuration(system.data.uptimeSeconds)} />
                <KV
                  k="Desktop environment"
                  v={system.data.desktopEnvironment ?? system.data.sessionType ?? "—"}
                />
                <KV k="Machine ID" v={system.data.os.machineId || "—"} />
                <KV k="Product" v={system.data.productName ?? "—"} />
              </div>
            ) : null}
          </Section>

          <Section title="CPU">
            {cpu.loading && !cpu.data ? (
              <Skeleton className="h-40" />
            ) : cpu.data ? (
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-x-8 gap-y-1 sm:grid-cols-2">
                  <KV k="Model" v={cpu.data.model ?? "—"} />
                  <KV k="Vendor" v={cpu.data.vendor ?? "—"} />
                  <KV k="Cores / Threads" v={`${cpu.data.cores} / ${cpu.data.threads}`} />
                  <KV k="Frequency" v={formatMhz(cpu.data.frequencyMhz)} />
                  <KV k="Load average" v={`${cpu.data.loadAverage1.toFixed(2)} / ${cpu.data.loadAverage5.toFixed(2)} / ${cpu.data.loadAverage15.toFixed(2)}`} />
                  <KV k="Usage" v={formatPercent(cpu.data.usagePercent, 1)} />
                </div>
                <div>
                  <p className="mb-2 text-xs font-medium uppercase tracking-wider text-muted">
                    Per-core usage
                  </p>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {cpu.data.perCore.map((core) => (
                      <div
                        key={core.index}
                        className="rounded-lg border border-border bg-surface-2/40 px-3 py-2"
                      >
                        <div className="mb-1 flex items-center justify-between text-xs">
                          <span className="text-muted">CPU {core.index}</span>
                          <span className="font-medium tabular-nums text-text">
                            {formatPercent(core.usagePercent, 0)}
                          </span>
                        </div>
                        <Progress value={core.usagePercent} className="h-1.5" />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : null}
          </Section>

          <Section title="Memory">
            {memory.loading && !memory.data ? (
              <Skeleton className="h-40" />
            ) : memory.data ? (
              <div className="space-y-4">
                <div>
                  <div className="mb-1 flex items-center justify-between text-sm">
                    <span className="text-text">Used {formatPercent(memory.data.usedPercent, 1)}</span>
                    <span className="text-muted">
                      {formatBytes(memory.data.usedBytes)} of {formatBytes(memory.data.totalBytes)}
                    </span>
                  </div>
                  <Progress value={memory.data.usedPercent} />
                </div>
                <div className="grid grid-cols-1 gap-x-8 sm:grid-cols-2">
                  <KV k="Total" v={formatBytes(memory.data.totalBytes)} />
                  <KV k="Available" v={formatBytes(memory.data.availableBytes)} />
                  <KV k="Free" v={formatBytes(memory.data.freeBytes)} />
                  <KV k="Cached" v={formatBytes(memory.data.cachedBytes)} />
                  <KV k="Swap used" v={`${formatBytes(memory.data.swapUsedBytes)} (${formatPercent(memory.data.swapUsedPercent, 1)})`} />
                  <KV k="Swap total" v={formatBytes(memory.data.swapTotalBytes)} />
                </div>
              </div>
            ) : null}
          </Section>
        </div>

        <div className="space-y-6">
          <Section title="GPU">
            {system.data?.gpus.length ? (
              <div className="space-y-3">
                {system.data.gpus.map((gpu, i) => (
                  <div key={i} className="rounded-lg border border-border p-3">
                    <p className="text-sm font-semibold text-text">{gpu.model}</p>
                    <p className="mt-1 text-xs text-muted">
                      Vendor: {gpu.vendor}
                      {gpu.driver ? ` · Driver: ${gpu.driver}` : ""}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted">No GPU information available.</p>
            )}
          </Section>

          <Section title="Storage">
            <div className="space-y-3">
              {disks.data?.map((disk) => (
                <div key={`${disk.device}-${disk.mountPoint}`} className="space-y-1">
                  <div className="flex items-center justify-between text-sm">
                    <span className="flex min-w-0 items-center gap-2">
                      <span className="truncate font-medium text-text">{disk.mountPoint}</span>
                      <Badge variant="outline">{disk.fileSystem}</Badge>
                      {disk.readOnly ? <Badge variant="warning">read-only</Badge> : null}
                    </span>
                    <span className="ml-2 shrink-0 text-muted">
                      {formatPercent(disk.usedPercent, 0)} · {formatBytes(disk.availableBytes)} free
                    </span>
                  </div>
                  <Progress
                    value={disk.usedPercent}
                    tone={progressTone(disk.usedPercent)}
                    className="h-1.5"
                  />
                  <p className="text-[11px] text-muted">
                    {disk.device} · {formatBytes(disk.totalBytes)} total
                  </p>
                </div>
              ))}
            </div>
          </Section>

          <Section title="Network Interfaces">
            <div className="space-y-3">
              {network.data?.map((iface) => (
                <div
                  key={iface.name}
                  className="flex items-center justify-between gap-3 rounded-lg border border-border px-3 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="flex items-center gap-2 text-sm font-medium text-text">
                      {iface.name}
                      {iface.isWireless ? <Badge variant="info">wifi</Badge> : null}
                    </p>
                    <p className="truncate text-xs text-muted">
                      {iface.ipv4[0] ?? "—"}
                      {iface.speedMbps ? ` · ${iface.speedMbps} Mb/s` : ""}
                    </p>
                  </div>
                  <Badge
                    variant={
                      iface.carrier === true
                        ? "success"
                        : iface.state === "up"
                          ? "warning"
                          : "outline"
                    }
                    dot
                  >
                    {iface.carrier === true ? "up" : "down"}
                  </Badge>
                </div>
              ))}
              {!network.data?.length ? (
                <p className="text-sm text-muted">No network interfaces found.</p>
              ) : null}
            </div>
          </Section>
        </div>
      </div>
    </div>
  );
}
