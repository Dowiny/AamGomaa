"""Google Gemini 1.5 Flash client (free tier: 15 req/min, 1M tokens/min)."""

from __future__ import annotations
import logging
from typing import Optional

from ..config import get_settings

log = logging.getLogger("keheilan.insights.gemini")

DEFAULT_MODEL = "gemini-1.5-flash"


def is_available() -> bool:
    return get_settings().gemini_configured


def generate(prompt: str, *, model: str = DEFAULT_MODEL,
             temperature: float = 0.4, max_output_tokens: int = 1024) -> Optional[str]:
    settings = get_settings()
    if not settings.gemini_configured:
        return None
    try:
        import google.generativeai as genai
    except ImportError:
        log.warning("google-generativeai not installed; skipping Gemini")
        return None

    genai.configure(api_key=settings.gemini_api_key)
    try:
        gm = genai.GenerativeModel(model)
        response = gm.generate_content(
            prompt,
            generation_config={
                "temperature": temperature,
                "max_output_tokens": max_output_tokens,
            },
        )
        if not response or not getattr(response, "text", None):
            log.warning("Gemini returned empty response")
            return None
        return response.text.strip()
    except Exception as e:
        log.warning("Gemini call failed: %s", e)
        return None
