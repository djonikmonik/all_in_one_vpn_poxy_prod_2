from __future__ import annotations

from datetime import datetime
from typing import Optional

from sqlmodel import Field, SQLModel


class User(SQLModel, table=True):
    __tablename__ = "users"

    id: Optional[int] = Field(default=None, primary_key=True)
    email: str = Field(index=True, unique=True, max_length=255)
    hashed_password: str
    is_active: bool = Field(default=True)
    created_at: datetime = Field(default_factory=datetime.utcnow)


class Server(SQLModel, table=True):
    __tablename__ = "servers"

    id: Optional[int] = Field(default=None, primary_key=True)
    hostname: str = Field(max_length=255)
    ip_address: Optional[str] = Field(default=None, max_length=45)
    port: int = Field(default=8888)
    country: Optional[str] = Field(default=None, max_length=100)
    city: Optional[str] = Field(default=None, max_length=100)
    is_online: bool = Field(default=True)
    last_checked: Optional[datetime] = Field(default=None)
