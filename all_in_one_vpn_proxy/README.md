# all_in_one_vpn_proxy

A consolidated, production-ready VPN proxy platform that combines:
- **OpenVPN/Gluetun workers** for multi-region egress
- **HAProxy** for HTTP and Shadowsocks load balancing
- **FastAPI backend** for server discovery and JWT auth
- **Admin panel** (FastAPI + React) for user, server and billing management
- **Browser extension** (Manifest V3) for per-tab proxy isolation
- **Desktop app** (Tauri + React) for native proxy management

---

## Architecture

```
Internet
  │
  ▼
HAProxy :8888 (HTTP proxy)  HAProxy :8388 (Shadowsocks)
  │                               │
  ├── vpn-worker-albania           └── same workers
  ├── vpn-worker-miami
  └── ...

PostgreSQL :5432
  │
  ├── Backend API  :8000   (JWT auth + server list)
  └── Admin API    :8001   (users / billing / provisioning)
       └── Admin UI :3000   (React SPA)

Browser Extension  ←→  Backend API
Desktop App        ←→  Backend API
```

## Directory Structure

```
all_in_one_vpn_proxy/
├── .env.example            # All environment variables
├── docker-compose.yml      # Main unified stack
├── deploy.sh               # Interactive deploy script
├── config/                 # .ovpn configuration files
├── secrets/                # vpn_auth.txt (gitignored)
├── tools/                  # provisioner.py + healthcheck.sh
├── backend/                # FastAPI server-list & auth API
├── admin/
│   ├── backend/            # Admin FastAPI (users, billing, stats)
│   └── frontend/           # React admin SPA
├── extension/              # Chrome/Firefox Manifest V3 extension
├── desktop/                # Tauri desktop app
├── compose/                # Generated docker-compose files
├── haproxy/                # HAProxy configs (base + generated)
└── database/               # SQL schema + seed data
```

## Quick Start

```bash
# 1. Clone & enter directory
cd all_in_one_vpn_proxy

# 2. Place your .ovpn files in config/
# 3. Place your VPN credentials in secrets/vpn_auth.txt

# 4. Run the interactive deploy script
chmod +x deploy.sh
./deploy.sh
```

The deploy script will:
1. Check prerequisites
2. Prompt for secrets (or read existing `.env`)
3. Run the provisioner to generate compose + HAProxy configs
4. Start all Docker services
5. Run health checks

## Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `POSTGRES_USER` | PostgreSQL username | ✅ |
| `POSTGRES_PASSWORD` | PostgreSQL password | ✅ |
| `POSTGRES_DB` | PostgreSQL database name | ✅ |
| `JWT_SECRET` | 256-bit JWT signing secret | ✅ |
| `JWT_EXPIRE_SECONDS` | Token TTL in seconds | ✅ |
| `HAPROXY_STATS_PASSWORD` | HAProxy stats page password | ✅ |
| `SHADOWSOCKS_PASSWORD` | Shadowsocks cipher password | ✅ |
| `SHADOWSOCKS_CIPHER` | Shadowsocks cipher name | ✅ |
| `SECRET_KEY` | Admin backend secret key | ✅ |
| `STRIPE_SECRET_KEY` | Stripe API key | Optional |
| `STRIPE_WEBHOOK_SECRET` | Stripe webhook secret | Optional |
| `CRYPTOMUS_MERCHANT_ID` | CryptoMus merchant ID | Optional |
| `CRYPTOMUS_PAYMENT_KEY` | CryptoMus API key | Optional |
| `VITE_API_BASE` | Frontend → backend URL | ✅ |
| `APP_URL` | Admin UI URL | ✅ |
| `API_URL` | Admin API URL | ✅ |

## Components

### Backend API (`backend/`)
FastAPI service providing:
- `POST /auth/login` — JWT authentication
- `GET /api/v1/servers` — server list (JWT required)
- `GET /health` — health probe

### Admin API & UI (`admin/`)
Full-featured admin panel:
- User management (activate, set admin, extend subscriptions)
- Server management + one-click provisioning
- Billing integration (Stripe + CryptoMus)
- Aggregate stats dashboard

### Browser Extension (`extension/`)
Manifest V3 Chrome extension with:
- Global proxy mode (all traffic through single server)
- Per-tab isolation (different server per tab via PAC script + DNR)
- Automatic cleanup when tabs close

### Desktop App (`desktop/`)
Tauri (Rust + React) cross-platform desktop app:
- Reads servers from API
- Sets system-level proxy via native OS calls
- Stores JWT in OS keychain (keyring)
- System tray integration

### Provisioner (`tools/provisioner.py`)
CLI tool that reads `.ovpn` files and generates:
- `compose/docker-compose.generated.yml`
- `haproxy/haproxy.generated.cfg`
- `database/populate_servers.sql`

## Security Notes

- JWT uses HS256 with a 256-bit random secret
- `python-jose==3.4.0` is pinned for ECDSA key confusion fix
- VPN credentials are stored in `secrets/` (gitignored)
- All admin routes require JWT + `is_admin=true`
- Passwords hashed with bcrypt (work factor 12)
- HAProxy stats page protected by HTTP basic auth
