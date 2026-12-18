"""Settings from environment variables or the repo's .env file."""

from datetime import date
from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND = Path(__file__).resolve().parents[1]


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=("../.env", ".env"), extra="ignore")

    database_url: str = "postgresql://hanume:hanume@localhost:5432/hanume"
    jwt_secret: str = "change-me"
    token_hours: int = 12
    anthropic_api_key: str | None = None
    pack_date: date = date(2026, 12, 18)  # "today" inside the sample pack
    web_origin: str = "http://localhost:5173"
    # Where this API is reached from the browser: overlay and upload links must be absolute,
    # because the web app and the extension run on other origins.
    public_url: str = "http://localhost:8000"
    storage_dir: Path = BACKEND / "storage"  # uploads/ and overlays/, served at /files
    pack_dir: Path = BACKEND.parent / "data" / "sample-pack"  # source screenshots


@lru_cache
def get_settings() -> Settings:
    return Settings()
