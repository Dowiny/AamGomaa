"""Listings router — CRUD + completeness + full detail endpoint."""

from __future__ import annotations
from datetime import datetime, timedelta, timezone
from typing import Optional
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, Query

from .. import schemas
from ..data_store import get_store
from ..deps import get_current_user_id

router = APIRouter(prefix="/listings", tags=["listings"])


@router.get("", response_model=list[schemas.Listing])
def list_listings(
    status: Optional[str] = Query(default=None),
    governorate: Optional[str] = None,
    primary_crop: Optional[str] = None,
):
    store = get_store()
    rows = store.list_listings(status=status, governorate=governorate, crop=primary_crop)
    return [_normalize_listing(r) for r in rows]


@router.get("/{listing_id}", response_model=schemas.ListingDetail)
def get_listing(listing_id: str):
    store = get_store()
    listing = store.get_listing(listing_id)
    if not listing:
        raise HTTPException(404, f"Listing {listing_id} not found")

    farmscore = store.get_farmscore(listing_id)
    documents = store.list_documents_for_listing(listing_id)

    if farmscore:
        farmscore = _normalize_farmscore(farmscore)
    else:
        farmscore = None

    insights = None
    cached_insights = store.get_insights_for_listing(listing_id)
    if cached_insights:
        insights = _build_insights_bundle(listing_id, cached_insights)

    docs = [_normalize_document(d) for d in documents]

    return {
        "listing": _normalize_listing(listing),
        "farmscore": farmscore,
        "insights": insights,
        "documents": docs,
    }


@router.post("", response_model=schemas.Listing, status_code=201)
def create_listing(body: schemas.ListingBase, user_id: str = Depends(get_current_user_id)):
    """Create listing draft — stores feature vectors for downstream FarmScore."""
    store = get_store()
    payload = body.model_dump(exclude_none=False)
    fv = payload.pop("feature_vector", None)
    listing_row = {k: v for k, v in payload.items() if k != "feature_vector"}
    if fv is not None:
        listing_row["feature_vector"] = fv

    listing_row["listing_status"] = "draft"
    listing_row["raised_so_far_egp"] = 0
    listing_row.setdefault("secondary_crops", [])
    listing_row.setdefault("gallery_image_urls", [])
    deadline = listing_row.get("funding_deadline")
    if not deadline:
        listing_row["funding_deadline"] = (datetime.now(timezone.utc) + timedelta(days=90)).isoformat()

    owner = store.get_user(user_id)
    if owner and owner.get("role") == "landowner":
        listing_row["landowner_id"] = owner.get("user_id") or owner.get("id") or user_id

    if not listing_row.get("id"):
        listing_row["id"] = str(uuid4())

    saved = store.upsert_listing(listing_row)
    return _normalize_listing(saved)


@router.put("/{listing_id}", response_model=schemas.Listing)
def update_listing(listing_id: str, body: schemas.ListingBase):
    store = get_store()
    existing = store.get_listing(listing_id)
    if not existing:
        raise HTTPException(404, "Listing not found")
    payload = {**existing, **body.model_dump()}
    payload["id"] = listing_id
    saved = store.upsert_listing(payload)
    return _normalize_listing(saved)


@router.post("/{listing_id}/publish", response_model=schemas.Listing)
def publish_listing(listing_id: str):
    """Mark listing active (after admin verification + required docs uploaded)."""
    store = get_store()
    listing = store.get_listing(listing_id)
    if not listing:
        raise HTTPException(404, "Listing not found")

    documents = store.list_documents_for_listing(listing_id)
    uploaded = {d.get("document_type") for d in documents}
    missing = [t for t in schemas.REQUIRED_DOC_TYPES if t not in uploaded]
    if missing:
        raise HTTPException(
            400,
            f"Cannot publish: {len(missing)} required documents missing: {missing}",
        )

    listing["listing_status"] = "active"
    saved = store.upsert_listing(listing)
    return _normalize_listing(saved)


@router.get("/{listing_id}/completeness", response_model=schemas.CompletenessInfo)
def get_completeness(listing_id: str):
    store = get_store()
    if not store.get_listing(listing_id):
        raise HTTPException(404, "Listing not found")
    documents = store.list_documents_for_listing(listing_id)
    uploaded_types = {d.get("document_type") for d in documents}

    uploaded_required = [t for t in schemas.REQUIRED_DOC_TYPES if t in uploaded_types]
    uploaded_optional = [t for t in schemas.OPTIONAL_DOC_TYPES if t in uploaded_types]
    missing_required = [t for t in schemas.REQUIRED_DOC_TYPES if t not in uploaded_types]
    missing_optional = [t for t in schemas.OPTIONAL_DOC_TYPES if t not in uploaded_types]

    total = len(schemas.REQUIRED_DOC_TYPES) * 2 + len(schemas.OPTIONAL_DOC_TYPES)
    got = len(uploaded_required) * 2 + len(uploaded_optional)
    pct = round(100.0 * got / max(1, total), 1)

    return {
        "listing_id": listing_id,
        "completeness_pct": pct,
        "uploaded_required": uploaded_required,
        "uploaded_optional": uploaded_optional,
        "missing_required": missing_required,
        "missing_optional": missing_optional,
    }


