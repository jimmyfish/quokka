mod adb;
mod appdata;
mod certs;
mod commands;
mod fonts;
mod core;
mod ios;
#[cfg(target_os = "macos")]
mod iphone;
mod paths;
mod profile;
mod record;
mod server;
mod settings;

use tauri::Manager;

#[cfg(target_os = "macos")]
mod menu {
    use tauri::menu::{Menu, MenuEvent, MenuItem, PredefinedMenuItem, Submenu};
    use tauri::{AppHandle, Emitter, Manager, Runtime};

    pub const SETTINGS: &str = "settings";
    pub const ABOUT: &str = "about";
    pub const CLOSE_WINDOW: &str = "close_window";
    pub const TOGGLE_SIDEBAR: &str = "toggle_sidebar";
    pub const FLIP_DETAIL: &str = "flip_detail";
    pub const CHECK_UPDATES: &str = "check_updates";

    /// Our own About dialog and Settings, and the Edit items that make ⌘C/⌘V work.
    pub fn build<R: Runtime>(app: &AppHandle<R>) -> tauri::Result<Menu<R>> {
        let pkg = app.package_info();
        let app_menu = Submenu::with_items(
            app,
            pkg.name.clone(),
            true,
            &[
                &MenuItem::with_id(app, ABOUT, format!("About {}", pkg.name), true, None::<&str>)?,
                &MenuItem::with_id(app, CHECK_UPDATES, "Check for Updates…", true, None::<&str>)?,
                &PredefinedMenuItem::separator(app)?,
                &MenuItem::with_id(app, SETTINGS, "Settings…", true, Some("CmdOrCtrl+,"))?,
                &PredefinedMenuItem::separator(app)?,
                &PredefinedMenuItem::services(app, None)?,
                &PredefinedMenuItem::separator(app)?,
                &PredefinedMenuItem::hide(app, None)?,
                &PredefinedMenuItem::hide_others(app, None)?,
                &PredefinedMenuItem::show_all(app, None)?,
                &PredefinedMenuItem::separator(app)?,
                &PredefinedMenuItem::quit(app, None)?,
            ],
        )?;
        let file = Submenu::with_items(app, "File", true, &[&MenuItem::with_id(app, CLOSE_WINDOW, "Close Window", true, Some("CmdOrCtrl+W"))?])?;
        let edit = Submenu::with_items(
            app,
            "Edit",
            true,
            &[
                &PredefinedMenuItem::undo(app, None)?,
                &PredefinedMenuItem::redo(app, None)?,
                &PredefinedMenuItem::separator(app)?,
                &PredefinedMenuItem::cut(app, None)?,
                &PredefinedMenuItem::copy(app, None)?,
                &PredefinedMenuItem::paste(app, None)?,
                &PredefinedMenuItem::select_all(app, None)?,
            ],
        )?;
        let view = Submenu::with_items(
            app,
            "View",
            true,
            &[
                &MenuItem::with_id(app, TOGGLE_SIDEBAR, "Toggle Sidebar", true, Some("CmdOrCtrl+Backslash"))?,
                &MenuItem::with_id(app, FLIP_DETAIL, "Network Detail at Bottom", true, Some("CmdOrCtrl+Shift+L"))?,
                &PredefinedMenuItem::separator(app)?,
                &PredefinedMenuItem::fullscreen(app, None)?,
            ],
        )?;
        let window = Submenu::with_items(app, "Window", true, &[&PredefinedMenuItem::minimize(app, None)?, &PredefinedMenuItem::maximize(app, None)?])?;
        Menu::with_items(app, &[&app_menu, &file, &edit, &view, &window])
    }

    pub fn on_event<R: Runtime>(app: &AppHandle<R>, event: MenuEvent) {
        match event.id().as_ref() {
            SETTINGS => {
                let _ = app.emit("menu:settings", ());
            }
            ABOUT => {
                let _ = app.emit("menu:about", ());
            }
            CHECK_UPDATES => {
                let _ = app.emit("menu:check-updates", ());
            }
            TOGGLE_SIDEBAR => {
                let _ = app.emit("menu:toggle-sidebar", ());
            }
            FLIP_DETAIL => {
                let _ = app.emit("menu:flip-detail", ());
            }
            CLOSE_WINDOW => {
                if let Some(w) = app.get_webview_window("main") {
                    let _ = w.close();
                }
            }
            _ => {}
        }
    }
}

pub fn run() {
    let _ = rustls::crypto::ring::default_provider().install_default();
    let builder = tauri::Builder::default();

    #[cfg(target_os = "macos")]
    let builder = builder.menu(menu::build).on_menu_event(menu::on_event);

    builder
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_process::init())
        .manage(settings::SettingsState::default())
        .manage(record::RecState::default())
        .setup(|app| {
            paths::config_dir()?;
            record::clear_dir();
            if let Ok(v) = settings::read_file() {
                if let Ok(mut s) = app.state::<settings::SettingsState>().0.write() {
                    *s = v;
                }
            }
            let core = core::Core::new(app.handle().clone());
            app.manage(commands::CoreState(core.clone()));
            core::start_flusher(core.clone());
            {
                let core = core.clone();
                tauri::async_runtime::spawn(async move { server::start(core).await });
            }
            #[cfg(target_os = "macos")]
            iphone::start(core.clone());
            core::start_discovery(core);
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            settings::load_settings,
            settings::save_settings,
            paths::config_path,
            paths::write_text_file,
            paths::write_binary_file,
            commands::server_status,
            commands::list_devices,
            commands::list_clients,
            commands::connection_log,
            commands::client_call,
            commands::client_send,
            commands::screenshot,
            commands::ui_dump,
            record::start_recording,
            record::stop_recording,
            record::cancel_recording,
            record::read_recording,
            record::save_recording,
            record::discard_recording,
            record::save_screenshot,
            record::saved_file_exists,
            record::reveal_recording,
            commands::clear_device_logs,
            commands::debug_overlays,
            commands::set_debug_overlay,
            commands::reset_certificates,
            appdata::history_append,
            appdata::history_load,
            appdata::history_clear,
            appdata::mocks_load,
            appdata::mocks_save,
            appdata::profiles_save,
            appdata::profiles_list,
            appdata::profiles_load,
            appdata::profiles_delete,
            profile::profile_sample,
            fonts::list_fonts,
        ])
        .build(tauri::generate_context!())
        .expect("error while running quokka")
        .run(|_app, _event| {
            // Tauri sets the dev Dock icon from icons/icon.icns just before this Ready event
            // reaches us, so setting ours here replaces it.
            #[cfg(all(dev, target_os = "macos"))]
            if let tauri::RunEvent::Ready = _event {
                set_dev_dock_icon();
            }
        });
}

/// Puts the yellow DEV badge icon in the Dock and ⌘Tab while running under `tauri dev`.
/// Release builds keep the bundled icon.
#[cfg(all(dev, target_os = "macos"))]
fn set_dev_dock_icon() {
    use objc2::AllocAnyThread;
    use objc2::MainThreadMarker;
    use objc2_app_kit::{NSApplication, NSImage};
    use objc2_foundation::NSData;

    const DEV_ICON: &[u8] = include_bytes!("../icons/dev/icon.png");

    // RunEvent::Ready is delivered on the main thread.
    let Some(mtm) = MainThreadMarker::new() else {
        return;
    };
    let data = NSData::with_bytes(DEV_ICON);
    let Some(image) = NSImage::initWithData(NSImage::alloc(), &data) else {
        return;
    };
    let app = NSApplication::sharedApplication(mtm);
    unsafe { app.setApplicationIconImage(Some(&image)) };
}
