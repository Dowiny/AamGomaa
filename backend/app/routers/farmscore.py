"""FarmScore router — score, retrieve, online update."""

from __future__ import annotations
from datetime import datetime, timezone

from fastapi import APIRouter, Body, HTTPException
from pydantic import BaseModel

from .. import schemas
from ..data_store import get_store
from ..farmscore.scorer import (
    get_governorate_stats,
    get_model,
    online_update,
    score_listing,
)

router = APIRouter(prefix="/score", tags=["farmscore"])


class FullScoreRequest(BaseModel):
    listing_id: str
    feature_overrides: dict[str, float] | None = None


@router.post("/preliminary", response_model=schemas.FarmScore)
def score_preliminary(req: schemas.ScoreRequest):
    """Score from declared listing-form data only — used in the listing wizard preview."""
    result = score_listing(
        features=req.feature_vector.model_dump(),
        governorate=req.governorate,
        listing={
            "id": req.listing_id,
            "primary_crop": req.primary_crop,
            "current_annual_lease_egp": req.annual_lease_egp,
            "total_valuation_egp": req.total_valuation_egp,
            "investment_models": req.investment_models,
        },
        preliminary=True,
    )
    return result


@router.post("/full", response_model=schemas.FarmScore)
def score_full(req: FullScoreRequest):
    """Score a stored listing using its features + any uploaded documents."""
    store = get_store()
    listing = store.get_listing(req.listing_id)
    if not listing:
        raise HTTPException(404, f"Listing {req.listing_id} not found")

    base_features = listing.get("feature_vector") or {}
    if not base_features:
        raise HTTPException(400, "Listing has no feature_vector — preliminary scoring required first")
    if req.feature_overrides:
        base_features = {**base_features, **req.feature_overrides}

    documents = store.list_documents_for_listing(req.listing_id)
    uploaded_types = {d.get("document_type") for d in documents}
    total = len(schemas.REQUIRED_DOC_TYPES) * 2 + len(schemas.OPTIONAL_DOC_TYPES)
    got = (
        sum(2 for t in schemas.REQUIRED_DOC_TYPES if t in uploaded_types)
        + sum(1 for t in schemas.OPTIONAL_DOC_TYPES if t in uploaded_types)
    )
    real_completeness = round(100.0 * got / max(1, total), 1)
    base_features = {**base_features, "x10_doc_completeness_pct": real_completeness}

    result = score_listing(
        features=base_features,
        governorate=listing.get("governorate", "Beheira"),
        listing=listing,
        preliminary=False,
    )

    persisted = {
        "listing_id": req.listing_id,
        "composite_score": result["composite_score"],
        "score_std_dev": result["score_std_dev"],
        "sub_score_soil": result["sub_scores"]["soil"],
        "sub_score_yield": result["sub_scores"]["yield"],
        "sub_score_water": result["sub_scores"]["water"],
        "sub_score_legal": result["sub_scores"]["legal"],
        "sub_score_climate": result["sub_scores"]["climate"],
        "sub_score_operational": result["sub_scores"]["operational"],
        "document_completeness_pct": result["document_completeness_pct"],
        "risk_band": result["risk_band"],
        "projected_yield_low": result["projected_yield_low"],
        "projected_yield_high": result["projected_yield_high"],
        "projected_appreciation_low": result["projected_appreciation_low"],
        "projected_appreciation_high": result["projected_appreciation_high"],
        "blended_irr_low": result["blended_irr_low"],
        "blended_irr_high": result["blended_irr_high"],
        "feature_vector_json": result["feature_vector"],
        "model_version": result["model_version"],
        "scored_at": result["scored_at"],
    }
    store.upsert_farmscore(persisted)
    return result


@router.get("/{listing_id}", response_model=schemas.FarmScore | None)
def get_score(listing_id: str):
    store = get_store()
    row = store.get_farmscore(listing_id)
    if not row:
        return None
    from .listings import _normalize_farmscore  # avoid circular
    return _normalize_farmscore(row)


class OnlineUpdateRequest(BaseModel):
    feature_vector: schemas.FeatureVector
    observed_composite_score: float


@router.post("/update")
def post_update(req: OnlineUpdateRequest):
    """Incorporate an observed outcome into the BLR posterior."""
    online_update(req.feature_vector.model_dump(), req.observed_composite_score)
    model = get_model()
    return {
        "ok": True,
        "model_version": model.state.version,
        "n_samples": model.state.n_samples,
        "updated_at": datetime.now(timezone.utc).isoformat(),
    }


@router.get("/model/info")
def model_info():
    model = get_model()
    return {
        "version": model.state.version,
        "n_samples": model.state.n_samples,
        "feature_dim": model.state.d,
        "alpha_prior_precision": model.state.alpha,
        "beta_noise_precision": model.state.beta,
        "governorates_known": list(get_governorate_stats().keys()),
    }
