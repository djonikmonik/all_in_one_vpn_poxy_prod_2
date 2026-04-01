# 🧠 Block 4 — Development Prompts (Generation Templates)

Универсальные промпты для быстрой разработки альтернативных версий программ.

---

## 🌐 Браузерные расширения (Browser Extensions)

### Chrome Extension (Manifest V3) — Полный промпт

```
Build a production-ready Chrome Extension (Manifest V3) that acts as a VPN/Proxy client.

## Stack
- Manifest V3 (service worker background, not persistent background page)
- React 18 + TypeScript + Vite + @crxjs/vite-plugin
- chrome.proxy API (PAC script) for proxy routing
- chrome.declarativeNetRequest for per-tab URL injection

## Features required:

### Background service worker (background.ts):
1. PAC script builder:
   - Global mode: `function FindProxyForURL(url, host) { return "PROXY host:port"; }`
   - Per-tab mode: embed 128-bit random token in PAC; only route URLs containing `__vpntab=<token>`
2. Per-tab isolation via declarativeNetRequest:
   - On connect (per-tab mode): addSessionRules with REDIRECT action appending `?__vpntab=<token>` to all URLs from target tabId
   - On disconnect / tab close: removeRuleIds
3. State management: ProxyState { connected, mode, server, tabId, tabTitle, token } persisted to chrome.storage.local
4. Message handlers: CONNECT, DISCONNECT, GET_STATE
5. tabs.onRemoved: auto-disconnect when proxied tab closes

### Popup UI (Popup.tsx):
1. Status badge: "🟢 Connected" / "🔴 Disconnected"
2. Mode toggle: Global ↔ Per-Tab
3. Server selector: fetches GET /api/v1/servers with JWT; falls back to demo list
4. Connect/Disconnect button
5. Show proxied tab title in per-tab mode
6. Login form: email + password → POST /auth/login → save JWT to chrome.storage.local

### Manifest (manifest.json):
- permissions: ["proxy", "tabs", "storage", "declarativeNetRequest", "webRequest", "<all_urls>"]
- background: { "service_worker": "src/background.ts", "type": "module" }
- action: { "default_popup": "index.html" }
- host_permissions: ["<all_urls>"]
- minimum_chrome_version: "112"

### Build config (vite.config.ts):
- Use @crxjs/vite-plugin@2.4.x (stable, not beta)
- Add rollup override: "rollup": "^2.80.0" under @crxjs/vite-plugin in package.json overrides
- Output to dist/

### Security:
- Token generated with crypto.getRandomValues (128-bit)
- JWT stored in chrome.storage.local (not localStorage)
- All API calls use Authorization: Bearer <token>

### Environment:
- VITE_API_BASE: configurable API endpoint (default: http://localhost:8000)

### API integration:
- POST /auth/login { email, password } → { access_token }
- GET /api/v1/servers (Bearer) → [{ id, hostname, ip_address, port, country, city, is_online }]

Deliver: manifest.json, background.ts, Popup.tsx, main.tsx, index.html, vite.config.ts, tsconfig.json, package.json
```

---

### Firefox Extension (WebExtensions) — Промпт

```
Build a Firefox WebExtension (Manifest V2 compatible) VPN/Proxy client.

## Key differences from Chrome MV3:
- Use Manifest V2 with "background": { "scripts": ["background.js"], "persistent": false }
- browser.proxy.settings (not chrome.proxy) — same PAC script approach
- browser.webRequest for per-tab isolation (Firefox supports tabId in webRequest)
- No declarativeNetRequest needed — use browser.webRequest.onBeforeSendHeaders to add X-VPN-Tab header
- PAC script reads the X-VPN-Tab header value for routing

## Per-tab isolation in Firefox:
Since Firefox's PAC can't read request headers either, use a different approach:
1. Register browser.webRequest.onBeforeRequest with tabId filter
2. Return { redirectUrl } with __vpntab=<token> appended to URL
3. PAC script checks for the token in URL

## Build: webpack or esbuild (not Vite — better Firefox compatibility)
## Polyfill: webextension-polyfill for browser.* API

Deliver: manifest.json, background.js, popup.html, popup.js, webpack.config.js, package.json
```

---

### Safari Extension — Промпт

```
Build a Safari Web Extension VPN/Proxy client using Xcode.

## Platform: macOS 12+, iOS 15+
## Stack: Swift (native app wrapper) + JavaScript content scripts

## Key considerations:
- Use NEProxySettings (Network Extension framework) for system-level proxy on macOS
- Safari extensions cannot use chrome.proxy — use Native Messaging to communicate with Swift host app
- Swift host app: receives proxy settings via XPC, applies via NEProxyConfiguration
- JS popup: standard WebExtension popup communicating via browser.runtime.sendNativeMessage

## Entitlements needed:
- com.apple.developer.networking.networkextension: [proxy-configuration]
- com.apple.security.network.client: true

## Deliver: manifest.json, popup.js, Swift AppDelegate.swift, NetworkExtensionManager.swift
```

