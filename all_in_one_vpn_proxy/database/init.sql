-- init.sql — Database schema for VPN proxy platform
-- Run once on first deploy (Docker entrypoint handles this automatically)

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ── Users ─────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
    id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email                VARCHAR(255) NOT NULL UNIQUE,
    password_hash        VARCHAR(255) NOT NULL,
    full_name            VARCHAR(255),
    is_active            BOOLEAN NOT NULL DEFAULT TRUE,
    is_admin             BOOLEAN NOT NULL DEFAULT FALSE,
    subscription_ends_at TIMESTAMP,
    created_at           TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

-- ── VPN Servers ───────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS vpn_servers (
    id           SERIAL PRIMARY KEY,
    service_name VARCHAR(255) NOT NULL UNIQUE,
    location     VARCHAR(255) NOT NULL,
    host         VARCHAR(255) NOT NULL,
    port         INTEGER NOT NULL,
    is_active    BOOLEAN NOT NULL DEFAULT TRUE,
    created_at   TIMESTAMP NOT NULL DEFAULT NOW()
);

-- ── Subscription Plans ────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS subscription_plans (
    id            SERIAL PRIMARY KEY,
    name          VARCHAR(100) NOT NULL UNIQUE,
    price_usd     NUMERIC(10,2) NOT NULL,
    duration_days INTEGER NOT NULL
);

INSERT INTO subscription_plans (name, price_usd, duration_days)
VALUES
    ('monthly',   9.99,  30),
    ('quarterly', 24.99, 90),
    ('annual',    79.99, 365)
ON CONFLICT (name) DO NOTHING;

-- ── Payments ──────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS payments (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id      UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    plan_id      INTEGER REFERENCES subscription_plans(id),
    provider     VARCHAR(50) NOT NULL,
    amount_usd   NUMERIC(10,2) NOT NULL,
    status       VARCHAR(50) NOT NULL DEFAULT 'pending',
    checkout_url TEXT,
    created_at   TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_payments_user_id ON payments(user_id);
CREATE INDEX IF NOT EXISTS idx_payments_status  ON payments(status);

-- ── Node Stats ────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS node_stats (
    id              SERIAL PRIMARY KEY,
    server_id       INTEGER NOT NULL REFERENCES vpn_servers(id) ON DELETE CASCADE,
    active_sessions INTEGER NOT NULL DEFAULT 0,
    bytes_in        BIGINT NOT NULL DEFAULT 0,
    bytes_out       BIGINT NOT NULL DEFAULT 0,
    recorded_at     TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_node_stats_server_id   ON node_stats(server_id);
CREATE INDEX IF NOT EXISTS idx_node_stats_recorded_at ON node_stats(recorded_at);
