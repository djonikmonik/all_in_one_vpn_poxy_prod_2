import React from "react";
import { Link, useLocation } from "react-router-dom";

const NAV = [
  { path: "/", label: "📊 Dashboard" },
  { path: "/users", label: "👥 Users" },
  { path: "/servers", label: "🖥 Servers" },
  { path: "/billing", label: "💳 Billing" },
];

interface Props {
  onLogout: () => void;
}

export default function Sidebar({ onLogout }: Props) {
  const location = useLocation();
  return (
    <nav
      style={{
        width: 220,
        background: "#1e293b",
        color: "#e2e8f0",
        padding: "2rem 1rem",
        display: "flex",
        flexDirection: "column",
        gap: "0.5rem",
      }}
    >
      <h2 style={{ marginBottom: "1.5rem", fontSize: "1.1rem" }}>VPN Admin</h2>
      {NAV.map((n) => (
        <Link
          key={n.path}
          to={n.path}
          style={{
            padding: "0.6rem 1rem",
            borderRadius: 6,
            textDecoration: "none",
            color: location.pathname === n.path ? "#fff" : "#94a3b8",
            background: location.pathname === n.path ? "#334155" : "transparent",
          }}
        >
          {n.label}
        </Link>
      ))}
      <button
        onClick={onLogout}
        style={{
          marginTop: "auto",
          padding: "0.6rem 1rem",
          borderRadius: 6,
          border: "none",
          background: "#ef4444",
          color: "#fff",
          cursor: "pointer",
        }}
      >
        Logout
      </button>
    </nav>
  );
}
