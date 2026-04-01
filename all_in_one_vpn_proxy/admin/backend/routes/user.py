from __future__ import annotations

from datetime import datetime
from typing import Optional

from fastapi import APIRouter, Depends
from pydantic import BaseModel

from ..database import User
from ..dependencies import get_current_user

router = APIRouter()


class SubscriptionOut(BaseModel):
    email: str
    full_name: Optional[str]
    is_active: bool
    subscription_ends_at: Optional[datetime]
    is_subscribed: bool


@router.get("/subscription", response_model=SubscriptionOut)
async def get_subscription(current_user: User = Depends(get_current_user)):
    now = datetime.utcnow()
    is_subscribed = (
        current_user.subscription_ends_at is not None
        and current_user.subscription_ends_at > now
    )
    return SubscriptionOut(
        email=current_user.email,
        full_name=current_user.full_name,
        is_active=current_user.is_active,
        subscription_ends_at=current_user.subscription_ends_at,
        is_subscribed=is_subscribed,
    )
