"""AI Insights router — generate, retrieve."""

from __future__ import annotations
from fastapi import APIRouter, HTTPException, Query

from .. import schemas
from ..data_store import get_store
from ..insights import orchestrator

router = APIRouter(prefix="/insights", tags=["insights"])


@router.post("/{listing_id}/generate", response_model=schemas.InsightsBundle)
def generate_insights(listing_id: str, force: bool = Query(default=False)):
    """Regenerate all four insight modules for a listing."""
    store = get_store()
    listing = store.get_listing(listing_id)
    if not listing:
        raise HTTPException(404, "Listing not found")

    farmscore = store.get_farmscore(listing_id)
    if not farmscore:
        raise HTTPException(400, "FarmScore must be computed before generating insights")

    from .listings import _normalize_farmscore
    farmscore = _normalize_farmscore(farmscore)

    documents = store.list_documents_for_listing(listing_id)
    all_listings = store.list_listings()

    bundle = orchestrator.generate_all(
        listing=listing,
        farmscore=farmscore,
        documents=documents,
        all_listings=all_listings,
        force=force,
    )
    return bundle


@router.get("/{listing_id}", response_model=schemas.InsightsBundle)
def get_insights(listing_id: str):
    store = get_store()
    rows = store.get_insights_for_listing(listing_id)
    if not rows:
        raise HTTPException(404, "No insights cached for this listing; POST /insights/{id}/generate first")
    from .listings import _build_insights_bundle
    return _build_insights_bundle(listing_id, rows)
