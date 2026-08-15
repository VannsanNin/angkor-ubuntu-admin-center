// Prevent an additional console window on Windows in release builds.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    angkor_ubuntu_admin_center_lib::run();
}
