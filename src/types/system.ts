/** System information types mirrored from the Rust backend. */

export interface OsInfo {
  name: string;
  prettyName: string;
  versionId: string;
  versionCodename: string;
  idLike: string;
  machineId: string;
}

export interface GpuInfo {
  vendor: string;
  model: string;
  driver: string | null;
}

export interface SystemInfo {
  hostname: string;
  os: OsInfo;
  kernel: string;
  architecture: string;
  desktopEnvironment: string | null;
  sessionType: string | null;
  cpuModel: string | null;
  cpuVendor: string | null;
  cpuCores: number;
  cpuThreads: number;
  physicalMemoryBytes: number;
  gpus: GpuInfo[];
  uptimeSeconds: number;
  bootTimeUnix: number;
  productName: string | null;
  isVirtualMachine: boolean;
}

export interface CpuCoreInfo {
  index: number;
  usagePercent: number;
}

export interface CpuInfo {
  model: string | null;
  vendor: string | null;
  architecture: string | null;
  cores: number;
  threads: number;
  usagePercent: number;
  perCore: CpuCoreInfo[];
  frequencyMhz: number | null;
  loadAverage1: number;
  loadAverage5: number;
  loadAverage15: number;
}

export interface MemoryInfo {
  totalBytes: number;
  availableBytes: number;
  freeBytes: number;
  usedBytes: number;
  cachedBytes: number;
  buffersBytes: number;
  swapTotalBytes: number;
  swapFreeBytes: number;
  swapUsedBytes: number;
  swapUsedPercent: number;
  usedPercent: number;
}

export interface DiskInfo {
  device: string;
  mountPoint: string;
  fileSystem: string;
  totalBytes: number;
  usedBytes: number;
  availableBytes: number;
  usedPercent: number;
  readOnly: boolean;
}

export interface NetworkInterface {
  name: string;
  macAddress: string | null;
  state: string | null;
  carrier: boolean | null;
  speedMbps: number | null;
  isWireless: boolean;
  ipv4: string[];
  ipv6: string[];
  gateway: string | null;
  rxBytes: number;
  txBytes: number;
  rxPackets: number;
  txPackets: number;
}

/** Feature detection result used to enable/disable feature areas. */
export interface Capabilities {
  apt: boolean;
  dpkg: boolean;
  systemd: boolean;
  ufw: boolean;
  docker: boolean;
  libvirt: boolean;
  apparmor: boolean;
  snap: boolean;
  journalctl: boolean;
  lspci: boolean;
  pkexec: boolean;
  sudo: boolean;
  gnomeTerminal: boolean;
  systemdTimers: boolean;
}

export type HealthStatus = "ok" | "warning" | "critical" | "unknown";

export interface HealthItem {
  id: string;
  status: HealthStatus;
  message: string;
  detail?: string;
}

export interface HealthSummary {
  items: HealthItem[];
  overall: HealthStatus;
}
