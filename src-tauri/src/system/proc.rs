//! Safe helpers for reading procfs/sysfs pseudo-files.

use std::path::Path;

/// Read a file, ignoring errors and returning an empty string. Never panics.
pub fn read(path: impl AsRef<Path>) -> String {
    std::fs::read_to_string(path).unwrap_or_default()
}

/// Read the first line of a file.
pub fn first_line(path: impl AsRef<Path>) -> String {
    read(path).lines().next().unwrap_or("").trim().to_string()
}

/// Parse the first whitespace-separated value of the first line as a float.
pub fn first_value_f64(path: impl AsRef<Path>) -> Option<f64> {
    read(path)
        .lines()
        .next()
        .and_then(|l| l.split_whitespace().next())
        .and_then(|v| v.parse::<f64>().ok())
}

/// Parse the first whitespace-separated value of the first line as a u64.
pub fn first_value_u64(path: impl AsRef<Path>) -> Option<u64> {
    read(path)
        .lines()
        .next()
        .and_then(|l| l.split_whitespace().next())
        .and_then(|v| v.parse::<u64>().ok())
}
