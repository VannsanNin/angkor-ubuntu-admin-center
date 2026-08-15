mod commands;
mod error;
mod system;

/// Application entry point. Registers all IPC commands, the system tray and the
/// main application window.
#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            commands::system::system_info,
            commands::system::cpu_info,
            commands::system::memory_info,
            commands::system::disk_usage,
            commands::system::network_interfaces,
            commands::system::capabilities,
            commands::system::health_summary,
            commands::system::open_terminal,
            commands::system::ping,
        ])
        .setup(|app| {
            // The system tray is created lazily so that the application never
            // depends on a tray host being present.
            if let Err(err) = crate::system::tray::setup_tray(app.handle()) {
                eprintln!("[angkor] failed to initialize system tray: {err}");
            }
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running Angkor Ubuntu Admin Center");
}
