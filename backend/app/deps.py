"""FastAPI dependencies (current user, store, settings)."""

from __future__ import annotations
from typing import Optional

from fastapi import Header, Depends

from .config import Settings, get_settings
from .data_store import get_store


def get_current_user_id(
    x_user_id: Optional[str] = Header(default=None, alias="X-User-Id"),
    settings: Settings = None,
) -> str:
    """
    Dev-only authentication: the frontend persona switcher sends an X-User-Id header
    identifying which mock user is currently 'logged in'. When real Supabase Auth is
    wired in, replace this with a JWT verifier.
    """
    settings = settings or get_settings()
    if x_user_id:
        return x_user_id
    return settings.dev_default_user_id


def get_current_user(user_id: str = Depends(get_current_user_id)) -> dict:
    store = get_store()
    user = store.get_user(user_id)
    if not user:
        return {
            "id": user_id,
            "full_name": "Demo User",
            "email": "demo@example.com",
            "role": "investor",
            "kyc_status": "verified",
        }
    return user
