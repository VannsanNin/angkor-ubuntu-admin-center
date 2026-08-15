import { invoke } from "@tauri-apps/api/core";
import { CommandError, isTauriRuntime } from "@/services/tauri";
import type { CommandResult } from "@/types/common";
import type {
  Capabilities,
  CpuInfo,
  DiskInfo,
  HealthSummary,
  MemoryInfo,
  NetworkInterface,
  SystemInfo,
} from "@/types/system";

function runtimeCheck(): void {
  if (!isTauriRuntime()) {
    throw new CommandError({
      code: "TAURI_RUNTIME_REQUIRED",
      message: "This application requires the desktop runtime.",
    });
  }
}

/** Invoke a backend command and unwrap the CommandResult envelope. */
export async function invokeResult<T>(
  command: string,
  args?: Record<string, unknown>,
): Promise<T> {
  runtimeCheck();
  const result = await invoke<CommandResult<T>>(command, args);
  if (!result.success || result.data === undefined) {
    throw new CommandError(result.error ?? { code: "INTERNAL", message: "Unknown backend error" });
  }
  return result.data;
}

export async function getSystemInfo(): Promise<SystemInfo> {
  return invokeResult<SystemInfo>("system_info");
}

export async function getCpuInfo(): Promise<CpuInfo> {
  return invokeResult<CpuInfo>("cpu_info");
}

export async function getMemoryInfo(): Promise<MemoryInfo> {
  return invokeResult<MemoryInfo>("memory_info");
}

export async function getDiskUsage(): Promise<DiskInfo[]> {
  return invokeResult<DiskInfo[]>("disk_usage");
}

export async function getNetworkInterfaces(): Promise<NetworkInterface[]> {
  return invokeResult<NetworkInterface[]>("network_interfaces");
}

export async function getCapabilities(): Promise<Capabilities> {
  return invokeResult<Capabilities>("capabilities");
}

export async function getHealthSummary(): Promise<HealthSummary> {
  return invokeResult<HealthSummary>("health_summary");
}

export async function openTerminal(): Promise<string> {
  return invokeResult<string>("open_terminal");
}

export async function pingBackend(): Promise<string> {
  return invokeResult<string>("ping");
}
