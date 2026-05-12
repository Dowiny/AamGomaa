"""
FarmScore scoring orchestration.

Combines:
  - the BLR predictive distribution (composite_score ± score_std_dev)
  - the deterministic sub-score decomposition (for UI breakdown)
  - the ROI projection (derived from composite + sub-scores + governorate stats)
  - the risk-band mapping

The BLR predicts the composite; sub-scores are still derived from formulas
(matches what landowners + investors see and provides interpretability).
"""

from __future__ import annotations
import json
import logging
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Optional

import numpy as np

from ..config import get_settings
from .blr_model import BayesianLinearRegression
from .features import (
    FEATURE_NAMES,
    compute_sub_scores,
    composite_from_subscores,
    risk_band,
    roi_projections,
    vector_to_array,
)

log = logging.getLogger("keheilan.farmscore")

_MODEL: Optional[BayesianLinearRegression] = None
_GOV_STATS: Optional[dict[str, Any]] = None


def _model_path() -> Path:
    return get_settings().data_dir / "blr_model_state.json"


def _gov_stats_path() -> Path:
    return get_settings().data_dir / "egypt_governorate_stats.json"


def get_model() -> BayesianLinearRegression:
    """Lazy-load (and lazily-init) the global BLR model."""
    global _MODEL
    if _MODEL is None:
        path = _model_path()
        if path.exists():
            try:
                _MODEL = BayesianLinearRegression.load(path)
                log.info("Loaded BLR model from %s (n=%d)", path, _MODEL.state.n_samples)
            except Exception as e:
                log.warning("Failed to load BLR model (%s); initializing fresh.", e)
                _MODEL = BayesianLinearRegression(d=len(FEATURE_NAMES))
        else:
            log.warning("BLR model not found at %s; using uninformative prior (call scripts/train_blr.py).", path)
            _MODEL = BayesianLinearRegression(d=len(FEATURE_NAMES))
    return _MODEL


def reload_model() -> BayesianLinearRegression:
    """Force a reload from disk (e.g. after training)."""
    global _MODEL
    _MODEL = None
    return get_model()


def get_governorate_stats() -> dict[str, Any]:
    global _GOV_STATS
    if _GOV_STATS is None:
        path = _gov_stats_path()
        _GOV_STATS = json.loads(path.read_text(encoding="utf-8")) if path.exists() else {}
    return _GOV_STATS


# ─── Scoring API ──────────────────────────────────────────────────────────────

def score_listing(
    *,
    features: dict[str, float],
    governorate: str,
    listing: dict | None = None,
    investment_models: list[str] | None = None,
    preliminary: bool = False,
) -> dict[str, Any]:
    """
    Score a listing end-to-end.

    Returns a dict matching `FarmScore` schema:
      composite_score, score_std_dev, sub_scores, risk_band,
      projected_*_low/high, blended_irr_low/high, feature_vector, ...
    """
    model = get_model()
    x = vector_to_array(features)
    composite_mean, composite_std = model.predict(x)
    composite_mean = float(np.clip(composite_mean, 0.0, 100.0))

    if model.state.n_samples == 0:
        sub = compute_sub_scores(features)
        composite_mean = float(np.clip(composite_from_subscores(sub), 0.0, 100.0))
        composite_std = 10.0
    else:
        sub = compute_sub_scores(features)
        formula_composite = composite_from_subscores(sub)
        rescale = composite_mean / max(1.0, formula_composite)
        sub = {k: float(np.clip(v * rescale, 0, 100)) for k, v in sub.items()}

    if preliminary:
        composite_std = max(composite_std, 8.0)

    band = risk_band(composite_mean)

    gov_stats = get_governorate_stats().get(governorate, {})
    roi = roi_projections(
        composite=composite_mean,
        sub=sub,
        governorate_stats=gov_stats,
        listing=listing or {},
        score_std=composite_std,
    )

    models = (listing or {}).get("investment_models") or investment_models or ["fractional_land"]
    if "hybrid" not in models:
        roi["blended_irr_low"] = None
        roi["blended_irr_high"] = None

    return {
        "listing_id": (listing or {}).get("id"),
        "composite_score": round(composite_mean, 2),
        "score_std_dev": round(composite_std, 2),
        "sub_scores": {
            "soil": round(sub["soil"], 2),
            "yield": round(sub["yield"], 2),
            "water": round(sub["water"], 2),
            "legal": round(sub["legal"], 2),
            "climate": round(sub["climate"], 2),
            "operational": round(sub["operational"], 2),
        },
        "document_completeness_pct": round(features.get("x10_doc_completeness_pct", 0.0), 1),
        "risk_band": band,
        **roi,
        "feature_vector": {k: float(features[k]) for k in FEATURE_NAMES},
        "model_version": model.state.version,
        "scored_at": datetime.now(timezone.utc).isoformat(),
    }


def online_update(features: dict[str, float], observed_composite: float) -> None:
    """Incorporate a single real outcome into the BLR posterior."""
    model = get_model()
    x = vector_to_array(features)
    model.update(x, observed_composite)
    model.save(_model_path())
    log.info("BLR online update: n=%d", model.state.n_samples)
