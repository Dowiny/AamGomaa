"""Groq Llama 3 client — fallback when Gemini fails or is rate-limited."""

from __future__ import annotations
import logging
from typing import Optional

from ..config import get_settings

log = logging.getLogger("keheilan.insights.groq")

DEFAULT_MODEL = "llama-3.1-8b-instant"


def is_available() -> bool:
    return get_settings().groq_configured


def generate(prompt: str, *, model: str = DEFAULT_MODEL,
             temperature: float = 0.4, max_tokens: int = 1024) -> Optional[str]:
    settings = get_settings()
    if not settings.groq_configured:
        return None
    try:
        from groq import Groq
    except ImportError:
        log.warning("groq SDK not installed; skipping Groq")
        return None

    try:
        client = Groq(api_key=settings.groq_api_key)
        response = client.chat.completions.create(
            model=model,
            messages=[{"role": "user", "content": prompt}],
            temperature=temperature,
            max_tokens=max_tokens,
        )
        if not response.choices:
            return None
        return response.choices[0].message.content.strip()
    except Exception as e:
        log.warning("Groq call failed: %s", e)
        return None
