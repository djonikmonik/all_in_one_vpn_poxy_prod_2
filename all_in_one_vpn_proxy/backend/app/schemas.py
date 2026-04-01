from __future__ import annotations

import uuid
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
    service_name: str
    location: str
    host: str
    port: int
    is_active: bool

    model_config = {"from_attributes": True}
