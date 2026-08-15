//! System tray with quick actions. Gracefully degrades when no tray host is
//! available (e.g. some minimal window managers).

use tauri::menu::{Menu, MenuItem};
use tauri::tray::TrayIconBuilder;
use tauri::{AppHandle, Manager};

fn show_main_window(app: &AppHandle) {
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.show();
        let _ = window.unminimize();
        let _ = window.set_focus();
    }
}

/// Create the tray icon and its menu. Failures are non-fatal: the app keeps
/// running without a tray when the desktop environment does not support one.
pub fn setup_tray(app: &AppHandle) -> tauri::Result<()> {
    let show = MenuItem::with_id(app, "show", "Open Dashboard", true, None::<&str>)?;
    let check_updates = MenuItem::with_id(app, "check-updates", "Check Updates", true, None::<&str>)?;
    let quit = MenuItem::with_id(app, "quit", "Quit", true, None::<&str>)?;
    let menu = Menu::with_items(app, &[&show, &check_updates, &quit])?;

    let icon = app
        .default_window_icon()
        .cloned()
        .unwrap_or_else(|| crate::system::tray::fallback_icon());

    TrayIconBuilder::with_id("main-tray")
        .icon(icon)
        .tooltip("Angkor Ubuntu Admin Center")
        .menu(&menu)
        .show_menu_on_left_click(false)
        .on_menu_event(|app, event| match event.id.as_ref() {
            "show" => show_main_window(app),
            // Filled in during the Updates phase.
            "check-updates" => show_main_window(app),
            "quit" => app.exit(0),
            _ => {}
        })
        .build(app)?;
    Ok(())
}

#[cfg(not(test))]
fn fallback_icon() -> tauri::image::Image<'static> {
    use tauri::image::Image;
    // 1x1 transparent RGBA used only if no window icon was embedded.
    Image::new_owned(vec![0, 0, 0, 0], 1, 1)
}

#[cfg(test)]
fn fallback_icon() -> tauri::image::Image<'static> {
    unreachable!("tray not used in tests")
}
