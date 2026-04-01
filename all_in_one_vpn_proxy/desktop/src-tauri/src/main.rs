// main.rs — Tauri application entry point

#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod proxy;
mod storage;
mod tray;

// ── Tauri commands ────────────────────────────────────────────────────────────

#[tauri::command]
fn save_token(token: String) -> Result<(), String> {
    storage::save_token(&token)
}

#[tauri::command]
fn load_token() -> Result<String, String> {
    storage::load_token()
}

#[tauri::command]
fn delete_token() -> Result<(), String> {
    storage::delete_token()
}

#[tauri::command]
fn connect_proxy(host: String, port: u16) -> Result<(), String> {
    proxy::set_proxy(&host, port)
}

#[tauri::command]
fn disconnect_proxy() -> Result<(), String> {
    proxy::clear_proxy()
}

// ── Main ──────────────────────────────────────────────────────────────────────

fn main() {
    tauri::Builder::default()
        .system_tray(tray::build_tray())
        .on_system_tray_event(tray::handle_tray_event)
        .invoke_handler(tauri::generate_handler![
            save_token,
            load_token,
            delete_token,
            connect_proxy,
            disconnect_proxy,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
