// tray.rs — System tray setup

use tauri::{
    AppHandle, CustomMenuItem, Manager, SystemTray, SystemTrayEvent, SystemTrayMenu,
    SystemTrayMenuItem,
};

pub fn build_tray() -> SystemTray {
    let connect = CustomMenuItem::new("connect".to_string(), "Connect");
    let disconnect = CustomMenuItem::new("disconnect".to_string(), "Disconnect");
    let show = CustomMenuItem::new("show".to_string(), "Show");
    let quit = CustomMenuItem::new("quit".to_string(), "Quit");

    let menu = SystemTrayMenu::new()
        .add_item(connect)
        .add_item(disconnect)
        .add_native_item(SystemTrayMenuItem::Separator)
        .add_item(show)
        .add_native_item(SystemTrayMenuItem::Separator)
        .add_item(quit);

    SystemTray::new().with_menu(menu)
}

pub fn handle_tray_event(app: &AppHandle, event: SystemTrayEvent) {
    match event {
        SystemTrayEvent::MenuItemClick { id, .. } => match id.as_str() {
            "quit" => {
                std::process::exit(0);
            }
            "show" => {
                if let Some(window) = app.get_window("main") {
                    let _ = window.show();
                    let _ = window.set_focus();
                }
            }
            "connect" => {
                if let Some(window) = app.get_window("main") {
                    let _ = window.emit("tray-connect", ());
                }
            }
            "disconnect" => {
                if let Some(window) = app.get_window("main") {
                    let _ = window.emit("tray-disconnect", ());
                }
            }
            _ => {}
        },
        _ => {}
    }
}
