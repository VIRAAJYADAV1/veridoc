from functools import lru_cache
from pathlib import Path
from typing import List

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    environment: str = Field(default="development", alias="ENVIRONMENT")
    port: int = Field(default=8000, alias="PORT")
    cors_origins: str = Field(default="http://localhost:3000", alias="CORS_ORIGINS")
    database_path: str = Field(default="data/rulechange.db", alias="DATABASE_PATH")

    gemini_api_key: str = Field(default="", alias="GEMINI_API_KEY")
    gemini_model: str = Field(default="gemini-2.5-flash", alias="GEMINI_MODEL")

    max_upload_size_mb: int = Field(default=15, alias="MAX_UPLOAD_SIZE_MB")
    rate_limit_requests_per_min: int = Field(default=60, alias="RATE_LIMIT_REQUESTS_PER_MIN")

    @property
    def cors_origin_list(self) -> List[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]

    @property
    def resolved_db_path(self) -> Path:
        p = Path(self.database_path)
        if not p.is_absolute():
            p = Path(__file__).resolve().parents[2] / p
        p.parent.mkdir(parents=True, exist_ok=True)
        return p

    @property
    def gemini_configured(self) -> bool:
        return bool(
            self.gemini_api_key.strip()
            and "your-gemini-api-key" not in self.gemini_api_key
        )


@lru_cache
def get_settings() -> Settings:
    return Settings()
