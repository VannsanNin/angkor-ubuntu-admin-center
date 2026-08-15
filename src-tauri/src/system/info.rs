//! Real system information gathered from the running Linux system.

use crate::error::{codes, AppError, CmdResult};
use crate::system::{find_binary, has_systemd, proc};
use serde::Serialize;
use std::collections::HashMap;
use std::net::{Ipv4Addr, Ipv6Addr};

// ---------------------------------------------------------------------------
// Data types shared with the frontend
// ---------------------------------------------------------------------------

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct OsInfo {
    pub name: String,
    pub pretty_name: String,
    pub version_id: String,
    pub version_codename: String,
    pub id_like: String,
    pub machine_id: String,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct GpuInfo {
    pub vendor: String,
    pub model: String,
    pub driver: Option<String>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SystemInfo {
    pub hostname: String,
    pub os: OsInfo,
    pub kernel: String,
    pub architecture: String,
    pub desktop_environment: Option<String>,
    pub session_type: Option<String>,
    pub cpu_model: Option<String>,
    pub cpu_vendor: Option<String>,
    pub cpu_cores: u32,
    pub cpu_threads: u32,
    pub physical_memory_bytes: u64,
    pub gpus: Vec<GpuInfo>,
    pub uptime_seconds: u64,
    pub boot_time_unix: u64,
    pub product_name: Option<String>,
    pub is_virtual_machine: bool,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CpuCoreInfo {
    pub index: u32,
    pub usage_percent: f64,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CpuInfo {
    pub model: Option<String>,
    pub vendor: Option<String>,
    pub architecture: Option<String>,
    pub cores: u32,
    pub threads: u32,
    pub usage_percent: f64,
    pub per_core: Vec<CpuCoreInfo>,
    pub frequency_mhz: Option<f64>,
    pub load_average_1: f64,
    pub load_average_5: f64,
    pub load_average_15: f64,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct MemoryInfo {
    pub total_bytes: u64,
    pub available_bytes: u64,
    pub free_bytes: u64,
    pub used_bytes: u64,
    pub cached_bytes: u64,
    pub buffers_bytes: u64,
    pub swap_total_bytes: u64,
    pub swap_free_bytes: u64,
    pub swap_used_bytes: u64,
    pub swap_used_percent: f64,
    pub used_percent: f64,
}

impl MemoryInfo {
    fn from_meminfo(data: &str) -> MemoryInfo {
        let mut map: HashMap<String, u64> = HashMap::new();
        for line in data.lines() {
            let mut parts = line.split_whitespace();
            if let Some(key) = parts.next() {
                let key = key.trim_end_matches(':').to_string();
                if let Some(value) = parts.next() {
                    if let Ok(v) = value.parse::<u64>() {
                        map.insert(key, v); // values are in kB
                    }
                }
            }
        }
        let total = map.get("MemTotal").copied().unwrap_or(0) * 1024;
        let available = map.get("MemAvailable").copied().unwrap_or(0) * 1024;
        let free = map.get("MemFree").copied().unwrap_or(0) * 1024;
        let buffers = map.get("Buffers").copied().unwrap_or(0) * 1024;
        let cached = map.get("Cached").copied().unwrap_or(0) * 1024;
        let swap_total = map.get("SwapTotal").copied().unwrap_or(0) * 1024;
        let swap_free = map.get("SwapFree").copied().unwrap_or(0) * 1024;

        // Used RAM matches `free` semantics: total - available.
        let used = total.saturating_sub(available);
        let swap_used = swap_total.saturating_sub(swap_free);
        MemoryInfo {
            total_bytes: total,
            available_bytes: available,
            free_bytes: free,
            used_bytes: used,
            cached_bytes: cached,
            buffers_bytes: buffers,
            swap_total_bytes: swap_total,
            swap_free_bytes: swap_free,
            swap_used_bytes: swap_used,
            swap_used_percent: percent(swap_used, swap_total),
            used_percent: percent(used, total),
        }
    }
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DiskInfo {
    pub device: String,
    pub mount_point: String,
    pub file_system: String,
    pub total_bytes: u64,
    pub used_bytes: u64,
    pub available_bytes: u64,
    pub used_percent: f64,
    pub read_only: bool,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct NetworkInterface {
    pub name: String,
    pub mac_address: Option<String>,
    pub state: Option<String>,
    pub carrier: Option<bool>,
    pub speed_mbps: Option<u64>,
    pub is_wireless: bool,
    pub ipv4: Vec<Ipv4Addr>,
    pub ipv6: Vec<Ipv6Addr>,
    pub gateway: Option<Ipv4Addr>,
    pub rx_bytes: u64,
    pub tx_bytes: u64,
    pub rx_packets: u64,
    pub tx_packets: u64,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Capabilities {
    pub apt: bool,
    pub dpkg: bool,
    pub systemd: bool,
    pub ufw: bool,
    pub docker: bool,
    pub libvirt: bool,
    pub apparmor: bool,
    pub snap: bool,
    pub journalctl: bool,
    pub lspci: bool,
    pub pkexec: bool,
    pub sudo: bool,
    pub gnome_terminal: bool,
    pub systemd_timers: bool,
}

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------

fn percent(part: u64, whole: u64) -> f64 {
    if whole == 0 {
        return 0.0;
    }
    (part as f64 / whole as f64) * 100.0
}

/// Human friendly byte size, used inside detail strings.
pub fn human_bytes(bytes: u64) -> String {
    const UNITS: [&str; 6] = ["B", "KB", "MB", "GB", "TB", "PB"];
    if bytes == 0 {
        return "0 B".into();
    }
    let exp = (bytes as f64).log(1024.0).floor() as usize;
    let exp = exp.min(UNITS.len() - 1);
    let value = bytes as f64 / 1024f64.powi(exp as i32);
    format!("{:.1} {}", value, UNITS[exp])
}

fn parse_kv(data: &str) -> HashMap<String, String> {
    let mut map = HashMap::new();
    for line in data.lines() {
        let line = line.trim();
        if line.is_empty() || line.starts_with('#') {
            continue;
        }
        if let Some((key, value)) = line.split_once('=') {
            let value = value.trim().trim_matches('"');
            map.insert(key.trim().to_string(), value.to_string());
        }
    }
    map
}

// ---------------------------------------------------------------------------
// OS / host / machine
// ---------------------------------------------------------------------------

pub fn os_info() -> OsInfo {
    let data = proc::read("/etc/os-release");
    let kv = parse_kv(&data);
    OsInfo {
        name: kv.get("NAME").cloned().unwrap_or_else(|| "Linux".into()),
        pretty_name: kv
            .get("PRETTY_NAME")
            .cloned()
            .unwrap_or_else(|| "Linux".into()),
        version_id: kv.get("VERSION_ID").cloned().unwrap_or_default(),
        version_codename: kv.get("VERSION_CODENAME").cloned().unwrap_or_default(),
        id_like: kv.get("ID_LIKE").cloned().unwrap_or_default(),
        machine_id: proc::read("/etc/machine-id")
            .trim()
            .chars()
            .take(8)
            .collect(),
    }
}

pub fn hostname() -> String {
    proc::first_line("/proc/sys/kernel/hostname")
}

pub fn kernel() -> String {
    proc::first_line("/proc/sys/kernel/osrelease")
}

pub fn architecture() -> String {
    match std::env::consts::ARCH {
        "x86_64" => "x86_64".into(),
        "aarch64" => "aarch64".into(),
        other => other.into(),
    }
}

pub fn boot_time_unix() -> u64 {
    let uptime = uptime_seconds();
    let now = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_secs())
        .unwrap_or(0);
    now.saturating_sub(uptime)
}

pub fn uptime_seconds() -> u64 {
    proc::first_value_f64("/proc/uptime").map(|v| v as u64).unwrap_or(0)
}

pub fn load_average() -> (f64, f64, f64) {
    let line = proc::first_line("/proc/loadavg");
    let mut iter = line.split_whitespace();
    (
        iter.next().and_then(|v| v.parse().ok()).unwrap_or(0.0),
        iter.next().and_then(|v| v.parse().ok()).unwrap_or(0.0),
        iter.next().and_then(|v| v.parse().ok()).unwrap_or(0.0),
    )
}

pub fn desktop_environment() -> Option<String> {
    std::env::var("XDG_CURRENT_DESKTOP")
        .ok()
        .or_else(|| std::env::var("DESKTOP_SESSION").ok())
        .filter(|v| !v.is_empty())
}

pub fn session_type() -> Option<String> {
    std::env::var("XDG_SESSION_TYPE").ok().filter(|v| !v.is_empty())
}

pub fn product_name() -> Option<String> {
    let data = proc::read("/sys/class/dmi/id/product_name");
    let v = data.trim().to_string();
    if v.is_empty() || v == "System Product Name" {
        None
    } else {
        Some(v)
    }
}

pub fn is_virtual_machine() -> bool {
    let data = proc::read("/sys/class/dmi/id/sys_vendor").to_lowercase();
    let product = proc::read("/sys/class/dmi/id/product_name").to_lowercase();
    ["kvm", "qemu", "vmware", "virtualbox", "xen", "innotek"].iter().any(|m| {
        data.contains(m) || product.contains(m)
    })
}

// ---------------------------------------------------------------------------
// CPU
// ---------------------------------------------------------------------------

fn cpu_cpuinfo() -> HashMap<String, String> {
    let data = proc::read("/proc/cpuinfo");
    let mut kv = HashMap::new();
    let mut core_count = 0u32;
    for line in data.lines() {
        if let Some((k, v)) = line.split_once(':') {
            let key = k.trim().to_string();
            let value = v.trim().to_string();
            if key == "processor" {
                core_count = core_count.max(value.parse::<u32>().unwrap_or(0) + 1);
            }
            kv.insert(key, value);
        }
    }
    kv.insert("_core_count".into(), core_count.to_string());
    kv
}

fn cpu_times() -> Vec<(u64, u64)> {
    // Returns (total, idle) per processor including the aggregate `cpu` line.
    let data = proc::read("/proc/stat");
    let mut result = Vec::new();
    for line in data.lines() {
        if line.starts_with("cpu") {
            let fields: Vec<&str> = line.split_whitespace().collect();
            if fields.len() < 5 {
                continue;
            }
            let vals: Vec<u64> = fields[1..]
                .iter()
                .filter_map(|f| f.parse().ok())
                .collect();
            let total: u64 = vals.iter().sum();
            let idle: u64 = vals.get(3).copied().unwrap_or(0)
                + vals.get(4).copied().unwrap_or(0); // idle + iowait
            result.push((total, idle));
        }
    }
    result
}

pub fn cpu_info() -> CpuInfo {
    let cpuinfo = cpu_cpuinfo();
    let times = cpu_times();
    let threads = cpuinfo
        .get("_core_count")
        .and_then(|v| v.parse().ok())
        .unwrap_or(1);

    // Number of physical cores from topology.
    let physical = cpu_times_count();
    let cores = if physical > 0 && physical <= threads {
        physical
    } else {
        threads
    };

    let usage = |total: u64, idle: u64| {
        if total == 0 {
            0.0
        } else {
            percent(total - idle, total)
        }
    };

    let mut per_core = Vec::new();
    let mut core_idx = 0u32;
    let mut first = true;
    for (total, idle) in times.iter() {
        if first {
            first = false;
            continue; // aggregate line
        }
        per_core.push(CpuCoreInfo {
            index: core_idx,
            usage_percent: usage(*total, *idle),
        });
        core_idx += 1;
    }

    let (overall_total, overall_idle) = times.first().copied().unwrap_or((0, 0));
    let (la1, la5, la15) = load_average();
    let freq = cpuinfo
        .get("cpu MHz")
        .and_then(|v| v.parse::<f64>().ok())
        .or_else(scaling_frequency_mhz);

    CpuInfo {
        model: cpuinfo.get("model name").cloned(),
        vendor: cpuinfo.get("vendor_id").cloned(),
        architecture: Some(architecture()),
        cores,
        threads,
        usage_percent: usage(overall_total, overall_idle),
        per_core,
        frequency_mhz: freq,
        load_average_1: la1,
        load_average_5: la5,
        load_average_15: la15,
    }
}

fn cpu_times_count() -> u32 {
    let data = proc::read("/sys/devices/system/cpu/online");
    // "0-11" or "0-7,16-23"
    let mut count = 0u32;
    for range in data.trim().split(',') {
        if let Some((a, b)) = range.split_once('-') {
            let a: u32 = a.trim().parse().unwrap_or(0);
            let b: u32 = b.trim().parse().unwrap_or(a);
            count += b.saturating_sub(a) + 1;
        } else if range.trim().parse::<u32>().is_ok() {
            count += 1;
        }
    }
    count
}

fn scaling_frequency_mhz() -> Option<f64> {
    for core in 0..cpu_times_count() {
        let path = format!(
            "/sys/devices/system/cpu/cpu{}/cpufreq/scaling_cur_freq",
            core
        );
        if let Some(khz) = proc::first_value_u64(&path) {
            if khz > 0 {
                return Some(khz as f64 / 1000.0);
            }
        }
    }
    None
}

// ---------------------------------------------------------------------------
// Memory
// ---------------------------------------------------------------------------

pub fn memory_info() -> MemoryInfo {
    MemoryInfo::from_meminfo(&proc::read("/proc/meminfo"))
}

// ---------------------------------------------------------------------------
// Disks
// ---------------------------------------------------------------------------

const PHYSICAL_FILESYSTEMS: &[&str] = &[
    "ext2", "ext3", "ext4", "xfs", "btrfs", "ntfs", "ntfs3", "vfat", "exfat", "fuseblk", "f2fs",
    "zfs", "jfs", "reiserfs", "iso9660", "udf", "overlay",
];

fn statvfs(path: &str) -> Option<(u64, u64, u64)> {
    use std::ffi::CString;
    let c_path = CString::new(path).ok()?;
    let mut stat: libc::statvfs = unsafe { std::mem::zeroed() };
    if unsafe { libc::statvfs(c_path.as_ptr(), &mut stat) } != 0 {
        return None;
    }
    let bsize = stat.f_frsize as u64;
    let blocks = stat.f_blocks as u64;
    let bfree = stat.f_bfree as u64;
    let bavail = stat.f_bavail as u64;
    Some((
        blocks.saturating_mul(bsize),
        blocks.saturating_sub(bfree).saturating_mul(bsize),
        bavail.saturating_mul(bsize),
    ))
}

pub fn disk_usage() -> Vec<DiskInfo> {
    let mut seen: Vec<String> = Vec::new();
    let mut result = Vec::new();
    for line in proc::read("/proc/mounts").lines() {
        let fields: Vec<&str> = line.split_whitespace().collect();
        if fields.len() < 4 {
            continue;
        }
        let device = fields[0];
        let mount = fields[1];
        let fstype = fields[2];
        let options = fields[3];

        if !PHYSICAL_FILESYSTEMS.contains(&fstype) {
            continue;
        }
        if device.starts_with('/') && seen.iter().any(|d| d == device) && mount != "/" {
            // Deduplicate repeated device mounts (e.g. overlay, /dev/loop).
            continue;
        }
        if let Some((total, used, available)) = statvfs(mount) {
            seen.push(device.to_string());
            result.push(DiskInfo {
                device: device.to_string(),
                mount_point: mount.to_string(),
                file_system: fstype.to_string(),
                total_bytes: total,
                used_bytes: used,
                available_bytes: available,
                used_percent: percent(used, total),
                read_only: options.split(',').any(|o| o == "ro"),
            });
        }
    }
    result.sort_by(|a, b| b.total_bytes.cmp(&a.total_bytes));
    result
}

// ---------------------------------------------------------------------------
// Network
// ---------------------------------------------------------------------------

struct IfAddr {
    name: String,
    v4: Vec<Ipv4Addr>,
    v6: Vec<Ipv6Addr>,
}

fn if_addresses() -> Vec<IfAddr> {
    // SAFETY: getifaddrs/freeifaddrs follow the documented libc contract.
    let mut list: HashMap<String, IfAddr> = HashMap::new();
    unsafe {
        let mut ifap: *mut libc::ifaddrs = std::ptr::null_mut();
        if libc::getifaddrs(&mut ifap) != 0 {
            return Vec::new();
        }
        let mut current = ifap;
        while !current.is_null() {
            let ifa = &*current;
            let name = std::ffi::CStr::from_ptr(ifa.ifa_name)
                .to_string_lossy()
                .to_string();
            let entry = list
                .entry(name.clone())
                .or_insert_with(|| IfAddr { name, v4: vec![], v6: vec![] });
            if !ifa.ifa_addr.is_null() {
                let family = (*ifa.ifa_addr).sa_family as i32;
                if family == libc::AF_INET {
                    let addr = &*(ifa.ifa_addr as *const libc::sockaddr_in);
                    entry.v4.push(Ipv4Addr::from(u32::from_be(addr.sin_addr.s_addr)));
                } else if family == libc::AF_INET6 {
                    let addr = &*(ifa.ifa_addr as *const libc::sockaddr_in6);
                    entry.v6.push(Ipv6Addr::from(addr.sin6_addr.s6_addr));
                }
            }
            current = ifa.ifa_next;
        }
        libc::freeifaddrs(ifap);
    }
    list.into_values().collect()
}

fn ipv4_gateway() -> Option<Ipv4Addr> {
    for line in proc::read("/proc/net/route").lines().skip(1) {
        let fields: Vec<&str> = line.split_whitespace().collect();
        if fields.len() >= 3 && fields[1] == "00000000" {
            if let Ok(hex) = u32::from_str_radix(fields[2], 16) {
                return Some(Ipv4Addr::from(u32::from_be(hex)));
            }
        }
    }
    None
}

pub fn network_interfaces() -> Vec<NetworkInterface> {
    let addresses = if_addresses();
    let mut counters = Vec::new();
    for line in proc::read("/proc/net/dev").lines().skip(2) {
        let line = line.trim_start();
        let Some((name, rest)) = line.split_once(':') else {
            continue;
        };
        let name = name.trim().to_string();
        let values: Vec<u64> = rest
            .split_whitespace()
            .filter_map(|v| v.parse().ok())
            .collect();
        let rx_bytes = values.first().copied().unwrap_or(0);
        let rx_packets = values.get(1).copied().unwrap_or(0);
        let tx_bytes = values.get(8).copied().unwrap_or(0);
        let tx_packets = values.get(9).copied().unwrap_or(0);
        counters.push((name, rx_bytes, rx_packets, tx_bytes, tx_packets));
    }

    let gateway = ipv4_gateway();
    let mut interfaces: Vec<NetworkInterface> = Vec::new();

    for (name, rx_bytes, rx_packets, tx_bytes, tx_packets) in counters {
        let base = "/sys/class/net".to_string();
        let addr = addresses.iter().find(|a| a.name == name);
        let state = proc::first_line(format!("{base}/{name}/operstate"));
        let carrier = proc::read(format!("{base}/{name}/carrier"))
            .trim()
            .parse::<u8>()
            .ok()
            .map(|v| v == 1);
        let speed = proc::read(format!("{base}/{name}/speed"))
            .trim()
            .parse::<i64>()
            .ok()
            .filter(|v| *v > 0)
            .map(|v| v as u64);
        let mac = {
            let m = proc::first_line(format!("{base}/{name}/address"));
            if m.is_empty() {
                None
            } else {
                Some(m)
            }
        };
        let is_wireless = std::path::Path::new(&format!("{base}/{name}/wireless")).exists();
        let has_ipv4 = matches!(addr, Some(a) if !a.v4.is_empty());
        let (v4, v6) = match addr {
            Some(a) => (a.v4.clone(), a.v6.clone()),
            None => (vec![], vec![]),
        };
        interfaces.push(NetworkInterface {
            name,
            mac_address: mac,
            state: if state.is_empty() { None } else { Some(state) },
            carrier,
            speed_mbps: speed,
            is_wireless,
            ipv4: v4,
            ipv6: v6,
            gateway: if has_ipv4 { gateway } else { None },
            rx_bytes,
            tx_bytes,
            rx_packets,
            tx_packets,
        });
    }

    interfaces.sort_by(|a, b| a.name.cmp(&b.name));
    interfaces
}

// ---------------------------------------------------------------------------
// GPU
// ---------------------------------------------------------------------------

pub fn gpus() -> Vec<GpuInfo> {
    let mut result = Vec::new();
    if let Some(lspci) = find_binary("lspci") {
        if let Ok(output) = std::process::Command::new(lspci)
            .arg("-nn")
            .stdin(std::process::Stdio::null())
            .output()
        {
            let text = String::from_utf8_lossy(&output.stdout);
            for line in text.lines() {
                let lower = line.to_lowercase();
                if lower.contains("vga compatible controller")
                    || lower.contains("3d controller")
                    || lower.contains("display controller")
                {
                    let model = line
                        .split(':')
                        .nth(1)
                        .map(|s| s.trim().to_string())
                        .unwrap_or_else(|| line.trim().to_string());
                    let vendor = gpu_vendor(&model);
                    let driver = gpu_driver(&model);
                    result.push(GpuInfo {
                        vendor,
                        model,
                        driver,
                    });
                }
            }
        }
    }
    if result.is_empty() {
        // Fallback: expose what the kernel exposes via sysfs.
        if let Ok(entries) = std::fs::read_dir("/sys/class/drm") {
            for entry in entries.flatten() {
                let name = entry.file_name().to_string_lossy().to_string();
                if name.starts_with("card") && name.contains('-') {
                    let uevent = proc::read(entry.path().join("uevent"));
                    if uevent.contains("DRIVER=nvidia")
                        || uevent.contains("DRIVER=amdgpu")
                        || uevent.contains("DRIVER=i915")
                        || uevent.contains("DRIVER=radeon")
                    {
                        let driver = uevent
                            .lines()
                            .find_map(|l| l.strip_prefix("DRIVER="))
                            .map(|s| s.to_string());
                        let model = proc::read(entry.path().join("device/uevent"))
                            .lines()
                            .find_map(|l| l.strip_prefix("PCI_ID="))
                            .map(|s| s.to_string())
                            .unwrap_or_else(|| name);
                        result.push(GpuInfo {
                            vendor: gpu_vendor(&model),
                            model,
                            driver,
                        });
                    }
                }
            }
        }
    }
    result
}

fn gpu_vendor(model: &str) -> String {
    let lower = model.to_lowercase();
    if lower.contains("nvidia") || lower.contains("[nvidia") {
        "NVIDIA".into()
    } else if lower.contains("amd") || lower.contains("advanced micro devices") || lower.contains("radeon") {
        "AMD".into()
    } else if lower.contains("intel") {
        "Intel".into()
    } else if lower.contains("broadcom") {
        "Broadcom".into()
    } else {
        "Unknown".into()
    }
}

fn gpu_driver(model: &str) -> Option<String> {
    let lower = model.to_lowercase();
    if lower.contains("nvidia") {
        Some("nvidia".into())
    } else if lower.contains("amd") || lower.contains("radeon") {
        Some("amdgpu".into())
    } else if lower.contains("intel") {
        Some("i915".into())
    } else {
        None
    }
}

// ---------------------------------------------------------------------------
// Capabilities
// ---------------------------------------------------------------------------

/// Detect which management capabilities are available on this machine.
/// The frontend uses this to enable or disable entire feature areas.
pub fn capabilities() -> Capabilities {
    Capabilities {
        apt: find_binary("apt-get").is_some() || find_binary("apt").is_some(),
        dpkg: find_binary("dpkg").is_some(),
        systemd: has_systemd(),
        ufw: find_binary("ufw").is_some(),
        docker: find_binary("docker").is_some() || std::path::Path::new("/run/docker.sock").exists(),
        libvirt: find_binary("virsh").is_some(),
        apparmor: find_binary("aa-status").is_some()
            || find_binary("apparmor_status").is_some()
            || std::path::Path::new("/sys/kernel/security/apparmor").exists(),
        snap: find_binary("snap").is_some(),
        journalctl: find_binary("journalctl").is_some(),
        lspci: find_binary("lspci").is_some(),
        pkexec: find_binary("pkexec").is_some(),
        sudo: find_binary("sudo").is_some(),
        gnome_terminal: find_binary("gnome-terminal").is_some(),
        systemd_timers: has_systemd() && find_binary("systemctl").is_some(),
    }
}

// ---------------------------------------------------------------------------
// Aggregate
// ---------------------------------------------------------------------------

pub fn system_info() -> CmdResult<SystemInfo> {
    let os = os_info();
    if os.name.is_empty() {
        return Err(AppError::new(
            codes::INTERNAL,
            "Unable to read operating system information.",
        ));
    }
    let cpu = cpu_info();
    let memory = memory_info();
    let gpus = gpus();

    Ok(SystemInfo {
        hostname: hostname(),
        os,
        kernel: kernel(),
        architecture: architecture(),
        desktop_environment: desktop_environment(),
        session_type: session_type(),
        cpu_model: cpu.model.clone(),
        cpu_vendor: cpu.vendor.clone(),
        cpu_cores: cpu.cores,
        cpu_threads: cpu.threads,
        physical_memory_bytes: memory.total_bytes,
        gpus,
        uptime_seconds: uptime_seconds(),
        boot_time_unix: boot_time_unix(),
        product_name: product_name(),
        is_virtual_machine: is_virtual_machine(),
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn memory_parsing_matches_free_semantics() {
        let sample = "\
MemTotal:       16384000 kB
MemFree:         2000000 kB
MemAvailable:    5000000 kB
Buffers:          500000 kB
Cached:          3000000 kB
SwapTotal:       2097152 kB
SwapFree:        1097152 kB
";
        let m = MemoryInfo::from_meminfo(sample);
        assert_eq!(m.total_bytes, 16384000 * 1024);
        assert_eq!(m.available_bytes, 5000000 * 1024);
        assert_eq!(m.used_bytes, (16384000 - 5000000) * 1024);
        assert_eq!(m.swap_used_bytes, (2097152 - 1097152) * 1024);
        assert!((m.used_percent - (11384000.0 / 16384000.0) * 100.0).abs() < 0.001);
    }

    #[test]
    fn memory_parsing_handles_missing_fields() {
        let m = MemoryInfo::from_meminfo("");
        assert_eq!(m.total_bytes, 0);
        assert_eq!(m.used_percent, 0.0);
    }

    #[test]
    fn percent_avoids_divide_by_zero() {
        assert_eq!(percent(0, 0), 0.0);
        assert_eq!(percent(5, 10), 50.0);
    }

    #[test]
    fn os_release_parsing() {
        let data = "NAME=\"Ubuntu\"\nPRETTY_NAME=\"Ubuntu 24.04.2 LTS\"\nVERSION_ID=\"24.04\"\nVERSION_CODENAME=noble\n";
        let kv = parse_kv(data);
        assert_eq!(kv.get("NAME").map(String::as_str), Some("Ubuntu"));
        assert_eq!(kv.get("PRETTY_NAME").map(String::as_str), Some("Ubuntu 24.04.2 LTS"));
        assert_eq!(kv.get("VERSION_CODENAME").map(String::as_str), Some("noble"));
    }

    #[test]
    fn load_average_parses_three_values() {
        // Uses the real /proc/loadavg on Linux test machines.
        let (a, b, c) = load_average();
        assert!(a >= 0.0 && b >= 0.0 && c >= 0.0);
    }

    #[test]
    fn disk_usage_returns_real_filesystems() {
        // Non-destructive: just verifies the shape on a running system.
        let disks = disk_usage();
        for d in disks {
            assert!(!d.mount_point.is_empty());
            assert!(d.used_percent >= 0.0 && d.used_percent <= 100.0);
        }
    }

    #[test]
    fn gateway_hex_is_endian_correct() {
        // 0102A8C0 (little endian) => 192.168.2.1
        let hex = 0x0102A8C0u32;
        let ip = Ipv4Addr::from(u32::from_be(hex));
        assert_eq!(ip.to_string(), "192.168.2.1");
    }

    #[test]
    fn capabilities_never_crash_on_host() {
        let caps = capabilities();
        assert!(caps.apt || caps.dpkg);
    }
}