---

## 🖥️ Десктопные приложения (Desktop Apps)

### Tauri (Windows/macOS/Linux) — Полный промпт

```
Build a cross-platform desktop VPN/Proxy client using Tauri 2 + React 18 + TypeScript.

## Stack
- Tauri 2 (Rust backend)
- React 18 + Vite + TypeScript (frontend)
- @tauri-apps/api for IPC
- keyring crate for OS keychain storage

## Rust backend (src-tauri/src/):

### proxy.rs — Platform-native proxy management:
Windows:
  fn set_system_proxy(host: &str, port: u16) → Result:
    winreg::RegKey → HKCU\Software\Microsoft\Windows\CurrentVersion\Internet Settings
    Set: ProxyServer = "host:port", ProxyEnable = 1u32
  fn clear_system_proxy() → Result:
    Set: ProxyEnable = 0u32

macOS:
  fn set_system_proxy(host: &str, port: u16) → Result:
    Get active network service: networksetup -listnetworkserviceorder
    Prefer "Wi-Fi", fall back to first active service
    Run: networksetup -setwebproxy <service> host port
    Run: networksetup -setsecurewebproxy <service> host port
  fn clear_system_proxy() → Result:
    Run: networksetup -setwebproxystate <service> off
    Run: networksetup -setsecurewebproxystate <service> off

Linux:
  fn set_system_proxy(host: &str, port: u16) → Result:
    Run: gsettings set org.gnome.system.proxy mode 'manual'
    Run: gsettings set org.gnome.system.proxy.http host 'host'
    Run: gsettings set org.gnome.system.proxy.http port port
  fn clear_system_proxy() → Result:
    Run: gsettings set org.gnome.system.proxy mode 'none'

### storage.rs — JWT keychain storage:
  use keyring::Entry;
  save_token(token: &str) → Result
  load_token() → Result<String>
  delete_token() → Result

### tray.rs — System tray:
  Build tray menu: Connect | Disconnect | --- | Show | Quit
  On Connect: emit event "tray-connect" to frontend
  On Disconnect: emit event "tray-disconnect" to frontend
  On Show: window.show() + set_focus()
  On Quit: app.exit(0)

### main.rs — Register Tauri commands:
  #[tauri::command] save_token, load_token, delete_token
  #[tauri::command] connect_proxy(host: String, port: u16) → Result
  #[tauri::command] disconnect_proxy() → Result
  SystemTray::new() + system_tray(tray)
  .invoke_handler(tauri::generate_handler![...])

## React frontend (src/):

### App.tsx:
  1. On mount: invoke("load_token") → if found, set JWT state
  2. If JWT: fetch /api/v1/servers → show ServerList
  3. Else: show Login component
  4. Connection state: "disconnected" | "connecting" | "connected" | "error"
  5. IMPORTANT: declare all useCallback hooks BEFORE the useEffect that uses them
     (prevents TypeScript TS2448 "used before declaration" errors)

### api.ts:
  const API_BASE = import.meta.env.VITE_API_BASE ?? "http://localhost:8000"
  login(email, password): POST /auth/login → { access_token }
  fetchServers(token): GET /api/v1/servers with Bearer token

### vite-env.d.ts:
  /// <reference types="vite/client" />
  (Required for import.meta.env TypeScript support)

### components/Login.tsx: email + password form → onLogin(token) callback
### components/ServerList.tsx: server cards with Connect button → onConnect(server)
### components/StatusBar.tsx: 
  Props: { status, server, onDisconnect: _onDisconnect }  ← prefix unused props with _

## Cargo.toml dependencies:
  tauri = { version = "2", features = ["system-tray"] }
  keyring = "2"
  [target.'cfg(target_os = "windows")'.dependencies]
  winreg = "0.52"

## tauri.conf.json:
  allowlist.all: false
  allowlist.shell.execute: true (for networksetup / gsettings)
  systemTray.iconPath: "icons/icon.png"
  windows[0].title: "VPN Proxy Client"

## Build:
  cd desktop && npm install && npm run tauri build
  Outputs: .msi/.exe (Windows), .dmg/.app (macOS), .deb/.AppImage (Linux)
```

---

### Electron (Alternative Desktop) — Промпт

```
Build a cross-platform VPN/Proxy desktop client using Electron 31 + React 18.

## Key differences from Tauri:
- Main process (main.js): uses node-windows / node-mac-permissions for proxy settings
- IPC: ipcMain.handle / ipcRenderer.invoke
- Keytar for OS keychain (similar to keyring in Rust)
- electron-builder for packaging

## main.js proxy functions:
Windows: child_process.exec(`reg add "HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Internet Settings" /v ProxyServer /t REG_SZ /d "${host}:${port}" /f`)
macOS: Same networksetup commands as Tauri
Linux: Same gsettings commands as Tauri

## Security: contextBridge for renderer isolation, nodeIntegration: false

## Build: electron-builder --win --mac --linux
```

