import React, { useCallback, useEffect, useState } from "react";

interface Server {
  id: number;
  hostname: string;
  ip_address: string | null;
  port: number;
  country: string | null;
  city: string | null;
  is_online: boolean;
}

interface ProxyState {
  connected: boolean;
  mode: "global" | "pertab";
  server: Server | null;
  tabId: number | null;
  tabTitle: string | null;
}

const API_BASE = import.meta.env.VITE_API_BASE ?? "http://localhost:8000";

const DEMO_SERVERS: Server[] = [
  { id: 1, hostname: "albania.example.com", ip_address: "1.2.3.4", port: 8888, country: "Albania", city: "Tirana", is_online: true },
  { id: 2, hostname: "miami.example.com", ip_address: "5.6.7.8", port: 8888, country: "United States", city: "Miami", is_online: true },
];

export default function Popup() {
  const [state, setState] = useState<ProxyState>({ connected: false, mode: "global", server: null, tabId: null, tabTitle: null });
  const [servers, setServers] = useState<Server[]>(DEMO_SERVERS);
  const [selectedId, setSelectedId] = useState<number>(DEMO_SERVERS[0].id);
  const [mode, setMode] = useState<"global" | "pertab">("global");
  const [loading, setLoading] = useState(false);
  const [token, setToken] = useState("");

  // Fetch servers from API
  const fetchServers = useCallback(async () => {
    if (!token) return;
    try {
      const resp = await fetch(`${API_BASE}/api/v1/servers`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (resp.ok) {
        const data: Server[] = await resp.json();
        if (data.length > 0) {
          setServers(data);
          setSelectedId(data[0].id);
        }
      }
    } catch {
      // fall back to demo servers
    }
  }, [token]);

  // Load state and token on mount
  useEffect(() => {
    chrome.storage.local.get(["proxyState", "apiToken"], result => {
      if (result.proxyState) setState(result.proxyState);
      if (result.apiToken) setToken(result.apiToken);
    });
  }, []);

  // Fetch servers when token changes
  useEffect(() => {
    fetchServers();
  }, [fetchServers]);

  const handleConnect = async () => {
    const server = servers.find(s => s.id === selectedId);
    if (!server) return;
    setLoading(true);
    let tabId: number | null = null;
    let tabTitle: string | null = null;
    if (mode === "pertab") {
      const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      tabId = tabs[0]?.id ?? null;
      tabTitle = tabs[0]?.title ?? null;
    }
    await chrome.runtime.sendMessage({ type: "CONNECT", server, mode, tabId, tabTitle });
    setState({ connected: true, mode, server, tabId, tabTitle });
    setLoading(false);
  };

  const handleDisconnect = async () => {
    setLoading(true);
    await chrome.runtime.sendMessage({ type: "DISCONNECT" });
    setState({ connected: false, mode: "global", server: null, tabId: null, tabTitle: null });
    setLoading(false);
  };

  return (
    <div style={{ padding: "1rem", width: 300, fontFamily: "sans-serif" }}>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", marginBottom: "1rem", gap: "0.5rem" }}>
        <span style={{ fontSize: "1.2rem", fontWeight: 700 }}>VPN Proxy</span>
        <span style={{
          marginLeft: "auto",
          padding: "2px 10px",
          borderRadius: 12,
          fontSize: "0.8rem",
          background: state.connected ? "#dcfce7" : "#fee2e2",
          color: state.connected ? "#16a34a" : "#dc2626",
        }}>
          {state.connected ? "Connected" : "Disconnected"}
        </span>
      </div>

      {/* Mode toggle */}
      <div style={{ marginBottom: "0.75rem", display: "flex", gap: "0.5rem" }}>
        {(["global", "pertab"] as const).map(m => (
          <button
            key={m}
            disabled={state.connected}
            onClick={() => setMode(m)}
            style={{
              flex: 1,
              padding: "6px 0",
              border: "1px solid #cbd5e1",
              borderRadius: 4,
              background: mode === m ? "#2563eb" : "#fff",
              color: mode === m ? "#fff" : "#374151",
              cursor: state.connected ? "not-allowed" : "pointer",
              fontSize: "0.85rem",
            }}
          >
            {m === "global" ? "🌍 Global" : "📌 Per-Tab"}
          </button>
        ))}
      </div>

      {/* Server selector */}
      <div style={{ marginBottom: "0.75rem" }}>
        <select
          value={selectedId}
          onChange={e => setSelectedId(Number(e.target.value))}
          disabled={state.connected}
          style={{ width: "100%", padding: "0.5rem", borderRadius: 4, border: "1px solid #cbd5e1" }}
        >
          {servers.map(s => (
            <option key={s.id} value={s.id}>
              {s.country ?? s.hostname} — {s.city ?? ""} ({s.hostname}:{s.port})
            </option>
          ))}
        </select>
      </div>

      {/* API token input */}
      <div style={{ marginBottom: "0.75rem" }}>
        <input
          type="password"
          placeholder="API token (optional)"
          value={token}
          onChange={e => {
            setToken(e.target.value);
            chrome.storage.local.set({ apiToken: e.target.value });
          }}
          style={{ width: "100%", padding: "0.5rem", borderRadius: 4, border: "1px solid #cbd5e1", boxSizing: "border-box" }}
        />
      </div>

      {/* Connect / Disconnect */}
      <button
        onClick={state.connected ? handleDisconnect : handleConnect}
        disabled={loading}
        style={{
          width: "100%",
          padding: "0.7rem",
          borderRadius: 4,
          border: "none",
          background: state.connected ? "#ef4444" : "#2563eb",
          color: "#fff",
          cursor: loading ? "not-allowed" : "pointer",
          fontWeight: 600,
        }}
      >
        {loading ? "…" : state.connected ? "Disconnect" : "Connect"}
      </button>

      {/* Per-tab info */}
      {state.connected && state.mode === "pertab" && state.tabTitle && (
        <p style={{ marginTop: "0.75rem", fontSize: "0.8rem", color: "#64748b" }}>
          📌 Proxying tab: <strong>{state.tabTitle}</strong>
        </p>
      )}
    </div>
  );
}
