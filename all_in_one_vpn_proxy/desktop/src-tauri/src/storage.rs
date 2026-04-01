// storage.rs — JWT storage in OS keychain via keyring crate

const SERVICE: &str = "vpn-proxy-desktop";
const USER_KEY: &str = "jwt_token";

pub fn save_token(token: &str) -> Result<(), String> {
    let entry = keyring::Entry::new(SERVICE, USER_KEY).map_err(|e| e.to_string())?;
    entry.set_password(token).map_err(|e| e.to_string())
}

pub fn load_token() -> Result<String, String> {
    let entry = keyring::Entry::new(SERVICE, USER_KEY).map_err(|e| e.to_string())?;
    entry.get_password().map_err(|e| e.to_string())
}

pub fn delete_token() -> Result<(), String> {
    let entry = keyring::Entry::new(SERVICE, USER_KEY).map_err(|e| e.to_string())?;
    entry.delete_password().map_err(|e| e.to_string())
}
