import React, { useState } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import Sidebar from "./components/Sidebar";
import Billing from "./pages/Billing";
import Dashboard from "./pages/Dashboard";
import Login from "./pages/Login";
import Servers from "./pages/Servers";
import Users from "./pages/Users";

const API_BASE = import.meta.env.VITE_API_BASE ?? "http://localhost:8001";

export default function App() {
  const [token, setToken] = useState<string>(
    () => localStorage.getItem("admin_token") ?? ""
  );

  const handleLogin = (t: string) => {
    localStorage.setItem("admin_token", t);
    setToken(t);
  };

  const handleLogout = () => {
    localStorage.removeItem("admin_token");
    setToken("");
  };

  if (!token) {
    return <Login apiBase={API_BASE} onLogin={handleLogin} />;
  }

  return (
    <BrowserRouter>
      <div style={{ display: "flex", minHeight: "100vh", fontFamily: "sans-serif" }}>
        <Sidebar onLogout={handleLogout} />
        <main style={{ flex: 1, padding: "2rem", background: "#f5f5f5" }}>
          <Routes>
            <Route path="/" element={<Dashboard token={token} apiBase={API_BASE} />} />
            <Route path="/users" element={<Users token={token} apiBase={API_BASE} />} />
            <Route path="/servers" element={<Servers token={token} apiBase={API_BASE} />} />
            <Route path="/billing" element={<Billing token={token} apiBase={API_BASE} />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}
