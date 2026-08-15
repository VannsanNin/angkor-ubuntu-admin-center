//! Low-level access to the Linux system (read-only in this module).
//!
//! All information here is gathered from the procfs/sysfs interfaces, libc
//! syscalls or fixed, allow-listed commands. No user input ever reaches these
//! functions.

pub mod health;
pub mod info;
mod proc;
pub mod tray;

use crate::error::CmdResult;
use std::path::PathBuf;

/// Resolve an executable from the user's PATH. Returns `None` when it is not
/// installed.
pub fn find_binary(name: &str) -> Option<PathBuf> {
    let path = std::env::var_os("PATH")?;
    for dir in std::env::split_paths(&path) {
        let candidate = dir.join(name);
        if candidate.is_file() {
            #[cfg(unix)]
            {
                use std::os::unix::fs::PermissionsExt;
                if let Ok(meta) = std::fs::metadata(&candidate) {
                    if meta.permissions().mode() & 0o111 != 0 {
                        return Some(candidate);
                    }
                }
            }
            #[cfg(not(unix))]
            {
                return Some(candidate);
            }
        }
    }
    None
}

/// True when `systemd` is the active init system.
pub fn has_systemd() -> bool {
    std::path::Path::new("/run/systemd/system").is_dir()
}

/// Run an allow-listed command with fixed arguments. Returns stdout or a
/// structured error. Never interpolates user input.
pub fn run_command(program: &str, args: &[&str]) -> CmdResult<String> {
    let output = std::process::Command::new(program)
        .args(args)
        .stdin(std::process::Stdio::null())
        .output()
        .map_err(|e| {
            crate::error::AppError::with_details(
                crate::error::codes::COMMAND_FAILED,
                format!("Failed to run `{program}`."),
                e.to_string(),
            )
        })?;
    if !output.status.success() {
        let stderr = String::from_utf8_lossy(&output.stderr);
        return Err(crate::error::AppError::with_details(
            crate::error::codes::COMMAND_FAILED,
            format!("`{program}` exited with status {}.", output.status),
            stderr.trim().to_string(),
        ));
    }
    Ok(String::from_utf8_lossy(&output.stdout).to_string())
}
