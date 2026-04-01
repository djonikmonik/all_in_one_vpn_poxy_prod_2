import React, { useState } from "react";

interface Props {
  onLogin: (email: string, password: string) => void;
  error: string;
}

export default function Login({ onLogin, error }: Props) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  return (
    <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "100vh", background: "#f1f5f9" }}>
      <div style={{ background: "#fff", padding: "2rem", borderRadius: 8, width: 360, boxShadow: "0 2px 12px rgba(0,0,0,0.1)" }}>
        <h2 style={{ marginBottom: "1.5rem" }}>VPN Proxy — Login</h2>
        {error && <p style={{ color: "#ef4444", marginBottom: "1rem" }}>{error}</p>}
        <div style={{ marginBottom: "1rem" }}>
          <label>Email</label>
          <input type="email" value={email} onChange={e => setEmail(e.target.value)} style={{ display: "block", width: "100%", padding: "0.5rem", borderRadius: 4, border: "1px solid #cbd5e1", boxSizing: "border-box", marginTop: 4 }} />
        </div>
        <div style={{ marginBottom: "1.5rem" }}>
          <label>Password</label>
          <input type="password" value={password} onChange={e => setPassword(e.target.value)} style={{ display: "block", width: "100%", padding: "0.5rem", borderRadius: 4, border: "1px solid #cbd5e1", boxSizing: "border-box", marginTop: 4 }} />
        </div>
        <button onClick={() => onLogin(email, password)} style={{ width: "100%", padding: "0.7rem", background: "#2563eb", color: "#fff", border: "none", borderRadius: 4, cursor: "pointer" }}>
          Login
        </button>
      </div>
    </div>
  );
}
