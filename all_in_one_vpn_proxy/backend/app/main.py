from __future__ import annotations

import re
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .config import get_settings
from .db import init_db
from .routers import auth, servers


@asynccontextmanager
async def lifespan(app: FastAPI):
    settings = get_settings()
    if not settings.JWT_SECRET or settings.JWT_SECRET == "replace_with_256bit_random_hex_string":
        raise RuntimeError("JWT_SECRET is not configured — set it in .env")
    await init_db()
    yield


app = FastAPI(title="VPN Proxy API", version="1.0.0", lifespan=lifespan)

# ── CORS ──────────────────────────────────────────────────────────────────────
ALLOWED_ORIGIN_REGEX = (
    r"chrome-extension://[a-z]{32}"       # Chrome extensions
    r"|moz-extension://[a-z0-9\-]+"        # Firefox extensions
    r"|http://localhost:(3000|5173|1420)"   # Dev servers
    r"|tauri://localhost"                   # Tauri desktop app
)

app.add_middleware(
    CORSMiddleware,
    allow_origin_regex=ALLOWED_ORIGIN_REGEX,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Routers ───────────────────────────────────────────────────────────────────
app.include_router(auth.router, prefix="/auth", tags=["auth"])
app.include_router(servers.router, prefix="/api/v1", tags=["servers"])


# ── Health ────────────────────────────────────────────────────────────────────
@app.get("/health", tags=["health"])
async def health() -> dict:
    return {"status": "ok"}
