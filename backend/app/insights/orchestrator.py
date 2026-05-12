"""
AI Insights orchestrator.

Manages the four modules (Thesis, Red Flags, Comparables, Recommendations)
with provider fallback (Gemini → Groq → deterministic stub) and lightweight
caching on (listing_id, doc_hash).
"""

from __future__ import annotations
import hashlib
import json
import logging
import re
from datetime import datetime, timezone
from typing import Any, Optional

from ..config import get_settings
from ..data_store import get_store
from . import gemini_client, groq_client
from . import prompts

log = logging.getLogger("keheilan.insights")


# ─── Provider abstraction ─────────────────────────────────────────────────────

def _call_llm(prompt: str, *, prefer_json: bool = False) -> tuple[str, str, str]:
    """
    Returns (text, provider, model). Tries Gemini first, falls back to Groq.
    If both unavailable, returns a placeholder string.
    """
    if gemini_client.is_available():
        text = gemini_client.generate(prompt)
        if text:
            return text, "gemini", gemini_client.DEFAULT_MODEL

    if groq_client.is_available():
        text = groq_client.generate(prompt)
        if text:
            return text, "groq", groq_client.DEFAULT_MODEL

    log.warning("No LLM available — returning deterministic stub")
    return "", "stub", "none"


# ─── Helpers ──────────────────────────────────────────────────────────────────

_JSON_FENCE = re.compile(r"```(?:json)?\s*([\s\S]*?)\s*```", re.IGNORECASE)


def _extract_json(text: str) -> Optional[Any]:
    """Robust JSON extraction — handles markdown fences and trailing prose."""
    if not text:
        return None
    fence_match = _JSON_FENCE.search(text)
    candidate = fence_match.group(1) if fence_match else text
    candidate = candidate.strip()
    starts = [candidate.find("["), candidate.find("{")]
    starts = [s for s in starts if s >= 0]
    if not starts:
        return None
    start = min(starts)
    for end in range(len(candidate), start, -1):
        chunk = candidate[start:end]
        try:
            return json.loads(chunk)
        except Exception:
            continue
    return None


def _doc_hash(documents: list[dict]) -> str:
    """Stable hash of the set of doc ids + their statuses (drives cache invalidation)."""
    if not documents:
        return "no_docs"
    sig = sorted(
        f"{d.get('id')}:{d.get('upload_status')}:{d.get('doc_hash') or ''}"
        for d in documents
    )
    return hashlib.sha256("|".join(sig).encode()).hexdigest()[:16]


def _gather_doc_extracts(documents: list[dict], *, max_chars: int = 8000) -> str:
    chunks = []
    for d in documents:
        text = (d.get("ocr_text") or "").strip()
        if not text:
            continue
        chunks.append(f"### {d.get('document_type')}\n{text}\n")
    joined = "\n".join(chunks)
    return joined if len(joined) <= max_chars else joined[: max_chars - 80] + " [...truncated]"


def _find_comparables(target: dict, all_listings: list[dict], k: int = 3) -> list[dict]:
    """Same governorate first, then same crop. Up to k comps."""
    target_id = target.get("id")
    gov = target.get("governorate")
    crop = target.get("primary_crop")
    same_gov = [r for r in all_listings if r.get("governorate") == gov and r.get("id") != target_id]
    same_crop = [r for r in all_listings if r.get("primary_crop") == crop and r.get("id") != target_id]
    seen = set()
    out = []
    for r in same_gov + same_crop:
        if r.get("id") in seen:
            continue
        seen.add(r.get("id"))
        out.append({
            "name": r.get("name"),
            "governorate": r.get("governorate"),
            "primary_crop": r.get("primary_crop"),
            "land_size_feddan": r.get("land_size_feddan"),
            "asking_price_egp_per_feddan": r.get("asking_price_egp_per_feddan"),
        })
        if len(out) >= k:
            break
    return out


# ─── Module generators ────────────────────────────────────────────────────────

