from __future__ import annotations

from datetime import datetime
from typing import Optional

from pydantic import BaseModel, EmailStr


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class ServerOut(BaseModel):
    id: int
    hostname: str
    ip_address: Optional[str]
    port: int
    country: Optional[str]
    city: Optional[str]
    is_online: bool

    model_config = {"from_attributes": True}
