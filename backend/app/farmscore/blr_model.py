"""
Bayesian Linear Regression — closed-form posterior + online updates.

Model:
    y = w · x + ε,     ε ~ Normal(0, β⁻¹)
    Prior:  w ~ Normal(0, α⁻¹ I)

Posterior (after observing rows X ∈ ℝ^{n×d} and targets y ∈ ℝ^n):
    Σ_n⁻¹ = α I + β XᵀX
    μ_n   = β Σ_n Xᵀy

Predictive distribution at a new x*:
    mean      = μ_nᵀ x*
    variance  = 1/β + x*ᵀ Σ_n x*

Online update: feed one (or a batch of) rows incrementally — the same closed
form applies; we just accumulate `XᵀX` and `Xᵀy` instead of refitting.

Features are standardized using running mean/std stored in model state.
"""

from __future__ import annotations
import json
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

import numpy as np


@dataclass
class BLRState:
    """Serializable state of the model."""
    d: int                                          # feature dimension
    alpha: float                                    # prior precision (1/σ_prior²)
    beta: float                                     # noise precision (1/σ_noise²)
    XtX: np.ndarray                                 # d×d accumulator
    Xty: np.ndarray                                 # d accumulator
    feature_means: np.ndarray                       # d means for normalization
    feature_stds: np.ndarray                        # d stds for normalization
    n_samples: int = 0
    version: str = "v0.1"

    def to_dict(self) -> dict[str, Any]:
        return {
            "d": int(self.d),
            "alpha": float(self.alpha),
            "beta": float(self.beta),
            "XtX": self.XtX.tolist(),
            "Xty": self.Xty.tolist(),
            "feature_means": self.feature_means.tolist(),
            "feature_stds": self.feature_stds.tolist(),
            "n_samples": int(self.n_samples),
            "version": self.version,
        }

    @classmethod
    def from_dict(cls, data: dict[str, Any]) -> "BLRState":
        return cls(
            d=int(data["d"]),
            alpha=float(data["alpha"]),
            beta=float(data["beta"]),
            XtX=np.array(data["XtX"], dtype=float),
            Xty=np.array(data["Xty"], dtype=float),
            feature_means=np.array(data["feature_means"], dtype=float),
            feature_stds=np.array(data["feature_stds"], dtype=float),
            n_samples=int(data.get("n_samples", 0)),
            version=str(data.get("version", "v0.1")),
        )


class BayesianLinearRegression:
    """Closed-form Bayesian Linear Regression with online incremental fit."""

    def __init__(self, d: int, *, alpha: float = 1.0, beta: float = 5.0,
                 version: str = "v0.1") -> None:
        self.state = BLRState(
            d=d, alpha=alpha, beta=beta,
            XtX=np.zeros((d, d)),
            Xty=np.zeros(d),
            feature_means=np.zeros(d),
            feature_stds=np.ones(d),
            n_samples=0,
            version=version,
        )

    # ─── Persistence ──────────────────────────────────────────────────────────
    def save(self, path: Path | str) -> None:
        Path(path).write_text(
            json.dumps(self.state.to_dict(), indent=2),
            encoding="utf-8",
        )

    @classmethod
    def load(cls, path: Path | str) -> "BayesianLinearRegression":
        data = json.loads(Path(path).read_text(encoding="utf-8"))
        m = cls(d=int(data["d"]), alpha=float(data["alpha"]), beta=float(data["beta"]))
        m.state = BLRState.from_dict(data)
        return m

    # ─── Normalization ────────────────────────────────────────────────────────
    def fit_normalizer(self, X: np.ndarray) -> None:
        self.state.feature_means = X.mean(axis=0)
        std = X.std(axis=0)
        std[std < 1e-8] = 1.0
        self.state.feature_stds = std

    def _normalize(self, X: np.ndarray) -> np.ndarray:
        return (X - self.state.feature_means) / self.state.feature_stds

    # ─── Fitting ──────────────────────────────────────────────────────────────
    def fit(self, X: np.ndarray, y: np.ndarray) -> None:
        """Batch fit from scratch — sets normalizer + accumulates XtX, Xty."""
        X = np.asarray(X, dtype=float).reshape(-1, self.state.d)
        y = np.asarray(y, dtype=float).reshape(-1)
        self.fit_normalizer(X)
        Xn = self._normalize(X)
        self.state.XtX = Xn.T @ Xn
        self.state.Xty = Xn.T @ y
        self.state.n_samples = int(X.shape[0])

    def update(self, x: np.ndarray, y: float) -> None:
        """Single-sample online update — preserves all prior information."""
        x = np.asarray(x, dtype=float).reshape(self.state.d)
        xn = (x - self.state.feature_means) / self.state.feature_stds
        self.state.XtX += np.outer(xn, xn)
        self.state.Xty += xn * float(y)
        self.state.n_samples += 1

    def batch_update(self, X: np.ndarray, y: np.ndarray) -> None:
        X = np.asarray(X, dtype=float).reshape(-1, self.state.d)
        y = np.asarray(y, dtype=float).reshape(-1)
        Xn = self._normalize(X)
        self.state.XtX += Xn.T @ Xn
        self.state.Xty += Xn.T @ y
        self.state.n_samples += int(X.shape[0])

    # ─── Posterior ────────────────────────────────────────────────────────────
    def _posterior(self) -> tuple[np.ndarray, np.ndarray]:
        """Returns (μ_n, Σ_n)."""
        d = self.state.d
        precision = self.state.alpha * np.eye(d) + self.state.beta * self.state.XtX
        cov = np.linalg.inv(precision)
        mean = self.state.beta * cov @ self.state.Xty
        return mean, cov

    @property
    def coefficients(self) -> np.ndarray:
        mean, _ = self._posterior()
        return mean

    # ─── Prediction ───────────────────────────────────────────────────────────
    def predict(self, x: np.ndarray) -> tuple[float, float]:
        """Returns (predictive_mean, predictive_std) on the raw target scale."""
        mean, cov = self._posterior()
        x = np.asarray(x, dtype=float).reshape(self.state.d)
        xn = (x - self.state.feature_means) / self.state.feature_stds
        y_mean = float(mean @ xn)
        y_var = float(1.0 / self.state.beta + xn @ cov @ xn)
        y_var = max(y_var, 1e-6)
        return y_mean, float(np.sqrt(y_var))

    def predict_batch(self, X: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
        mean, cov = self._posterior()
        Xn = self._normalize(np.asarray(X, dtype=float).reshape(-1, self.state.d))
        y_mean = Xn @ mean
        y_var = 1.0 / self.state.beta + np.einsum("nd,de,ne->n", Xn, cov, Xn)
        y_var = np.clip(y_var, 1e-6, None)
        return y_mean, np.sqrt(y_var)