def _stub_thesis(listing: dict, farmscore: dict) -> str:
    crop = listing.get("primary_crop", "agricultural")
    gov = listing.get("governorate", "Egyptian")
    score = farmscore.get("composite_score")
    band = farmscore.get("risk_band")
    size = listing.get("land_size_feddan")
    return (
        f"This {size:.0f}-feddan {crop} operation in {gov} carries a FarmScore of {score:.0f} "
        f"({band}-risk band). Strengths include established operations and documented water access; "
        f"investors should review the title-search and yield-history documents before committing. "
        f"Suits diversified investors seeking exposure to Egyptian agricultural appreciation alongside cash yield."
    )


def _stub_red_flags(farmscore: dict, completeness: float) -> list[dict]:
    flags = []
    sub = farmscore.get("sub_scores") or {}
    if completeness < 60:
        flags.append({"flag": "Low document completeness",
                      "severity": "medium",
                      "detail": f"Only {completeness:.0f}% of recommended documents uploaded."})
    if sub.get("water", 100) < 50:
        flags.append({"flag": "Weak water access score",
                      "severity": "high",
                      "detail": f"Water sub-score {sub.get('water')} indicates limited or unreliable irrigation."})
    if sub.get("legal", 100) < 60:
        flags.append({"flag": "Legal documentation gaps",
                      "severity": "high",
                      "detail": "Title, tax, or survey documents incomplete or unverified."})
    return flags


def _stub_comparables_text(comps: list[dict]) -> str:
    if not comps:
        return "No directly comparable listings in this governorate/crop combination yet."
    n = len(comps)
    avg_price = sum((c.get("asking_price_egp_per_feddan") or 0) for c in comps) / max(1, n)
    return (
        f"Compared with {n} peer listings in the same region/crop, this parcel's asking price per feddan "
        f"is roughly in line with the local average of EGP {avg_price:,.0f}. FarmScore trends and yield "
        f"history will refine this assessment as more comps come online."
    )


def _stub_recommendations(missing: list[str]) -> list[dict]:
    recs = []
    if missing:
        recs.append({
            "recommendation": f"Upload the missing required documents: {', '.join(missing[:3])}",
            "impact": "Brings the listing to required-doc completeness and unlocks Active status.",
        })
    recs.append({
        "recommendation": "Add a recent soil-test lab result (O4) to boost Soil Fertility.",
        "impact": "Soil sub-score lift of 3–7 points; raises composite by ~1.5.",
    })
    recs.append({
        "recommendation": "Provide irrigation map + well logs (O2/O3) if water source is groundwater.",
        "impact": "Water sub-score lift of 5–10 points; meaningful for investor confidence.",
    })
    return recs


def generate_thesis(listing: dict, farmscore: dict, doc_extracts: str = "") -> dict:
    prompt = prompts.build_thesis_prompt(listing, farmscore, doc_extracts)
    text, provider, model = _call_llm(prompt)
    if not text:
        text = _stub_thesis(listing, farmscore)
        provider, model = "stub", "stub"
    return {
        "module": "thesis",
        "content_json": {"text": text.strip()},
        "llm_provider": provider,
        "llm_model": model,
        "prompt_version": prompts.PROMPT_VERSION,
    }


def generate_red_flags(listing: dict, farmscore: dict, doc_extracts: str = "",
                       completeness_pct: float = 0.0) -> dict:
    prompt = prompts.build_red_flags_prompt(listing, farmscore, doc_extracts)
    text, provider, model = _call_llm(prompt, prefer_json=True)
    parsed = _extract_json(text) if text else None
    if not isinstance(parsed, list):
        parsed = _stub_red_flags(farmscore, completeness_pct)
        provider, model = "stub", "stub"
    cleaned = []
    for item in parsed:
        if not isinstance(item, dict):
            continue
        sev = (item.get("severity") or "medium").lower()
        if sev not in {"low", "medium", "high"}:
            sev = "medium"
        cleaned.append({
            "flag": str(item.get("flag", "")).strip()[:120],
            "severity": sev,
            "detail": str(item.get("detail", "")).strip()[:400],
        })
    return {
        "module": "red_flags",
        "content_json": {"flags": cleaned},
        "llm_provider": provider,
        "llm_model": model,
        "prompt_version": prompts.PROMPT_VERSION,
    }


