const API_BASE = import.meta.env.VITE_API_BASE ?? "http://localhost:8000";

export interface Server {
  id: number;
  hostname: string;
  ip_address: string | null;
  port: number;
  country: string | null;
  city: string | null;
  is_online: boolean;
}

export async function login(email: string, password: string): Promise<string> {
  const resp = await fetch(`${API_BASE}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  if (!resp.ok) {
    const err = await resp.json().catch(() => ({}));
    throw new Error(err.detail ?? "Login failed");
  }
  const data = await resp.json();
  return data.access_token as string;
}

export async function fetchServers(token: string): Promise<Server[]> {
  const resp = await fetch(`${API_BASE}/api/v1/servers`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!resp.ok) throw new Error("Failed to fetch servers");
  return resp.json();
}
