import React from "react";
import type { Server } from "../api";

interface Props {
  connected: boolean;
  server: Server | null;
  onDisconnect: () => void;
  onLogout: () => void;
}

export default function StatusBar({ connected, server, onDisconnect, onLogout }: Props) {
  return (
    <div style={{
      background: connected ? "#166534" : "#1e293b",
      color: "#fff",
      padding: "0.75rem 1rem",
      display: "flex",
      alignItems: "center",
      gap: "0.75rem",
    }}>
      <span style={{ fontWeight: 700 }}>VPN Proxy</span>
      <span style={{
        padding: "2px 10px",
        borderRadius: 12,
        fontSize: "0.8rem",
        background: connected ? "#dcfce7" : "#fee2e2",
        color: connected ? "#16a34a" : "#dc2626",
      }}>
        {connected ? "Connected" : "Disconnected"}
      </span>
      {connected && server && (
        <span style={{ fontSize: "0.85rem", color: "#94a3b8" }}>
          {server.country ?? server.hostname} — {server.city}
        </span>
      )}
      <div style={{ marginLeft: "auto", display: "flex", gap: "0.5rem" }}>
        {connected && (
          <button onClick={onDisconnect} style={{ padding: "4px 12px", background: "#ef4444", color: "#fff", border: "none", borderRadius: 4, cursor: "pointer" }}>
            Disconnect
          </button>
        )}
        <button onClick={onLogout} style={{ padding: "4px 12px", background: "#475569", color: "#fff", border: "none", borderRadius: 4, cursor: "pointer" }}>
          Logout
        </button>
      </div>
    </div>
  );
}