def generate_comparables(listing: dict, farmscore: dict, all_listings: list[dict]) -> dict:
    comps = _find_comparables(listing, all_listings, k=3)
    prompt = prompts.build_comparables_prompt(listing, farmscore, comps)
    text, provider, model = _call_llm(prompt)
    if not text:
        text = _stub_comparables_text(comps)
        provider, model = "stub", "stub"
    return {
        "module": "comparables",
        "content_json": {"text": text.strip(), "comps": comps},
        "llm_provider": provider,
        "llm_model": model,
        "prompt_version": prompts.PROMPT_VERSION,
    }


def generate_recommendations(listing: dict, farmscore: dict,
                             missing_docs: list[str], completeness_pct: float) -> dict:
    prompt = prompts.build_recommendations_prompt(listing, farmscore, missing_docs, completeness_pct)
    text, provider, model = _call_llm(prompt, prefer_json=True)
    parsed = _extract_json(text) if text else None
    if not isinstance(parsed, list):
        parsed = _stub_recommendations(missing_docs)
        provider, model = "stub", "stub"
    cleaned = []
    for item in parsed:
        if not isinstance(item, dict):
            continue
        cleaned.append({
            "recommendation": str(item.get("recommendation", "")).strip()[:300],
            "impact": str(item.get("impact", "")).strip()[:300],
        })
    return {
        "module": "recommendations",
        "content_json": {"recommendations": cleaned},
        "llm_provider": provider,
        "llm_model": model,
        "prompt_version": prompts.PROMPT_VERSION,
    }


# ─── Top-level orchestration ──────────────────────────────────────────────────

def generate_all(*, listing: dict, farmscore: dict,
                 documents: Optional[list[dict]] = None,
                 all_listings: Optional[list[dict]] = None,
                 force: bool = False) -> dict[str, Any]:
    """
    Generate all four modules for a listing.
    Uses doc_hash cache by default; pass force=True to bypass.
    """
    documents = documents or []
    all_listings = all_listings or []
    store = get_store()

    h = _doc_hash(documents)
    existing = {r["module"]: r for r in store.get_insights_for_listing(listing["id"])} if not force else {}

    doc_extracts = _gather_doc_extracts(documents)
    completeness_pct = farmscore.get("document_completeness_pct") or 0.0

    from .. import schemas
    uploaded_types = {d.get("document_type") for d in documents}
    missing_required = [t for t in schemas.REQUIRED_DOC_TYPES if t not in uploaded_types]

    results: dict[str, Any] = {"listing_id": listing["id"]}
    for module_name, generator in [
        ("thesis", lambda: generate_thesis(listing, farmscore, doc_extracts)),
        ("red_flags", lambda: generate_red_flags(listing, farmscore, doc_extracts, completeness_pct)),
        ("comparables", lambda: generate_comparables(listing, farmscore, all_listings)),
        ("recommendations", lambda: generate_recommendations(listing, farmscore, missing_required, completeness_pct)),
    ]:
        cached = existing.get(module_name)
        if cached and cached.get("doc_hash") == h and not force:
            payload = cached
        else:
            payload = generator()
            payload.update({
                "listing_id": listing["id"],
                "doc_hash": h,
                "generated_at": datetime.now(timezone.utc).isoformat(),
            })
            store.upsert_insight(payload)
        results[module_name] = payload["content_json"]

    return {
        "listing_id": listing["id"],
        "thesis": results.get("thesis", {}).get("text"),
        "red_flags": results.get("red_flags", {}).get("flags", []),
        "comparables": results.get("comparables", {}).get("text"),
        "comparables_listings": results.get("comparables", {}).get("comps", []),
        "recommendations": results.get("recommendations", {}).get("recommendations", []),
        "generated_at": datetime.now(timezone.utc).isoformat(),
    }
