#!/usr/bin/env bash
# deploy.sh — Interactive deploy script for all_in_one_vpn_proxy
set -euo pipefail

# ── Colors ────────────────────────────────────────────────────────────────────
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

ok()   { echo -e "${GREEN}[✔]${NC} $*"; }
warn() { echo -e "${YELLOW}[!]${NC} $*"; }
fail() { echo -e "${RED}[✘]${NC} $*"; exit 1; }
step() { echo -e "\n${YELLOW}──────────────────────────────────────────${NC}"; echo -e "${YELLOW}▶ $*${NC}"; }

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

# ── 1. Prerequisites ──────────────────────────────────────────────────────────
step "Checking prerequisites"

command -v docker  >/dev/null 2>&1 || fail "Docker is not installed"
docker compose version >/dev/null 2>&1 || fail "Docker Compose plugin is not installed"
command -v python3 >/dev/null 2>&1 || fail "Python 3 is not installed"
command -v git     >/dev/null 2>&1 || fail "Git is not installed"
ok "All prerequisites found"

# ── 2. Environment setup ──────────────────────────────────────────────────────
step "Setting up environment"

if [[ ! -f .env ]]; then
    warn ".env not found — generating from prompts"

    generate_random() { python3 -c "import secrets; print(secrets.token_hex($1))"; }

    read -rp "PostgreSQL username [vpnuser]: " PG_USER
    PG_USER="${PG_USER:-vpnuser}"
    read -rsp "PostgreSQL password [auto-generate]: " PG_PASS; echo
    PG_PASS="${PG_PASS:-$(generate_random 16)}"
    read -rp "PostgreSQL database [vpndb]: " PG_DB
    PG_DB="${PG_DB:-vpndb}"

    JWT_SECRET=$(generate_random 32)
    ok "JWT_SECRET auto-generated"

    read -rsp "HAProxy stats password [auto-generate]: " HA_PASS; echo
    HA_PASS="${HA_PASS:-$(generate_random 12)}"

    read -rsp "Shadowsocks password [auto-generate]: " SS_PASS; echo
    SS_PASS="${SS_PASS:-$(generate_random 16)}"

    read -rsp "Admin SECRET_KEY [auto-generate]: " SECRET_KEY; echo
    SECRET_KEY="${SECRET_KEY:-$(generate_random 24)}"

    read -rp "Stripe secret key (leave blank to skip): " STRIPE_SK
    STRIPE_SK="${STRIPE_SK:-sk_test_placeholder}"
    read -rsp "Stripe webhook secret (leave blank to skip): " STRIPE_WH; echo
    STRIPE_WH="${STRIPE_WH:-whsec_placeholder}"

    read -rp "CryptoMus merchant ID (leave blank to skip): " CM_MID
    CM_MID="${CM_MID:-your_merchant_id}"
    read -rsp "CryptoMus payment key (leave blank to skip): " CM_KEY; echo
    CM_KEY="${CM_KEY:-your_payment_key}"

    read -rp "API URL [http://localhost:8000]: " API_URL
    API_URL="${API_URL:-http://localhost:8000}"
    read -rp "App URL [http://localhost:3000]: " APP_URL
    APP_URL="${APP_URL:-http://localhost:3000}"

    cat > .env <<EOF
POSTGRES_USER=${PG_USER}
POSTGRES_PASSWORD=${PG_PASS}
POSTGRES_DB=${PG_DB}
JWT_SECRET=${JWT_SECRET}
JWT_ALGORITHM=HS256
JWT_EXPIRE_SECONDS=3600
HAPROXY_STATS_PASSWORD=${HA_PASS}
SHADOWSOCKS_PASSWORD=${SS_PASS}
SHADOWSOCKS_CIPHER=chacha20-ietf-poly1305
SECRET_KEY=${SECRET_KEY}
STRIPE_SECRET_KEY=${STRIPE_SK}
STRIPE_WEBHOOK_SECRET=${STRIPE_WH}
CRYPTOMUS_MERCHANT_ID=${CM_MID}
CRYPTOMUS_PAYMENT_KEY=${CM_KEY}
VITE_API_BASE=${API_URL}
API_URL=${API_URL}
APP_URL=${APP_URL}
EOF
    ok ".env created"
else
    ok ".env already exists — using existing file"
fi

# Load env
set -a; source .env; set +a

# ── 3. VPN credentials ────────────────────────────────────────────────────────
step "Checking VPN credentials"

if [[ ! -f secrets/vpn_auth.txt ]]; then
    fail "secrets/vpn_auth.txt not found. Create it with:\n  echo 'username' > secrets/vpn_auth.txt\n  echo 'password' >> secrets/vpn_auth.txt"
fi
ok "secrets/vpn_auth.txt found"

# Check .ovpn files
OVPN_COUNT=$(find config/ -name "*.ovpn" 2>/dev/null | wc -l)
if [[ "$OVPN_COUNT" -eq 0 ]]; then
    fail "No .ovpn files found in config/. Add your OpenVPN config files first."
fi
ok "Found ${OVPN_COUNT} .ovpn file(s)"

# ── 4. Run provisioner ────────────────────────────────────────────────────────
step "Running provisioner"

if ! python3 -c "import jinja2" 2>/dev/null; then
    warn "Installing provisioner dependencies..."
    pip3 install -r tools/requirements.txt -q
fi

python3 tools/provisioner.py --ovpn-dir config --out-dir .
ok "Provisioner completed"

# ── 5. Start VPN stack ────────────────────────────────────────────────────────
step "Starting VPN worker stack"

docker compose -f compose/docker-compose.generated.yml up -d
ok "VPN workers started"

# Wait for VPN tunnels
warn "Waiting 20s for VPN tunnels to establish..."
sleep 20

# ── 6. Start admin stack ──────────────────────────────────────────────────────
step "Starting admin stack"

docker compose -f compose/docker-compose.admin.yml up -d
ok "Admin stack started"

# ── 7. Start main stack ───────────────────────────────────────────────────────
step "Starting main stack"

docker compose up -d
ok "Main stack started"

# Wait for services
warn "Waiting 10s for services to initialize..."
sleep 10

# ── 8. Health check ───────────────────────────────────────────────────────────
step "Running health checks"

chmod +x tools/healthcheck.sh
./tools/healthcheck.sh

echo
ok "Deployment complete!"
echo -e "\n${GREEN}Service URLs:${NC}"
echo "  Backend API  : ${API_URL}"
echo "  Admin UI     : ${APP_URL}"
echo "  HAProxy Stats: http://localhost:9000/stats"
echo "  HTTP Proxy   : localhost:8888"
echo "  Shadowsocks  : localhost:8388"
