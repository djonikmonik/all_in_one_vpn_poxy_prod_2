import React, { useCallback, useEffect, useState } from "react";
import ReactDOM from "react-dom/client";
import { invoke } from "@tauri-apps/api/tauri";
import { fetchServers, login, type Server } from "./api";
import LoginComponent from "./components/Login";
import ServerList from "./components/ServerList";
import StatusBar from "./components/StatusBar";

function App() {
  const [token, setToken] = useState<string>("");
  const [servers, setServers] = useState<Server[]>([]);
  const [connected, setConnected] = useState(false);
  const [activeServer, setActiveServer] = useState<Server | null>(null);
  const [error, setError] = useState("");

  // useCallback declared before useEffect
  const loadServers = useCallback(async (jwt: string) => {
    try {
      const list = await fetchServers(jwt);
      setServers(list);
    } catch (e) {
      setError(String(e));
    }
  }, []);

  useEffect(() => {
    invoke<string>("load_token")
      .then(savedToken => {
        if (savedToken) {
          setToken(savedToken);
          loadServers(savedToken);
        }
      })
      .catch(() => {/* no saved token */});
  }, [loadServers]);

  const handleLogin = useCallback(async (email: string, password: string) => {
    setError("");
    try {
      const jwt = await login(email, password);
      await invoke("save_token", { token: jwt });
      setToken(jwt);
      await loadServers(jwt);
    } catch (e) {
      setError(String(e));
    }
  }, [loadServers]);

  const handleConnect = useCallback(async (server: Server) => {
    try {
      await invoke("connect_proxy", { host: server.ip_address ?? server.hostname, port: server.port });
      setActiveServer(server);
      setConnected(true);
    } catch (e) {
      setError(String(e));
    }
  }, []);

  const handleDisconnect = useCallback(async () => {
    try {
      await invoke("disconnect_proxy");
      setActiveServer(null);
      setConnected(false);
    } catch (e) {
      setError(String(e));
    }
  }, []);

  const handleLogout = useCallback(async () => {
    await invoke("delete_token");
    await handleDisconnect();
    setToken("");
    setServers([]);
  }, [handleDisconnect]);

  if (!token) {
    return <LoginComponent onLogin={handleLogin} error={error} />;
  }

  return (
    <div style={{ fontFamily: "sans-serif", minHeight: "100vh", background: "#f1f5f9" }}>
      <StatusBar connected={connected} server={activeServer} onDisconnect={handleDisconnect} onLogout={handleLogout} />
      {error && <p style={{ color: "#ef4444", padding: "0 1rem" }}>{error}</p>}
      <ServerList servers={servers} onConnect={handleConnect} connected={connected} activeServer={activeServer} />
    </div>
  );
}

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
