from __future__ import annotations

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .db_session import init_db
from .routes import auth, admin, servers, user, billing


@asynccontextmanager
async def lifespan(app: FastAPI):
    await init_db()
    yield


app = FastAPI(title="VPN Admin API", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router,    prefix="/api/v1/auth",    tags=["auth"])
app.include_router(user.router,    prefix="/api/v1/user",    tags=["user"])
app.include_router(servers.router, prefix="/api/v1/servers", tags=["servers"])
app.include_router(admin.router,   prefix="/api/v1/admin",   tags=["admin"])
app.include_router(billing.router, prefix="/api/v1/billing", tags=["billing"])


@app.get("/health", tags=["health"])
async def health() -> dict:
    return {"status": "ok"}
