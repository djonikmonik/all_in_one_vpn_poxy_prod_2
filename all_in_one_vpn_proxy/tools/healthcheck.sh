#!/usr/bin/env bash
# healthcheck.sh — Check all VPN proxy services
set -euo pipefail

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

PASS=0
FAIL=0

check_http() {
    local name="$1"
    local url="$2"
    local expected_code="${3:-200}"
    local code
    code=$(curl -s -o /dev/null -w "%{http_code}" --max-time 5 "$url" 2>/dev/null || echo "000")
    if [[ "$code" == "$expected_code" ]]; then
        echo -e "${GREEN}[PASS]${NC} ${name} (HTTP ${code})"
        ((PASS++))
    else
        echo -e "${RED}[FAIL]${NC} ${name} — expected HTTP ${expected_code}, got ${code}"
        ((FAIL++))
    fi
}

check_tcp() {
    local name="$1"
    local host="$2"
    local port="$3"
    if timeout 5 bash -c "echo >/dev/tcp/${host}/${port}" 2>/dev/null; then
        echo -e "${GREEN}[PASS]${NC} ${name} (TCP ${host}:${port})"
        ((PASS++))
    else
        echo -e "${RED}[FAIL]${NC} ${name} — TCP ${host}:${port} unreachable"
        ((FAIL++))
    fi
}

echo -e "\n${YELLOW}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${YELLOW} VPN Proxy Health Check${NC}"
echo -e "${YELLOW}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}\n"

check_http "Backend API (port 8000)"   "http://localhost:8000/health"
check_http "Admin API (port 8001)"     "http://localhost:8001/health"
check_http "Admin UI (port 3000)"      "http://localhost:3000" "200"
check_http "HAProxy stats (port 9000)" "http://localhost:9000/stats" "401"
check_tcp  "HTTP proxy (port 8888)"    "localhost" "8888"
check_tcp  "Shadowsocks (port 8388)"   "localhost" "8388"
check_tcp  "PostgreSQL (port 5432)"    "localhost" "5432"

echo -e "\n${YELLOW}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e " Results: ${GREEN}${PASS} passed${NC}  ${RED}${FAIL} failed${NC}"
echo -e "${YELLOW}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}\n"

[[ "$FAIL" -eq 0 ]] && exit 0 || exit 1
