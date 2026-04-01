# VPN Proxy Desktop App

Cross-platform desktop VPN proxy client built with [Tauri](https://tauri.app/) (Rust) + React.

## Features
- Login with email/password (JWT stored in OS keychain)
- Browse available VPN servers fetched from the API
- Set/clear system-level HTTP proxy via native OS calls
  - Windows: Registry `HKCU\...\Internet Settings`
  - macOS: `networksetup` command
  - Linux: `gsettings` (GNOME)
- System tray with Connect/Disconnect/Quit actions
- Status bar showing current connection

## Development

```bash
# Install dependencies
npm install

# Start dev server
npm run tauri dev
```

## Build

```bash
npm run tauri build
# Installer: src-tauri/target/release/bundle/
```

## Environment

Copy `.env.example` to `.env` and set `VITE_API_BASE` to your backend URL.
