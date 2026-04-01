// proxy.rs — Platform-native proxy management

use std::process::Command;

#[cfg(target_os = "windows")]
use winreg::{enums::HKEY_CURRENT_USER, RegKey};

#[cfg(target_os = "windows")]
pub fn set_proxy(host: &str, port: u16) -> Result<(), String> {
    let hkcu = RegKey::predef(HKEY_CURRENT_USER);
    let settings = hkcu
        .open_subkey_with_flags(
            r"Software\Microsoft\Windows\CurrentVersion\Internet Settings",
            winreg::enums::KEY_WRITE,
        )
        .map_err(|e| e.to_string())?;
    settings
        .set_value("ProxyServer", &format!("{}:{}", host, port))
        .map_err(|e| e.to_string())?;
    settings
        .set_value("ProxyEnable", &1u32)
        .map_err(|e| e.to_string())?;
    Ok(())
}

#[cfg(target_os = "windows")]
pub fn clear_proxy() -> Result<(), String> {
    let hkcu = RegKey::predef(HKEY_CURRENT_USER);
    let settings = hkcu
        .open_subkey_with_flags(
            r"Software\Microsoft\Windows\CurrentVersion\Internet Settings",
            winreg::enums::KEY_WRITE,
        )
        .map_err(|e| e.to_string())?;
    settings
        .set_value("ProxyEnable", &0u32)
        .map_err(|e| e.to_string())?;
    Ok(())
}

#[cfg(target_os = "macos")]
pub fn set_proxy(host: &str, port: u16) -> Result<(), String> {
    let port_s = port.to_string();
    for subcmd in &["setwebproxy", "setsecurewebproxy"] {
        let status = Command::new("networksetup")
            .args([subcmd, "Wi-Fi", host, &port_s])
            .status()
            .map_err(|e| e.to_string())?;
        if !status.success() {
            return Err(format!("networksetup {} failed", subcmd));
        }
    }
    Ok(())
}

#[cfg(target_os = "macos")]
pub fn clear_proxy() -> Result<(), String> {
    for subcmd in &["setwebproxystate", "setsecurewebproxystate"] {
        Command::new("networksetup")
            .args([subcmd, "Wi-Fi", "off"])
            .status()
            .map_err(|e| e.to_string())?;
    }
    Ok(())
}

#[cfg(target_os = "linux")]
pub fn set_proxy(host: &str, port: u16) -> Result<(), String> {
    let port_s = port.to_string();
    for (schema, key) in &[
        ("org.gnome.system.proxy.http", "host"),
        ("org.gnome.system.proxy.https", "host"),
    ] {
        Command::new("gsettings")
            .args(["set", schema, key, host])
            .status()
            .map_err(|e| e.to_string())?;
        Command::new("gsettings")
            .args(["set", schema, "port", &port_s])
            .status()
            .map_err(|e| e.to_string())?;
    }
    Command::new("gsettings")
        .args(["set", "org.gnome.system.proxy", "mode", "manual"])
        .status()
        .map_err(|e| e.to_string())?;
    Ok(())
}

#[cfg(target_os = "linux")]
pub fn clear_proxy() -> Result<(), String> {
    Command::new("gsettings")
        .args(["set", "org.gnome.system.proxy", "mode", "none"])
        .status()
        .map_err(|e| e.to_string())?;
    Ok(())
}
