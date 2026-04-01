import React, { useEffect, useState } from "react";

interface Stats {
  total_users: number;
  active_subs: number;
  total_servers: number;
  online_servers: number;
  revenue: number;
}

interface Props {
  token: string;
  apiBase: string;
}

function Card({ title, value }: { title: string; value: string | number }) {
  return (
    <div style={{ background: "#fff", padding: "1.5rem", borderRadius: 8, boxShadow: "0 1px 4px rgba(0,0,0,0.08)", minWidth: 160 }}>
      <div style={{ fontSize: "0.85rem", color: "#64748b", marginBottom: 8 }}>{title}</div>
      <div style={{ fontSize: "2rem", fontWeight: 700 }}>{value}</div>
    </div>
  );
}

export default function Dashboard({ token, apiBase }: Props) {
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`${apiBase}/api/v1/admin/stats`, { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.ok ? r.json() : Promise.reject("Failed to load stats"))
      .then(setStats)
      .catch(e => setError(String(e)));
  }, [token, apiBase]);

  return (
    <div>
      <h1 style={{ marginBottom: "1.5rem" }}>Dashboard</h1>
      {error && <p style={{ color: "#ef4444" }}>{error}</p>}
      {stats && (
        <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap" }}>
          <Card title="Total Users" value={stats.total_users} />
          <Card title="Active Subscribers" value={stats.active_subs} />
          <Card title="Total Servers" value={stats.total_servers} />
          <Card title="Online Servers" value={stats.online_servers} />
          <Card title="Revenue (USD)" value={`$${stats.revenue.toFixed(2)}`} />
        </div>
      )}
      {!stats && !error && <p>Loading…</p>}
    </div>
  );
}
