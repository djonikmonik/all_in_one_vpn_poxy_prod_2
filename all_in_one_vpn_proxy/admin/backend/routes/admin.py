from __future__ import annotations

import subprocess
import uuid
from datetime import datetime
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from ..database import NodeStats, Payment, SubscriptionPlan, User, VpnServer
from ..db_session import get_db
from ..dependencies import require_admin

router = APIRouter()


class UserOut(BaseModel):
    id: str
    email: str
    full_name: Optional[str]
    is_active: bool
    is_admin: bool
    subscription_ends_at: Optional[datetime]
    created_at: datetime

    model_config = {"from_attributes": True}


class UserPatch(BaseModel):
    is_active: Optional[bool] = None
    is_admin: Optional[bool] = None
    subscription_ends_at: Optional[datetime] = None


class ServerOut(BaseModel):
    id: int
    service_name: str
    location: str
    host: str
    port: int
    is_active: bool

    model_config = {"from_attributes": True}


class StatsOut(BaseModel):
    total_users: int
    active_subs: int
    total_servers: int
    online_servers: int
    revenue: float


class NodeStatsIn(BaseModel):
    active_sessions: int = 0
    bytes_in: int = 0
    bytes_out: int = 0


@router.get("/users", response_model=List[UserOut])
async def list_users(db: AsyncSession = Depends(get_db), _: User = Depends(require_admin)):
    result = await db.execute(select(User).order_by(User.created_at.desc()))
    return result.scalars().all()


@router.patch("/users/{uid}", response_model=UserOut)
async def patch_user(
    uid: str,
    body: UserPatch,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_admin),
):
    result = await db.execute(select(User).where(User.id == uuid.UUID(uid)))
    user = result.scalar_one_or_none()
    if user is None:
        raise HTTPException(status_code=404, detail="User not found")
    if body.is_active is not None:
        user.is_active = body.is_active
    if body.is_admin is not None:
        user.is_admin = body.is_admin
    if body.subscription_ends_at is not None:
        user.subscription_ends_at = body.subscription_ends_at
    await db.commit()
    await db.refresh(user)
    return user


@router.get("/servers", response_model=List[ServerOut])
async def list_servers(db: AsyncSession = Depends(get_db), _: User = Depends(require_admin)):
    result = await db.execute(select(VpnServer).order_by(VpnServer.location))
    return result.scalars().all()


@router.post("/servers/provision", status_code=202)
async def provision_servers(_: User = Depends(require_admin)):
    try:
        result = subprocess.run(
            ["python3", "tools/provisioner.py", "--ovpn-dir", "config", "--out-dir", "."],
            capture_output=True,
            text=True,
            timeout=120,
        )
        return {"stdout": result.stdout, "stderr": result.stderr, "returncode": result.returncode}
    except subprocess.TimeoutExpired:
        raise HTTPException(status_code=500, detail="Provisioner timed out")
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))


@router.get("/stats", response_model=StatsOut)
async def get_stats(db: AsyncSession = Depends(get_db), _: User = Depends(require_admin)):
    now = datetime.utcnow()

    total_users = (await db.execute(func.count(User.id).select())).scalar() or 0
    active_subs = (
        await db.execute(
            func.count(User.id).select().where(User.subscription_ends_at > now)
        )
    ).scalar() or 0
    total_servers = (await db.execute(func.count(VpnServer.id).select())).scalar() or 0
    online_servers = (
        await db.execute(func.count(VpnServer.id).select().where(VpnServer.is_active == True))
    ).scalar() or 0
    revenue = (
        await db.execute(
            func.coalesce(
                func.sum(Payment.amount_usd).select().where(Payment.status == "paid"), 0.0
            )
        )
    ).scalar() or 0.0

    return StatsOut(
        total_users=total_users,
        active_subs=active_subs,
        total_servers=total_servers,
        online_servers=online_servers,
        revenue=float(revenue),
    )


@router.post("/servers/{sid}/stats", status_code=204)
async def push_server_stats(
    sid: int,
    body: NodeStatsIn,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_admin),
):
    stat = NodeStats(
        server_id=sid,
        active_sessions=body.active_sessions,
        bytes_in=body.bytes_in,
        bytes_out=body.bytes_out,
    )
    db.add(stat)
    await db.commit()
