import React, { useState } from "react";

interface Props {
  token: string;
  apiBase: string;
}

const PLANS = ["monthly", "quarterly", "annual"];
const PROVIDERS = ["stripe", "cryptomus"];

export default function Billing({ token, apiBase }: Props) {
  const [plan, setPlan] = useState(PLANS[0]);
  const [provider, setProvider] = useState(PROVIDERS[0]);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ checkout_url?: string; error?: string } | null>(null);

  const generate = async () => {
    setLoading(true);
    setResult(null);
    try {
      const resp = await fetch(`${apiBase}/api/v1/billing/create-payment`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ plan_name: plan, provider }),
      });
      const data = await resp.json();
      if (!resp.ok) setResult({ error: data.detail || "Unknown error" });
      else setResult({ checkout_url: data.checkout_url });
    } catch (e) {
      setResult({ error: String(e) });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <h1 style={{ marginBottom: "1.5rem" }}>Billing</h1>
      <div style={{ background: "#fff", padding: "1.5rem", borderRadius: 8, maxWidth: 480, boxShadow: "0 1px 4px rgba(0,0,0,0.08)" }}>
        <div style={{ marginBottom: "1rem" }}>
          <label style={{ display: "block", marginBottom: 4 }}>Plan</label>
          <select value={plan} onChange={e => setPlan(e.target.value)} style={{ width: "100%", padding: "0.5rem", borderRadius: 4, border: "1px solid #cbd5e1" }}>
            {PLANS.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
        <div style={{ marginBottom: "1.5rem" }}>
          <label style={{ display: "block", marginBottom: 4 }}>Payment Provider</label>
          <select value={provider} onChange={e => setProvider(e.target.value)} style={{ width: "100%", padding: "0.5rem", borderRadius: 4, border: "1px solid #cbd5e1" }}>
            {PROVIDERS.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
        <button
          onClick={generate}
          disabled={loading}
          style={{ padding: "0.7rem 1.5rem", background: "#2563eb", color: "#fff", border: "none", borderRadius: 4, cursor: "pointer" }}
        >
          {loading ? "Generating…" : "Generate Payment Link"}
        </button>
        {result?.error && <p style={{ marginTop: "1rem", color: "#ef4444" }}>{result.error}</p>}
        {result?.checkout_url && (
          <p style={{ marginTop: "1rem" }}>
            <a href={result.checkout_url} target="_blank" rel="noopener noreferrer" style={{ color: "#2563eb" }}>
              Open checkout link
            </a>
          </p>
        )}
      </div>
    </div>
  );
}
