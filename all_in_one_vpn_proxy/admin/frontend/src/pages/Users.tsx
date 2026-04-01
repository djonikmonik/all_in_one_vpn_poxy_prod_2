import React, { useEffect, useState } from "react";

interface User {
  id: string;
  email: string;
  full_name: string | null;
  is_active: boolean;
  is_admin: boolean;
  subscription_ends_at: string | null;
}

interface Props {
  token: string;
  apiBase: string;
}

export default function Users({ token, apiBase }: Props) {
  const [users, setUsers] = useState<User[]>([]);
  const [error, setError] = useState("");

  const load = () =>
    fetch(`${apiBase}/api/v1/admin/users`, { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.ok ? r.json() : Promise.reject("Failed to load"))
      .then(setUsers)
      .catch(e => setError(String(e)));

  useEffect(() => { load(); }, [token, apiBase]);

  const patch = async (id: string, data: Partial<User>) => {
    await fetch(`${apiBase}/api/v1/admin/users/${id}`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    load();
  };

  return (
    <div>
      <h1 style={{ marginBottom: "1.5rem" }}>Users</h1>
      {error && <p style={{ color: "#ef4444" }}>{error}</p>}
      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", background: "#fff", borderRadius: 8 }}>
          <thead>
            <tr style={{ background: "#f1f5f9" }}>
              {["Email", "Full Name", "Active", "Admin", "Subscription Ends", "Actions"].map(h => (
                <th key={h} style={{ padding: "0.75rem 1rem", textAlign: "left", fontSize: "0.85rem", color: "#64748b" }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {users.map(u => (
              <tr key={u.id} style={{ borderTop: "1px solid #e2e8f0" }}>
                <td style={{ padding: "0.75rem 1rem" }}>{u.email}</td>
                <td style={{ padding: "0.75rem 1rem" }}>{u.full_name || "—"}</td>
                <td style={{ padding: "0.75rem 1rem" }}>{u.is_active ? "✅" : "❌"}</td>
                <td style={{ padding: "0.75rem 1rem" }}>{u.is_admin ? "✅" : "❌"}</td>
                <td style={{ padding: "0.75rem 1rem" }}>
                  <input
                    type="date"
                    defaultValue={u.subscription_ends_at ? u.subscription_ends_at.split("T")[0] : ""}
                    onBlur={e => {
                      if (e.target.value) patch(u.id, { subscription_ends_at: e.target.value });
                    }}
                    style={{ border: "1px solid #cbd5e1", borderRadius: 4, padding: "2px 6px" }}
                  />
                </td>
                <td style={{ padding: "0.75rem 1rem" }}>
                  <button onClick={() => patch(u.id, { is_active: !u.is_active })} style={{ marginRight: 6, padding: "4px 10px", borderRadius: 4, border: "1px solid #cbd5e1", cursor: "pointer" }}>
                    {u.is_active ? "Deactivate" : "Activate"}
                  </button>
                  <button onClick={() => patch(u.id, { is_admin: !u.is_admin })} style={{ padding: "4px 10px", borderRadius: 4, border: "1px solid #cbd5e1", cursor: "pointer" }}>
                    {u.is_admin ? "Revoke Admin" : "Make Admin"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
