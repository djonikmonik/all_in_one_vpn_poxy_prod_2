import React, { useState } from "react";

interface Props {
  apiBase: string;
  onLogin: (token: string) => void;
}

export default function Login({ apiBase, onLogin }: Props) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const resp = await fetch(`${apiBase}/api/v1/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      if (!resp.ok) throw new Error("Invalid credentials");
      const data = await resp.json();
      onLogin(data.access_token);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: "100vh", background: "#f1f5f9" }}>
      <form onSubmit={submit} style={{ background: "#fff", padding: "2rem", borderRadius: 8, width: 360, boxShadow: "0 2px 12px rgba(0,0,0,0.1)" }}>
        <h1 style={{ marginBottom: "1.5rem", fontSize: "1.4rem" }}>VPN Admin Login</h1>
        {error && <p style={{ color: "#ef4444", marginBottom: "1rem" }}>{error}</p>}
        <div style={{ marginBottom: "1rem" }}>
          <label>Email</label>
          <input value={email} onChange={e => setEmail(e.target.value)} type="email" required style={{ display: "block", width: "100%", padding: "0.5rem", marginTop: 4, borderRadius: 4, border: "1px solid #cbd5e1", boxSizing: "border-box" }} />
        </div>
        <div style={{ marginBottom: "1.5rem" }}>
          <label>Password</label>
          <input value={password} onChange={e => setPassword(e.target.value)} type="password" required style={{ display: "block", width: "100%", padding: "0.5rem", marginTop: 4, borderRadius: 4, border: "1px solid #cbd5e1", boxSizing: "border-box" }} />
        </div>
        <button type="submit" disabled={loading} style={{ width: "100%", padding: "0.7rem", background: "#2563eb", color: "#fff", border: "none", borderRadius: 4, cursor: "pointer" }}>
          {loading ? "Logging in…" : "Login"}
        </button>
      </form>
    </div>
  );
}
