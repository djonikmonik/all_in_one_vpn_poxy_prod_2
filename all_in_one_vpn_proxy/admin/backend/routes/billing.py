from __future__ import annotations

import hashlib
import hmac
import json
import uuid
from datetime import datetime, timedelta

import httpx
from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..database import Payment, SubscriptionPlan, User
from ..db_session import get_db
from ..dependencies import get_current_user
from ..settings import get_settings

router = APIRouter()


class CreatePaymentRequest(BaseModel):
    plan_name: str
    provider: str  # "stripe" | "cryptomus"


class PaymentOut(BaseModel):
    payment_id: str
    checkout_url: str
    provider: str


@router.post("/create-payment", response_model=PaymentOut)
async def create_payment(
    body: CreatePaymentRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    settings = get_settings()
    result = await db.execute(
        select(SubscriptionPlan).where(SubscriptionPlan.name == body.plan_name)
    )
    plan = result.scalar_one_or_none()
    if plan is None:
        raise HTTPException(status_code=404, detail=f"Plan '{body.plan_name}' not found")

    payment_id = uuid.uuid4()
    checkout_url = ""

    if body.provider == "stripe":
        if not settings.STRIPE_SECRET_KEY:
            raise HTTPException(status_code=503, detail="Stripe not configured")
        try:
            import stripe as stripe_lib
            stripe_lib.api_key = settings.STRIPE_SECRET_KEY
            session = stripe_lib.checkout.Session.create(
                payment_method_types=["card"],
                line_items=[
                    {
                        "price_data": {
                            "currency": "usd",
                            "unit_amount": int(plan.price_usd * 100),
                            "product_data": {"name": plan.name},
                        },
                        "quantity": 1,
                    }
                ],
                mode="payment",
                success_url=f"{settings.APP_URL}/billing?status=success",
                cancel_url=f"{settings.APP_URL}/billing?status=cancel",
                metadata={"payment_id": str(payment_id), "user_id": str(current_user.id)},
            )
            checkout_url = session.url
        except Exception as exc:
            raise HTTPException(status_code=500, detail=f"Stripe error: {exc}")

    elif body.provider == "cryptomus":
        if not settings.CRYPTOMUS_MERCHANT_ID or not settings.CRYPTOMUS_PAYMENT_KEY:
            raise HTTPException(status_code=503, detail="CryptoMus not configured")
        payload = {
            "merchant": settings.CRYPTOMUS_MERCHANT_ID,
            "amount": str(plan.price_usd),
            "currency": "USD",
            "order_id": str(payment_id),
            "url_success": f"{settings.APP_URL}/billing?status=success",
            "url_cancel": f"{settings.APP_URL}/billing?status=cancel",
        }
        sign_str = json.dumps(payload, separators=(",", ":"))
        sign = hashlib.md5(
            (sign_str + settings.CRYPTOMUS_PAYMENT_KEY).encode()
        ).hexdigest()
        payload["sign"] = sign
        async with httpx.AsyncClient() as client:
            resp = await client.post("https://api.cryptomus.com/v1/payment", json=payload)
        if resp.status_code != 200:
            raise HTTPException(status_code=500, detail="CryptoMus API error")
        checkout_url = resp.json().get("result", {}).get("url", "")
    else:
        raise HTTPException(status_code=400, detail="Unknown provider")

    payment = Payment(
        id=payment_id,
        user_id=current_user.id,
        plan_id=plan.id,
        provider=body.provider,
        amount_usd=plan.price_usd,
        status="pending",
        checkout_url=checkout_url,
    )
    db.add(payment)
    await db.commit()

    return PaymentOut(payment_id=str(payment_id), checkout_url=checkout_url, provider=body.provider)


@router.post("/stripe/webhook", status_code=200)
async def stripe_webhook(request: Request, db: AsyncSession = Depends(get_db)):
    settings = get_settings()
    if not settings.STRIPE_WEBHOOK_SECRET:
        raise HTTPException(status_code=503, detail="Stripe not configured")
    payload = await request.body()
    sig = request.headers.get("stripe-signature", "")
    try:
        import stripe as stripe_lib
        stripe_lib.api_key = settings.STRIPE_SECRET_KEY
        event = stripe_lib.Webhook.construct_event(payload, sig, settings.STRIPE_WEBHOOK_SECRET)
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Webhook error: {exc}")

    if event["type"] == "checkout.session.completed":
        session = event["data"]["object"]
        payment_id = session.get("metadata", {}).get("payment_id")
        if payment_id:
            result = await db.execute(
                select(Payment).where(Payment.id == uuid.UUID(payment_id))
            )
            payment = result.scalar_one_or_none()
            if payment:
                payment.status = "paid"
                plan_result = await db.execute(
                    select(SubscriptionPlan).where(SubscriptionPlan.id == payment.plan_id)
                )
                plan = plan_result.scalar_one_or_none()
                if plan:
                    user_result = await db.execute(
                        select(User).where(User.id == payment.user_id)
                    )
                    user = user_result.scalar_one_or_none()
                    if user:
                        base = max(user.subscription_ends_at or datetime.utcnow(), datetime.utcnow())
                        user.subscription_ends_at = base + timedelta(days=plan.duration_days)
                await db.commit()
    return {"received": True}


@router.post("/cryptomus/webhook", status_code=200)
async def cryptomus_webhook(request: Request, db: AsyncSession = Depends(get_db)):
    settings = get_settings()
    data = await request.json()
    received_sign = data.pop("sign", "")
    sign_str = json.dumps(data, separators=(",", ":"))
    expected_sign = hashlib.md5(
        (sign_str + settings.CRYPTOMUS_PAYMENT_KEY).encode()
    ).hexdigest()
    if not hmac.compare_digest(received_sign, expected_sign):
        raise HTTPException(status_code=400, detail="Invalid signature")

    if data.get("status") == "paid":
        order_id = data.get("order_id")
        if order_id:
            result = await db.execute(
                select(Payment).where(Payment.id == uuid.UUID(order_id))
            )
            payment = result.scalar_one_or_none()
            if payment:
                payment.status = "paid"
                plan_result = await db.execute(
                    select(SubscriptionPlan).where(SubscriptionPlan.id == payment.plan_id)
                )
                plan = plan_result.scalar_one_or_none()
                if plan:
                    user_result = await db.execute(
                        select(User).where(User.id == payment.user_id)
                    )
                    user = user_result.scalar_one_or_none()
                    if user:
                        base = max(user.subscription_ends_at or datetime.utcnow(), datetime.utcnow())
                        user.subscription_ends_at = base + timedelta(days=plan.duration_days)
                await db.commit()
    return {"received": True}
