import os
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path

from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parents[1]
load_dotenv(BASE_DIR / ".env")
load_dotenv(BASE_DIR / ".env.local", override=True)

DEFAULT_GROQ_MODEL = "llama-3.3-70b-versatile"
LEGACY_GROQ_MODEL_REPLACEMENTS = {
    "llama3-70b-8192": DEFAULT_GROQ_MODEL,
    "llama3-8b-8192": "llama-3.1-8b-instant",
}


@dataclass(frozen=True)
class Settings:
    app_name: str
    app_env: str
    frontend_origin: str
    groq_api_key: str | None
    brightdata_api_key: str | None
    brightdata_serp_url: str | None
    brightdata_serp_zone: str | None
    brightdata_scraper_url: str | None
    brightdata_scraper_zone: str | None
    request_timeout_seconds: float = 12.0
    max_retries: int = 1
    groq_model: str = DEFAULT_GROQ_MODEL
    search_cache_ttl_seconds: float = 900.0

    @property
    def is_production(self) -> bool:
        return self.app_env.lower() == "production"

    @property
    def cors_origins(self) -> list[str]:
        origins = [origin.strip() for origin in self.frontend_origin.split(",") if origin.strip()]
        return origins or ["http://localhost:3000"]


@lru_cache
def get_settings() -> Settings:
    groq_model = os.getenv("GROQ_MODEL", DEFAULT_GROQ_MODEL).strip() or DEFAULT_GROQ_MODEL
    groq_model = LEGACY_GROQ_MODEL_REPLACEMENTS.get(groq_model, groq_model)

    return Settings(
        app_name=os.getenv("APP_NAME", "Wasabi Backend"),
        app_env=os.getenv("APP_ENV", "development"),
        frontend_origin=os.getenv("FRONTEND_ORIGIN", "http://localhost:3000"),
        groq_api_key=os.getenv("GROQ_API_KEY"),
        brightdata_api_key=os.getenv("BRIGHTDATA_API_KEY"),
        brightdata_serp_url=os.getenv("BRIGHTDATA_SERP_URL"),
        brightdata_serp_zone=os.getenv("BRIGHTDATA_SERP_ZONE"),
        brightdata_scraper_url=os.getenv("BRIGHTDATA_SCRAPER_URL"),
        brightdata_scraper_zone=os.getenv("BRIGHTDATA_SCRAPER_ZONE"),
        request_timeout_seconds=float(os.getenv("REQUEST_TIMEOUT_SECONDS", "12")),
        max_retries=int(os.getenv("MAX_RETRIES", "1")),
        groq_model=groq_model,
        search_cache_ttl_seconds=float(os.getenv("SEARCH_CACHE_TTL_SECONDS", "900")),
    )
