# new_prodar — Distributed VPN-to-Proxy Gateway

A scalable, multi-tier VPN-to-Proxy infrastructure generator that aggregates multiple
OpenVPN connections into a unified, load-balanced proxy pool (HTTP + Shadowsocks),
controlled by HAProxy and backed by PostgreSQL.

---

## 📁 Project Structure

```
new_prodar-/
├── config/
│   └── ovpn/                    # .ovpn template files (no real secrets)
│       ├── Miami.ovpn
│       └── Albania.ovpn
├── tools/
│   ├── provisioner.py           # ← Main generator script
│   └── requirements.txt
├── compose/
│   └── docker-compose.generated.yml   # ← AUTO-GENERATED
├── haproxy/
│   └── haproxy.generated.cfg          # ← AUTO-GENERATED
├── database/
│   └── populate_servers.sql           # ← AUTO-GENERATED
└── secrets/
    └── vpn_auth.txt.example     # Rename to vpn_auth.txt and fill in real creds
```

---

## 🚀 Quick Start

### 1. Install dependencies (Python ≥ 3.8, no extra packages needed)

```bash
pip install -r tools/requirements.txt
```

### 2. Add your .ovpn files

Drop your `.ovpn` template files into `config/ovpn/`.
The filename becomes the location name (e.g. `Miami.ovpn` → location **Miami**).

> ⚠️ **Never commit real secrets.** The `.ovpn` files in this repo contain only
> placeholder hostnames and dummy certificate blocks.

### 3. Run the Provisioner

```bash
python tools/provisioner.py
```

Or with explicit paths:

```bash
python tools/provisioner.py --ovpn-dir config/ovpn --out-dir .
```

This generates (or overwrites):
| File | Description |
|------|-------------|
| `compose/docker-compose.generated.yml` | One `vpn-worker` service per server |
| `haproxy/haproxy.generated.cfg` | HAProxy round-robin backend for all workers |
| `database/populate_servers.sql` | PostgreSQL upsert for all discovered servers |

### 4. Configure secrets

```bash
cp secrets/vpn_auth.txt.example secrets/vpn_auth.txt
# Edit secrets/vpn_auth.txt and fill in your real VPN username/password
```

Set environment variables (copy `.env.example` if present, or export manually):

```bash
export SHADOWSOCKS_PASSWORD=your_strong_password
export HAPROXY_STATS_PASSWORD=your_stats_password
```

### 5. Launch the stack

```bash
docker compose -f compose/docker-compose.generated.yml up -d
```

HAProxy stats dashboard will be available at `http://localhost:9000/stats`.

### 6. Import server list into PostgreSQL

```bash
psql -U <user> -d <db> -f database/populate_servers.sql
```

---

## 🔐 Security Notes

- **Zero hardcoded secrets** — all credentials are supplied via Docker Secrets
  (`/run/secrets/vpn_auth`) or environment variables.
- **Kill Switch** — Gluetun's built-in firewall (`FIREWALL=on`) drops all traffic
  if the VPN tunnel goes down. No IP leaks.
- **`secrets/vpn_auth.txt` is in `.gitignore`** — never commit it.

---

## ⚙️ Provisioner Options

```
usage: provisioner.py [-h] [--ovpn-dir OVPN_DIR] [--out-dir OUT_DIR]

options:
  --ovpn-dir   Directory with .ovpn files (default: config/ovpn)
  --out-dir    Root output directory (default: current directory)
```
