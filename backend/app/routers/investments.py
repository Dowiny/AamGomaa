"""Investments router — commit investment, list portfolio."""

from __future__ import annotations
from datetime import datetime, timezone
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException

from .. import schemas
from ..data_store import get_store
from ..deps import get_current_user_id

router = APIRouter(prefix="/investments", tags=["investments"])


@router.get("", response_model=list[schemas.Investment])
def list_investments(user_id: str = Depends(get_current_user_id), listing_id: str | None = None):
    store = get_store()
    rows = store.list_investments(investor_id=None if listing_id else user_id, listing_id=listing_id)
    return [_normalize(r) for r in rows]


@router.post("", response_model=schemas.Investment, status_code=201)
def create_investment(body: schemas.InvestmentRequest, user_id: str = Depends(get_current_user_id)):
    store = get_store()
    listing = store.get_listing(body.listing_id)
    if not listing:
        raise HTTPException(404, "Listing not found")
    if listing.get("listing_status") != "active":
        raise HTTPException(400, f"Listing not active (status={listing.get('listing_status')})")
    if body.investment_model not in (listing.get("investment_models") or []):
        raise HTTPException(400, f"Listing does not offer model '{body.investment_model}'")
    if body.amount_egp < (listing.get("min_investment_egp") or 0):
        raise HTTPException(400, f"Below minimum investment ({listing.get('min_investment_egp')} EGP)")

    target_raise = float(listing.get("target_raise_egp") or 0)
    raised = float(listing.get("raised_so_far_egp") or 0)
    if target_raise > 0 and raised + body.amount_egp > target_raise * 1.05:
        raise HTTPException(400, "Would exceed target raise (with 5% headroom)")

    units = body.amount_egp / max(1.0, listing.get("min_investment_egp") or 1.0)
    ownership_pct = body.amount_egp / max(1.0, listing.get("total_valuation_egp") or body.amount_egp) * 100.0

    record = {
        "id": str(uuid4()),
        "investor_id": user_id,
        "listing_id": body.listing_id,
        "amount_egp": float(body.amount_egp),
        "units": round(units, 4),
        "ownership_pct": round(ownership_pct, 4),
        "investment_model": body.investment_model,
        "status": "committed",
        "created_at": datetime.now(timezone.utc).isoformat(),
        "committed_at": datetime.now(timezone.utc).isoformat(),
    }
    return _normalize(store.create_investment(record))


@router.get("/distributions", response_model=list[schemas.Distribution])
def list_distributions(user_id: str = Depends(get_current_user_id)):
    store = get_store()
    rows = store.list_distributions(investor_id=user_id)
    return [{
        "id": r.get("id"),
        "listing_id": r.get("listing_id"),
        "investor_id": r.get("investor_id"),
        "amount_egp": float(r.get("amount_egp") or 0),
        "distribution_type": r.get("distribution_type", "yield"),
        "period": r.get("period"),
        "paid_at": r.get("paid_at"),
    } for r in rows]


def _normalize(r: dict) -> dict:
    return {
        "id": r.get("id"),
        "investor_id": r.get("investor_id"),
        "listing_id": r.get("listing_id"),
        "amount_egp": float(r.get("amount_egp") or 0),
        "units": float(r.get("units") or 0),
        "ownership_pct": float(r.get("ownership_pct") or 0),
        "investment_model": r.get("investment_model", "fractional_land"),
        "status": r.get("status", "pending"),
        "created_at": r.get("created_at"),
        "committed_at": r.get("committed_at"),
    }
