import React, { useEffect, useState } from "react";

interface Server {
  id: number;
  service_name: string;
  location: string;
  host: string;
  port: number;
  is_active: boolean;
}

interface Props {
  token: string;
  apiBase: string;
}

export default function Servers({ token, apiBase }: Props) {
  const [servers, setServers] = useState<Server[]>([]);
  const [error, setError] = useState("");
  const [provisioning, setProvisioning] = useState(false);
  const [provisionLog, setProvisionLog] = useState("");

  const load = () =>
    fetch(`${apiBase}/api/v1/admin/servers`, { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.ok ? r.json() : Promise.reject("Failed to load"))
      .then(setServers)
      .catch(e => setError(String(e)));

  useEffect(() => { load(); }, [token, apiBase]);

  const reprovision = async () => {
    setProvisioning(true);
    setProvisionLog("");
    try {
      const resp = await fetch(`${apiBase}/api/v1/admin/servers/provision`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await resp.json();
      setProvisionLog(data.stdout || data.stderr || "Done");
      load();
    } catch (e) {
      setProvisionLog(String(e));
    } finally {
      setProvisioning(false);
    }
  };

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", marginBottom: "1.5rem", gap: "1rem" }}>
        <h1>Servers</h1>
        <button
          onClick={reprovision}
          disabled={provisioning}
          style={{ padding: "0.5rem 1.2rem", background: "#2563eb", color: "#fff", border: "none", borderRadius: 4, cursor: "pointer" }}
        >
          {provisioning ? "Provisioning…" : "Re-provision"}
        </button>
      </div>
      {error && <p style={{ color: "#ef4444" }}>{error}</p>}
      {provisionLog && <pre style={{ background: "#f1f5f9", padding: "1rem", borderRadius: 6, marginBottom: "1rem", whiteSpace: "pre-wrap" }}>{provisionLog}</pre>}
      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", background: "#fff", borderRadius: 8 }}>
          <thead>
            <tr style={{ background: "#f1f5f9" }}>
              {["Location", "Host", "Port", "Service Name", "Active"].map(h => (
                <th key={h} style={{ padding: "0.75rem 1rem", textAlign: "left", fontSize: "0.85rem", color: "#64748b" }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {servers.map(s => (
              <tr key={s.id} style={{ borderTop: "1px solid #e2e8f0" }}>
                <td style={{ padding: "0.75rem 1rem" }}>{s.location}</td>
                <td style={{ padding: "0.75rem 1rem" }}>{s.host}</td>
                <td style={{ padding: "0.75rem 1rem" }}>{s.port}</td>
                <td style={{ padding: "0.75rem 1rem", fontFamily: "monospace", fontSize: "0.85rem" }}>{s.service_name}</td>
                <td style={{ padding: "0.75rem 1rem" }}>{s.is_active ? "✅" : "❌"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
