from __future__ import annotations

from typing import List, Optional

from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..database import NodeStats, VpnServer
from ..db_session import get_db
from ..dependencies import get_current_user

router = APIRouter()


class ServerWithStats(BaseModel):
    id: int
    service_name: str
    location: str
    host: str
    port: int
    is_active: bool
    active_sessions: Optional[int] = None

    model_config = {"from_attributes": True}


@router.get("/", response_model=List[ServerWithStats])
async def list_servers(
    db: AsyncSession = Depends(get_db),
    _=Depends(get_current_user),
):
    result = await db.execute(
        select(VpnServer).where(VpnServer.is_active == True).order_by(VpnServer.location)
    )
    servers = result.scalars().all()

    output = []
    for srv in servers:
        stat_result = await db.execute(
            select(NodeStats)
            .where(NodeStats.server_id == srv.id)
            .order_by(NodeStats.recorded_at.desc())
            .limit(1)
        )
        stat = stat_result.scalar_one_or_none()
        output.append(
            ServerWithStats(
                id=srv.id,
                service_name=srv.service_name,
                location=srv.location,
                host=srv.host,
                port=srv.port,
                is_active=srv.is_active,
                active_sessions=stat.active_sessions if stat else None,
            )
        )
    return output
