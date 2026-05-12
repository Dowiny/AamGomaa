"""Application settings (env-driven, validated)."""

from __future__ import annotations
from functools import lru_cache
from pathlib import Path
from typing import Literal

from pydantic_settings import BaseSettings, SettingsConfigDict

ROOT = Path(__file__).resolve().parent.parent


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=[str(ROOT.parent / ".env"), str(ROOT / ".env")],
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    # App
    app_env: Literal["development", "production", "test"] = "development"
    app_port: int = 8000
    app_log_level: Literal["debug", "info", "warning", "error"] = "info"

    # Supabase (frontend uses VITE_ prefix; backend uses unprefixed + service role)
    supabase_url: str = ""
    supabase_anon_key: str = ""
    supabase_service_role_key: str = ""

    # LLMs
    gemini_api_key: str = ""
    groq_api_key: str = ""

    # OCR
    ocr_languages: str = "en,ar"
    ocr_model_cache_dir: str = "./backend/.easyocr_models"

    # Dev
    dev_default_user_id: str = "00000000-0000-0000-0000-000000000001"

    # Computed paths
    data_dir: Path = ROOT / "data"

    @property
    def supabase_configured(self) -> bool:
        return (
            bool(self.supabase_url)
            and not self.supabase_url.startswith("https://your-")
            and bool(self.supabase_service_role_key)
            and not self.supabase_service_role_key.startswith("your-")
        )

    @property
    def gemini_configured(self) -> bool:
        return bool(self.gemini_api_key) and not self.gemini_api_key.startswith("your_")

    @property
    def groq_configured(self) -> bool:
        return bool(self.groq_api_key) and not self.groq_api_key.startswith("your_")

    @property
    def ocr_lang_list(self) -> list[str]:
        return [s.strip() for s in self.ocr_languages.split(",") if s.strip()]


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    return Settings()
