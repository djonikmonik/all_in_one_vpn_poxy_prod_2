from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    DATABASE_URL: str = "postgresql+asyncpg://vpnuser:changeme@localhost:5432/vpndb"
    JWT_SECRET: str = "replace_with_256bit_random_hex_string"
    JWT_ALGORITHM: str = "HS256"
    JWT_EXPIRE_SECONDS: int = 3600
    SECRET_KEY: str = "replace_with_secret_key"
    STRIPE_SECRET_KEY: str = ""
    STRIPE_WEBHOOK_SECRET: str = ""
    CRYPTOMUS_MERCHANT_ID: str = ""
    CRYPTOMUS_PAYMENT_KEY: str = ""
    APP_URL: str = "http://localhost:3000"

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")


@lru_cache
def get_settings() -> Settings:
    return Settings()
