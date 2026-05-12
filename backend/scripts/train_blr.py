"""
Train the initial Bayesian Linear Regression model from the mock training CSV.

Usage:
    python scripts/train_blr.py

Loads:  backend/data/mock_egypt_farmland_data.csv
Writes: backend/data/blr_model_state.json
"""

from __future__ import annotations
import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from app.farmscore.features import FEATURE_NAMES  # noqa: E402
from app.farmscore.blr_model import BayesianLinearRegression  # noqa: E402

DATA = ROOT / "data"
TRAIN_CSV = DATA / "mock_egypt_farmland_data.csv"
OUT_STATE = DATA / "blr_model_state.json"


def main() -> int:
    if not TRAIN_CSV.exists():
        print(f"ERROR: {TRAIN_CSV} not found. Run scripts/generate_mock_data.py first.")
        return 1

    df = pd.read_csv(TRAIN_CSV)
    print(f"Loaded {len(df)} rows from {TRAIN_CSV.name}")

    missing = [c for c in FEATURE_NAMES + ["farmscore_label"] if c not in df.columns]
    if missing:
        print(f"ERROR: missing columns: {missing}")
        return 1

    X = df[FEATURE_NAMES].to_numpy(dtype=float)
    y = df["farmscore_label"].to_numpy(dtype=float)
    print(f"Features: {X.shape}  Target: {y.shape}  mean={y.mean():.1f}  std={y.std():.1f}")

    model = BayesianLinearRegression(d=len(FEATURE_NAMES), alpha=1.0, beta=0.04, version="v0.1-train")
    model.fit(X, y)

    preds_mean, preds_std = model.predict_batch(X)
    rmse = float(np.sqrt(np.mean((preds_mean - y) ** 2)))
    mae = float(np.mean(np.abs(preds_mean - y)))
    print(f"Train RMSE: {rmse:.2f}")
    print(f"Train MAE:  {mae:.2f}")
    print(f"Mean predictive std (uncertainty): {preds_std.mean():.2f}")

    coefs = model.coefficients
    print("\nLearned coefficients (normalized scale):")
    pairs = sorted(zip(FEATURE_NAMES, coefs), key=lambda p: -abs(p[1]))
    for name, w in pairs:
        print(f"  {name:<32}  {w:+.3f}")

    DATA.mkdir(parents=True, exist_ok=True)
    model.save(OUT_STATE)
    print(f"\nWrote {OUT_STATE.relative_to(ROOT.parent)}  (n={model.state.n_samples})")

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
