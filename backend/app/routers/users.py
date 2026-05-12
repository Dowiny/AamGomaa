"""Users router — minimal dev-mode persona switcher."""

from __future__ import annotations
from typing import Optional

from fastapi import APIRouter, Depends, Query

from .. import schemas
from ..data_store import get_store
from ..deps import get_current_user_id

router = APIRouter(prefix="/users", tags=["users"])


@router.get("/me", response_model=schemas.UserBrief)
def me(user_id: str = Depends(get_current_user_id)):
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
    return {
        "id": user.get("id") or user.get("user_id"),
        "full_name": user.get("full_name", ""),
        "email": user.get("email", ""),
        "role": user.get("role", "investor"),
        "kyc_status": user.get("kyc_status", "verified"),
        "governorate": user.get("governorate"),
        "investor_classification": user.get("investor_classification"),
        "avatar_url": user.get("avatar_url"),
    }


@router.get("", response_model=list[schemas.UserBrief])
def list_users(role: Optional[str] = Query(default=None)):
    store = get_store()
    rows = store.list_users(role=role)
    return [{
        "id": r.get("id") or r.get("user_id"),
        "full_name": r.get("full_name", ""),
        "email": r.get("email", ""),
        "role": r.get("role", "investor"),
        "kyc_status": r.get("kyc_status", "verified"),
        "governorate": r.get("governorate"),
        "investor_classification": r.get("investor_classification"),
    } for r in rows]
