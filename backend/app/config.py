"""Settings from environment variables or the repo's .env file."""

from datetime import date
from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=("../.env", ".env"), extra="ignore")

    database_url: str = "postgresql://hanume:hanume@localhost:5432/hanume"
    jwt_secret: str = "change-me"
    token_hours: int = 12
    anthropic_api_key: str | None = None
    pack_date: date = date(2026, 12, 18)  # "today" inside the sample pack
    web_origin: str = "http://localhost:5173"


@lru_cache
def get_settings() -> Settings:
    return Settings()
