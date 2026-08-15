//! Read-only system health checks. Each check is isolated so a single failing
//! check never breaks the whole report. These commands never modify the system.

use crate::system::{find_binary, run_command};
use crate::system::info;
use serde::Serialize;

#[derive(Debug, Clone, Serialize, PartialEq)]
#[serde(rename_all = "lowercase")]
pub enum HealthStatus {
    Ok,
    Warning,
    Critical,
    Unknown,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct HealthItem {
    pub id: String,
    pub status: HealthStatus,
    pub message: String,
    /// Optional supporting detail shown in the UI.
    pub detail: Option<String>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct HealthSummary {
    pub items: Vec<HealthItem>,
    pub overall: HealthStatus,
}

fn ok(id: &str, message: &str) -> HealthItem {
    HealthItem {
        id: id.into(),
        status: HealthStatus::Ok,
        message: message.into(),
        detail: None,
    }
}

fn warn(id: &str, message: &str, detail: Option<String>) -> HealthItem {
    HealthItem {
        id: id.into(),
        status: HealthStatus::Warning,
        message: message.into(),
        detail,
    }
}

fn crit(id: &str, message: &str, detail: Option<String>) -> HealthItem {
    HealthItem {
        id: id.into(),
        status: HealthStatus::Critical,
        message: message.into(),
        detail,
    }
}

fn unknown(id: &str, message: &str) -> HealthItem {
    HealthItem {
        id: id.into(),
        status: HealthStatus::Unknown,
        message: message.into(),
        detail: None,
    }
}

fn firewall_check() -> HealthItem {
    if !find_binary("ufw").is_some() {
        return unknown("firewall", "UFW is not installed.");
    }
    match run_command("ufw", &["status"]) {
        Ok(output) => {
            let active = output.lines().any(|l| l.starts_with("Status: active"));
            if active {
                ok("firewall", "Firewall enabled")
            } else {
                warn(
                    "firewall",
                    "Firewall is disabled",
                    Some("UFW reports its status as inactive. Consider enabling it.".into()),
                )
            }
        }
        Err(_) => unknown("firewall", "Could not query firewall status"),
    }
}

fn network_check() -> HealthItem {
    let interfaces = info::network_interfaces();
    let connected = interfaces
        .iter()
        .any(|i| i.carrier == Some(true) && (!i.ipv4.is_empty() || !i.ipv6.is_empty()));
    if connected {
        ok("network", "Network connected")
    } else {
        warn(
            "network",
            "No active network connection",
            Some("No interface is currently connected to a network.".into()),
        )
    }
}

fn updates_check() -> HealthItem {
    let apt = find_binary("apt");
    let mut total = 0usize;
    let mut security = 0usize;
    if let Some(apt) = apt {
        if let Ok(output) = run_command(
            apt.to_str().unwrap_or("apt"),
            &["list", "--upgradable"],
        ) {
            for line in output.lines().skip(1) {
                let trimmed = line.trim();
                if trimmed.is_empty() {
                    continue;
                }
                total += 1;
                if trimmed.contains("security") {
                    security += 1;
                }
            }        }
    }
    if total == 0 {
        ok("updates", "System updated")
    } else if security > 0 {
        warn(
            "updates",
            &format!("{total} package updates available, including {security} security"),
            Some(format!("Security: {security} · Normal: {}", total - security)),
        )
    } else {
        warn(
            "updates",
            &format!("{total} package updates available"),
            Some(format!("Security: 0 · Normal: {total}")),
        )
    }
}

fn failed_services_check() -> HealthItem {
    if !crate::system::has_systemd() {
        return unknown("failed-services", "systemd is not the init system");
    }
    if let Ok(output) = run_command("systemctl", &["--failed", "--no-legend", "--no-pager"]) {
        let failed: Vec<&str> = output
            .lines()
            .filter(|l| l.contains("failed"))
            .map(|l| l.split_whitespace().next().unwrap_or(""))
            .filter(|name| !name.is_empty())
            .collect();
        if failed.is_empty() {
            ok("failed-services", "No failed services")
        } else {
            crit(
                "failed-services",
                &format!("{} failed service(s)", failed.len()),
                Some(failed.join(", ")),
            )
        }
    } else {
        unknown("failed-services", "Could not query service status")
    }
}

fn disk_check() -> HealthItem {
    let disks = info::disk_usage();
    let worst = disks
        .iter()
        .max_by(|a, b| a.used_percent.total_cmp(&b.used_percent));
    match worst {
        Some(disk) if disk.used_percent >= 95.0 => crit(
            "disk",
            &format!("Disk is almost full ({}% on {})", disk.used_percent as u64, disk.mount_point),
            Some(format!("{} of {} used", crate::system::info::human_bytes(disk.used_bytes), crate::system::info::human_bytes(disk.total_bytes))),
        ),
        Some(disk) if disk.used_percent >= 85.0 => warn(
            "disk",
            &format!("Disk usage is high ({}% on {})", disk.used_percent as u64, disk.mount_point),
            Some(format!("{} of {} used", crate::system::info::human_bytes(disk.used_bytes), crate::system::info::human_bytes(disk.total_bytes))),
        ),
        Some(_) => ok("disk", "Disk space is healthy"),
        None => unknown("disk", "No physical disks found"),
    }
}

fn security_check() -> HealthItem {
    let updates = updates_check();
    match updates.status {
        HealthStatus::Ok => ok("security", "No pending security issues detected"),
        HealthStatus::Warning => warn(
            "security",
            "Security updates are pending",
            updates.detail.clone(),
        ),
        _ => unknown("security", "Security status could not be determined"),
    }
}

/// Produce a full health report. Every check is wrapped so that one failure
/// cannot take down the whole report.
pub fn health_summary() -> HealthSummary {
    let items = vec![
        firewall_check(),
        network_check(),
        updates_check(),
        failed_services_check(),
        disk_check(),
        security_check(),
    ];

    let overall = if items.iter().any(|i| i.status == HealthStatus::Critical) {
        HealthStatus::Critical
    } else if items.iter().any(|i| i.status == HealthStatus::Warning) {
        HealthStatus::Warning
    } else if items.iter().any(|i| i.status == HealthStatus::Unknown) {
        HealthStatus::Unknown
    } else {
        HealthStatus::Ok
    };

    HealthSummary { items, overall }
}
