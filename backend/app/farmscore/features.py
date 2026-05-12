"""Feature extraction + sub-score computation for FarmScore."""

from __future__ import annotations
import math
from typing import Any

import numpy as np

FEATURE_NAMES = [
    "x1_soil_grade",
    "x2_crop_productivity_idx",
    "x3_yield_consistency",
    "x4_avg_yield",
    "x5_water_source_type",
    "x6_irrigation_pct",
    "x7_legal_status",
    "x8_env_risk_flag",
    "x9_years_operation",
    "x10_doc_completeness_pct",
    "x11_aridity_index",
    "x12_distance_water_km",
    "x13_log_size",
    "x14_leased",
    "x15_crop_diversity",
]


def vector_to_array(features: dict[str, float]) -> np.ndarray:
    return np.array([float(features[name]) for name in FEATURE_NAMES], dtype=float)


def array_to_vector(arr: np.ndarray) -> dict[str, float]:
    return {name: float(arr[i]) for i, name in enumerate(FEATURE_NAMES)}


def compute_sub_scores(features: dict[str, float]) -> dict[str, float]:
    """
    Deterministic sub-score formula per Section 5.2 of the spec.
    Used to (a) seed BLR training labels, and (b) decompose the composite
    score back into the 6 sub-scores for the UI.
    """
    x1 = features["x1_soil_grade"]
    x2 = features["x2_crop_productivity_idx"]
    x3 = features["x3_yield_consistency"]
    x4 = features["x4_avg_yield"]
    x5 = features["x5_water_source_type"]
    x6 = features["x6_irrigation_pct"]
    x7 = features["x7_legal_status"]
    x8 = features["x8_env_risk_flag"]
    x9 = features["x9_years_operation"]
    x11 = features["x11_aridity_index"]
    x12 = features["x12_distance_water_km"]
    x15 = features["x15_crop_diversity"]

    sub_soil = float(np.clip(
        20 + 12 * (x1 - 1) + 5 * (x2 - 1) - 8 * x8,
        0, 100,
    ))
    sub_yield = float(np.clip(
        30 + 9 * x3 + 5 * math.log1p(max(0, x4)),
        0, 100,
    ))
    if x5 >= 1.8:
        sub_water_base = 65 + 0.25 * x6
    elif x5 >= 0.5:
        sub_water_base = 45 + 0.20 * x6
    else:
        sub_water_base = 25 + 0.10 * x6
    sub_water = float(np.clip(sub_water_base - 1.5 * x12, 0, 100))

    sub_legal = float(np.clip(x7 * 100, 0, 100))

    sub_climate = float(np.clip(
        60 + 250 * (x11 - 0.05) - 25 * x8,
        0, 100,
    ))
    sub_operational = float(np.clip(
        30 + min(50, x9 * 1.3) + 4 * x15,
        0, 100,
    ))
    return {
        "soil": round(sub_soil, 2),
        "yield": round(sub_yield, 2),
        "water": round(sub_water, 2),
        "legal": round(sub_legal, 2),
        "climate": round(sub_climate, 2),
        "operational": round(sub_operational, 2),
    }


SUB_SCORE_WEIGHTS = {
    "soil": 0.25,
    "yield": 0.25,
    "water": 0.20,
    "legal": 0.15,
    "climate": 0.10,
    "operational": 0.05,
}


def composite_from_subscores(sub: dict[str, float]) -> float:
    return float(sum(sub[k] * w for k, w in SUB_SCORE_WEIGHTS.items()))


def risk_band(composite: float) -> str:
    if composite >= 80:
        return "low"
    if composite >= 65:
        return "moderate"
    if composite >= 50:
        return "high"
    return "speculative"


def yield_multiplier(composite: float) -> float:
    if composite >= 80:
        return 1.20
    if composite >= 65:
        return 1.00
    if composite >= 50:
        return 0.80
    return 0.50


def roi_projections(*, composite: float, sub: dict[str, float],
                    governorate_stats: dict[str, Any], listing: dict | None = None,
                    score_std: float = 5.0) -> dict[str, float | None]:
    """Compute projected yield and appreciation ranges (in %), per spec §5.5."""
    listing = listing or {}
    base_yield_pct: float
    lease = listing.get("current_annual_lease_egp")
    valuation = listing.get("total_valuation_egp")
    if lease and valuation and valuation > 0:
        base_yield_pct = float(lease) / float(valuation) * 100.0
    else:
        gov_data = governorate_stats or {}
        base_yield_pct = 6.5 + 0.04 * (gov_data.get("avg_farmscore", 60) - 60)

    yield_mid = base_yield_pct * yield_multiplier(composite)
    yield_band = max(1.0, 0.30 * yield_mid * (score_std / 5.0))
    proj_yield_low = max(0.5, yield_mid - yield_band)
    proj_yield_high = yield_mid + yield_band

    gov_appr_baseline = (governorate_stats or {}).get("appreciation_cagr_pct", 7.0)
    soil_adj = 1 + 0.5 * (sub["soil"] - 50) / 50
    water_adj = 1 + 0.3 * (sub["water"] - 50) / 50
    appr_mid = gov_appr_baseline * max(0.5, min(1.6, soil_adj * water_adj))
    appr_band = max(0.7, 0.20 * appr_mid * (score_std / 5.0))
    proj_appr_low = max(0.0, appr_mid - appr_band)
    proj_appr_high = appr_mid + appr_band

    return {
        "projected_yield_low": round(proj_yield_low, 2),
        "projected_yield_high": round(proj_yield_high, 2),
        "projected_appreciation_low": round(proj_appr_low, 2),
        "projected_appreciation_high": round(proj_appr_high, 2),
        "blended_irr_low": round(proj_yield_low + proj_appr_low, 2),
        "blended_irr_high": round(proj_yield_high + proj_appr_high, 2),
    }