---

### Windows WPF App — Промпт

```
Build a Windows-only VPN/Proxy client using C# WPF (.NET 8).

## Stack: WPF + MaterialDesignInXAML + HttpClient for API calls

## Proxy management:
  [DllImport("wininet.dll", SetLastError = true)]
  private static extern bool InternetSetOption(IntPtr hInternet, int dwOption, IntPtr lpBuffer, int dwBufferLength);

  Or use WinInet via registry:
  Registry.CurrentUser.OpenSubKey("Software\\Microsoft\\Windows\\CurrentVersion\\Internet Settings", true)
  key.SetValue("ProxyServer", $"{host}:{port}")
  key.SetValue("ProxyEnable", 1)
  // Notify WinInet of the change:
  InternetSetOption(IntPtr.Zero, INTERNET_OPTION_SETTINGS_CHANGED, ...)
  InternetSetOption(IntPtr.Zero, INTERNET_OPTION_REFRESH, ...)

## JWT storage: Windows.Security.Credentials.PasswordVault

## System tray: NotifyIcon in WPF app

## Packaging: MSIX or Inno Setup installer
```

---

## 🐧 Серверные скрипты (Server Scripts)

### VPN Proxy Server Setup — Промпт

```
Write a bash script (Ubuntu 22.04 / Debian 12) that installs and configures
a complete VPN-to-Proxy server infrastructure:

## Components to install:
1. Docker CE + Docker Compose plugin (official Docker repo)
2. Clone/copy the all_in_one_vpn_proxy project
3. Prompt for: server IP, VPN credentials, database password, JWT secret
4. Generate .env file
5. Create secrets/vpn_auth.txt
6. Run: python3 tools/provisioner.py
7. Start VPN workers: docker compose -f compose/docker-compose.generated.yml up -d
8. Start admin stack: docker compose -f compose/docker-compose.admin.yml up -d
9. Configure UFW firewall:
   - Allow: 22 (SSH), 80, 443, 8000 (API), 3000 (Admin UI), 8888 (HTTP proxy), 8388 (Shadowsocks)
   - Deny: all other
10. Configure Nginx reverse proxy with SSL (Certbot) if domain provided
11. Health check all services
12. Print connection summary

## Script requirements:
- set -euo pipefail
- Colored output (green/yellow/red)
- Idempotent (safe to run multiple times)
- Minimum Ubuntu 22.04 / Debian 12
- Handles errors gracefully
```

---

## 📱 Мобильные приложения (Mobile Apps — Prompts)

### iOS VPN App — Промпт

```
Build an iOS VPN/Proxy client app (iOS 16+) using Swift + SwiftUI + NetworkExtension.

## Architecture:
- Main App: SwiftUI — Login, ServerList, ConnectionStatus views
- Network Extension target: PacketTunnelProvider — handles VPN tunnel
- Shared container (App Group): share JWT and settings between app and extension

## NEPacketTunnelProvider:
  override func startTunnel(options: [String: NSObject]?, completionHandler: @escaping (Error?) -> Void):
    1. Load server settings from shared UserDefaults (App Group)
    2. Configure NEProxySettings with HTTP proxy (host, port)
    3. Apply via NETunnelProviderProtocol
    4. completionHandler(nil) on success

## Main app:
  LoginView: email + password → POST /auth/login → save JWT to Keychain
  ServerListView: GET /api/v1/servers → list with Connect button
  ConnectionView: shows VPN status via NEVPNManager.shared().connection.status

## Keychain: use Security framework (SecItemAdd/SecItemCopyMatching)

## Required capabilities: Network Extensions, Personal VPN

## Deliver: AppDelegate.swift, ContentView.swift, ServerListView.swift, PacketTunnelProvider.swift, NetworkManager.swift
```

### Android VPN App — Промпт

```
Build an Android VPN/Proxy client app (Android 8.0+) using Kotlin + Jetpack Compose + VpnService.

## Architecture:
- MainActivity: Compose UI — Login, ServerList, ConnectionStatus
- ProdarVpnService: VpnService subclass — handles system proxy
- Repository: handles API calls with Retrofit + OkHttp

## ProdarVpnService:
  Set system proxy via reflection (API 26+):
    val connectivityManager = getSystemService(ConnectivityManager::class.java)
    // Use ProxyInfo.buildDirectProxy(host, port)
    // Apply via ConnectivityManager hidden API or VpnService.Builder
  Alternative: configure proxy in VpnService.Builder:
    builder.addRoute("0.0.0.0", 0)  // Route all traffic
    // Then use custom TUN interface to forward to proxy

## JWT storage: Android Keystore + EncryptedSharedPreferences

## Network calls: Retrofit + kotlinx.serialization

## Deliver: MainActivity.kt, ProdarVpnService.kt, ApiService.kt, Repository.kt, build.gradle.kts
```
