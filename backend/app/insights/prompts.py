"""
Prompt templates for the four AI Insights modules.

Module A — Thesis           (text, 3-5 sentences)
Module B — Red Flags        (JSON array of {flag, severity, detail})
Module C — Comparables      (text, 2-3 sentences)
Module D — Recommendations  (JSON array of {recommendation, impact})

Each template is designed for both Gemini 1.5 Flash and Groq Llama 3 (Llama prefers
strict JSON instructions; Gemini handles either). We always ask for JSON-only
output for modules B and D and parse with retries.
"""

from __future__ import annotations
import json
from typing import Any

PROMPT_VERSION = "v0.1"


def _truncate(text: str, max_chars: int) -> str:
    if not text:
        return ""
    return text if len(text) <= max_chars else text[: max_chars - 80] + " [...truncated]"


def _listing_summary(listing: dict[str, Any]) -> dict[str, Any]:
    """Pick the fields most relevant to AI reasoning."""
    return {
        "name": listing.get("name"),
        "governorate": listing.get("governorate"),
        "primary_crop": listing.get("primary_crop"),
        "secondary_crops": listing.get("secondary_crops"),
        "land_size_feddan": listing.get("land_size_feddan"),
        "years_operating": listing.get("years_operating"),
        "asking_price_egp_per_feddan": listing.get("asking_price_egp_per_feddan"),
        "total_valuation_egp": listing.get("total_valuation_egp"),
        "current_annual_lease_egp": listing.get("current_annual_lease_egp"),
        "investment_models": listing.get("investment_models"),
        "min_investment_egp": listing.get("min_investment_egp"),
        "target_raise_egp": listing.get("target_raise_egp"),
        "raised_so_far_egp": listing.get("raised_so_far_egp"),
        "current_use_status": listing.get("current_use_status"),
    }


def _farmscore_summary(score: dict[str, Any]) -> dict[str, Any]:
    return {
        "composite_score": score.get("composite_score"),
        "score_std_dev": score.get("score_std_dev"),
        "risk_band": score.get("risk_band"),
        "sub_scores": score.get("sub_scores") or {
            "soil": score.get("sub_score_soil"),
            "yield": score.get("sub_score_yield"),
            "water": score.get("sub_score_water"),
            "legal": score.get("sub_score_legal"),
            "climate": score.get("sub_score_climate"),
            "operational": score.get("sub_score_operational"),
        },
        "projected_yield_low": score.get("projected_yield_low"),
        "projected_yield_high": score.get("projected_yield_high"),
        "projected_appreciation_low": score.get("projected_appreciation_low"),
        "projected_appreciation_high": score.get("projected_appreciation_high"),
        "document_completeness_pct": score.get("document_completeness_pct"),
    }


# ─── Module A — Investment Thesis ─────────────────────────────────────────────

def build_thesis_prompt(listing: dict, farmscore: dict, doc_extracts: str = "") -> str:
    return f"""You are an agricultural investment analyst specializing in Egyptian farmland.
Given the following land listing data and document extracts, write a concise
investment thesis (3-5 sentences) covering: the land's primary strengths,
key risk factors, and what type of investor this suits best.

[LISTING DATA]
{json.dumps(_listing_summary(listing), indent=2)}

[FARMSCORE]
{json.dumps(_farmscore_summary(farmscore), indent=2)}

[DOCUMENT EXTRACTS]
{_truncate(doc_extracts, 8000)}

Output ONLY the thesis paragraph. No headers. No markdown. No preamble."""


# ─── Module B — Red Flag Alerts ───────────────────────────────────────────────

def build_red_flags_prompt(listing: dict, farmscore: dict, doc_extracts: str = "") -> str:
    return f"""You are a risk analyst reviewing an Egyptian farmland investment listing.
Identify any red flags in the following data. Red flags include: title
disputes, outstanding tax liens, environmental contamination indicators,
yield decline trends, water access uncertainty, unusual lease terms,
boundary disputes, OR scoring anomalies (very low sub-scores relative to others).

Output a JSON array. Each item:
  {{"flag": "<short label>", "severity": "low" | "medium" | "high", "detail": "<1-2 sentence explanation>"}}

If there are no material red flags, return an empty array [].

Output ONLY valid JSON. No preamble. No markdown fences.

[LISTING DATA]
{json.dumps(_listing_summary(listing), indent=2)}

[FARMSCORE]
{json.dumps(_farmscore_summary(farmscore), indent=2)}

[DOCUMENT EXTRACTS]
{_truncate(doc_extracts, 8000)}"""


# ─── Module C — Comparables ──────────────────────────────────────────────────

def build_comparables_prompt(listing: dict, farmscore: dict, comps: list[dict]) -> str:
    return f"""You are a farmland analyst. Compare the following Egyptian farmland listing to its
comparables (same governorate or same primary crop). Summarize in 2-3 sentences
whether this listing is fairly priced, above-average, or below-average relative
to its peers on: FarmScore, asking price per feddan, and yield history.

[TARGET LISTING]
{json.dumps({**_listing_summary(listing), "farmscore": farmscore.get("composite_score")}, indent=2)}

[COMPARABLE LISTINGS]
{json.dumps(comps, indent=2)}

Output ONLY the comparison paragraph. No headers. No markdown. No preamble."""


# ─── Module D — Landowner Recommendations ────────────────────────────────────

def build_recommendations_prompt(listing: dict, farmscore: dict,
                                 missing_docs: list[str],
                                 completeness_pct: float) -> str:
    weak_sub = None
    sub = farmscore.get("sub_scores") or {}
    if sub:
        weak_sub = min(sub.items(), key=lambda kv: kv[1] if kv[1] is not None else 100)

    return f"""You are advising an Egyptian landowner on how to make their farmland listing
more attractive to investors. Their current document completeness is {completeness_pct:.0f}%.

Missing documents: {missing_docs if missing_docs else "none"}.
Weakest FarmScore sub-score: {weak_sub[0] if weak_sub else "—"} at {weak_sub[1] if weak_sub else "—"}/100.

Give 3 specific, actionable recommendations. Each should:
  - tell the landowner exactly what to do
  - explain the expected score / investor-confidence impact

Output as a JSON array. Each item:
  {{"recommendation": "<one sentence action>", "impact": "<one sentence on expected uplift>"}}

Output ONLY valid JSON. No preamble. No markdown fences.

[LISTING DATA]
{json.dumps(_listing_summary(listing), indent=2)}

[FARMSCORE]
{json.dumps(_farmscore_summary(farmscore), indent=2)}"""
