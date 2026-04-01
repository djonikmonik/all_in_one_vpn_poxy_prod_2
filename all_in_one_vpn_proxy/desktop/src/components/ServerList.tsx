import React from "react";
import type { Server } from "../api";

interface Props {
  servers: Server[];
  connected: boolean;
  activeServer: Server | null;
  onConnect: (server: Server) => void;
}

export default function ServerList({ servers, connected, activeServer, onConnect }: Props) {
  if (servers.length === 0) {
    return <p style={{ padding: "1rem" }}>No servers available.</p>;
  }

  return (
    <div style={{ padding: "1rem" }}>
      <h3 style={{ marginBottom: "1rem" }}>Available Servers</h3>
      <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
        {servers.map(s => {
          const isActive = activeServer?.id === s.id;
          return (
            <div
              key={s.id}
              style={{
                background: isActive ? "#dbeafe" : "#fff",
                border: `1px solid ${isActive ? "#3b82f6" : "#e2e8f0"}`,
                borderRadius: 8,
                padding: "0.75rem 1rem",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <div>
                <strong>{s.country ?? s.hostname}</strong>
                {s.city && <span style={{ color: "#64748b", marginLeft: 6 }}>{s.city}</span>}
                <div style={{ fontSize: "0.8rem", color: "#94a3b8" }}>
                  {s.hostname}:{s.port}
                </div>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <span style={{ fontSize: "0.75rem", color: s.is_online ? "#16a34a" : "#ef4444" }}>
                  {s.is_online ? "● Online" : "● Offline"}
                </span>
                {!connected && s.is_online && (
                  <button
                    onClick={() => onConnect(s)}
                    style={{ padding: "4px 12px", background: "#2563eb", color: "#fff", border: "none", borderRadius: 4, cursor: "pointer" }}
                  >
                    Connect
                  </button>
                )}
                {isActive && <span style={{ color: "#2563eb", fontWeight: 600 }}>Active</span>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