# ─── Normalizers ──────────────────────────────────────────────────────────────

def _normalize_listing(row: dict) -> dict:
    out = dict(row)
    fvj = out.get("feature_vector_json")
    if fvj is not None and out.get("feature_vector") is None:
        out["feature_vector"] = fvj

    # Don't leak DB-exclusive column shape if feature_vector alias exists
    if "feature_vector_json" in out and "feature_vector" in out:
        out.pop("feature_vector_json", None)

    if "investment_models" not in out or not out.get("investment_models"):
        out["investment_models"] = ["fractional_land"]
    if isinstance(out.get("investment_models"), str):
        out["investment_models"] = [out["investment_models"]]
    out.setdefault("secondary_crops", [])
    out.setdefault("gallery_image_urls", [])
    out.setdefault("raised_so_far_egp", 0)
    return out


def _normalize_farmscore(row: dict) -> dict:
    if "sub_scores" in row:
        return row
    return {
        "listing_id": row.get("listing_id"),
        "composite_score": row.get("composite_score"),
        "score_std_dev": row.get("score_std_dev"),
        "sub_scores": {
            "soil": row.get("sub_score_soil"),
            "yield": row.get("sub_score_yield"),
            "water": row.get("sub_score_water"),
            "legal": row.get("sub_score_legal"),
            "climate": row.get("sub_score_climate"),
            "operational": row.get("sub_score_operational"),
        },
        "document_completeness_pct": row.get("document_completeness_pct"),
        "risk_band": row.get("risk_band"),
        "projected_yield_low": row.get("projected_yield_low"),
        "projected_yield_high": row.get("projected_yield_high"),
        "projected_appreciation_low": row.get("projected_appreciation_low"),
        "projected_appreciation_high": row.get("projected_appreciation_high"),
        "blended_irr_low": row.get("blended_irr_low"),
        "blended_irr_high": row.get("blended_irr_high"),
        "feature_vector": row.get("feature_vector_json"),
        "model_version": row.get("model_version", "v0.1-mock"),
        "scored_at": row.get("scored_at"),
    }


def _normalize_document(d: dict) -> dict:
    return {
        "id": d.get("id"),
        "listing_id": d.get("listing_id"),
        "document_type": d.get("document_type"),
        "file_url": d.get("file_url") or "mock://",
        "file_size_bytes": d.get("file_size_bytes"),
        "mime_type": d.get("mime_type"),
        "upload_status": d.get("upload_status", "uploaded"),
        "flag_reason": d.get("flag_reason"),
        "uploaded_at": d.get("uploaded_at"),
        "processed_at": d.get("processed_at"),
        "ocr_excerpt": (d.get("ocr_text") or "")[:400] if d.get("ocr_text") else None,
    }


def _build_insights_bundle(listing_id: str, rows: list[dict]) -> dict:
    by_module = {r["module"]: r for r in rows}

    thesis_raw = (by_module.get("thesis") or {}).get("content_json")
    thesis_text = None
    if isinstance(thesis_raw, str):
        thesis_text = thesis_raw.strip() or None
    elif isinstance(thesis_raw, dict):
        thesis_text = (thesis_raw.get("text") or "").strip() or None

    red_flags_obj = (by_module.get("red_flags") or {}).get("content_json") or {}
    if isinstance(red_flags_obj, list):
        red_flags_obj = {"flags": red_flags_obj}

    comparables_raw = (by_module.get("comparables") or {}).get("content_json")
    compar_text = None
    if isinstance(comparables_raw, str):
        compar_text = comparables_raw.strip() or None
    elif isinstance(comparables_raw, dict):
        compar_text = (comparables_raw.get("text") or "").strip() or None

    recs_obj = (by_module.get("recommendations") or {}).get("content_json") or {}
    latest = max((r.get("generated_at") for r in rows if r.get("generated_at")), default=None)
    return {
        "listing_id": listing_id,
        "thesis": thesis_text,
        "red_flags": red_flags_obj.get("flags", []) if isinstance(red_flags_obj, dict) else [],
        "comparables": compar_text,
        "recommendations": recs_obj.get("recommendations", []) if isinstance(recs_obj, dict) else [],
        "generated_at": latest,
    }
