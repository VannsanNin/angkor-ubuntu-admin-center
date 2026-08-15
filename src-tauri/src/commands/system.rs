//! Read-only system information IPC commands.
//!
//! These commands are safe for unprivileged execution: they only read system
//! state and never modify anything. Commands that change system state live in
//! later phases and are gated by privilege checks.

use crate::error::CommandResult;
use crate::system::{health, info};

/// Aggregate system overview (hostname, OS, kernel, CPU, RAM, GPU, uptime).
#[tauri::command]
pub fn system_info() -> CommandResult<info::SystemInfo> {
    CommandResult::from_result(info::system_info())
}

/// CPU usage, per-core usage, frequency and load average.
#[tauri::command]
pub fn cpu_info() -> CommandResult<info::CpuInfo> {
    CommandResult::ok(info::cpu_info())
}

/// Memory and swap usage.
#[tauri::command]
pub fn memory_info() -> CommandResult<info::MemoryInfo> {
    CommandResult::ok(info::memory_info())
}

/// Mounted filesystems and usage.
#[tauri::command]
pub fn disk_usage() -> CommandResult<Vec<info::DiskInfo>> {
    CommandResult::ok(info::disk_usage())
}

/// Network interfaces with addresses and counters.
#[tauri::command]
pub fn network_interfaces() -> CommandResult<Vec<info::NetworkInterface>> {
    CommandResult::ok(info::network_interfaces())
}

/// Feature detection for optional components (Docker, libvirt, ...).
#[tauri::command]
pub fn capabilities() -> CommandResult<info::Capabilities> {
    CommandResult::ok(info::capabilities())
}

/// Read-only health report used by the dashboard.
#[tauri::command]
pub fn health_summary() -> CommandResult<health::HealthSummary> {
    CommandResult::ok(health::health_summary())
}

/// Launch the default terminal emulator in the background.
#[tauri::command]
pub fn open_terminal() -> CommandResult<String> {
    let terminal = ["gnome-terminal", "x-terminal-emulator", "konsole", "xfce4-terminal", "xterm"]
        .iter()
        .find_map(|name| crate::system::find_binary(name));
    match terminal {
        Some(path) => {
            let program = path.to_string_lossy().to_string();
            match std::process::Command::new(&program)
                .stdin(std::process::Stdio::null())
                .stdout(std::process::Stdio::null())
                .stderr(std::process::Stdio::null())
                .spawn()
            {
                Ok(_) => CommandResult::ok(program),
                Err(err) => CommandResult::err(crate::error::AppError::with_details(
                    crate::error::codes::COMMAND_FAILED,
                    "Could not launch a terminal.",
                    err.to_string(),
                )),
            }
        }
        None => CommandResult::err(crate::error::AppError::new(
            crate::error::codes::NOT_FOUND,
            "No terminal emulator was found on this system.",
        )),
    }
}

/// Liveness check used by the frontend on startup.
#[tauri::command]
pub fn ping() -> CommandResult<String> {
    CommandResult::ok("pong".into())
}
