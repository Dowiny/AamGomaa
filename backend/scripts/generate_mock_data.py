"""
Generate the full mock dataset for Keheilan FarmScore Marketplace:

  backend/data/
    ├── mock_egypt_farmland_data.csv     (500 rows for BLR training)
    ├── mock_listings.json               (20 active demo listings)
    ├── mock_investors.json              (10 investor profiles)
    ├── mock_landowners.json             (20 landowner profiles)
    ├── mock_farm_scores.json            (pre-computed scores for the 20 listings)
    └── mock_distributions.json          (historical payouts for 3 mature listings)

Run:
    python scripts/generate_mock_data.py [--seed 42] [--n 500]
"""

from __future__ import annotations
import argparse
import json
import random
import uuid
from datetime import datetime, timedelta, timezone
from pathlib import Path

import numpy as np
import pandas as pd

ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "data"
STATS_PATH = DATA_DIR / "egypt_governorate_stats.json"

EGYPTIAN_FIRST_NAMES_M = [
    "Mohamed", "Ahmed", "Mahmoud", "Ali", "Hassan", "Hussein", "Omar", "Youssef",
    "Karim", "Tarek", "Sameh", "Khaled", "Sherif", "Tamer", "Hossam", "Ibrahim",
    "Mostafa", "Amr", "Wael", "Sayed", "Adel", "Hany", "Magdy",
]
EGYPTIAN_FIRST_NAMES_F = [
    "Fatma", "Aya", "Mona", "Nour", "Salma", "Mariam", "Hala", "Heba", "Dina",
    "Yasmine", "Soha", "Amira", "Ghada", "Reham", "Rania", "Sara", "Nadia",
]
EGYPTIAN_LAST_NAMES = [
    "El-Sayed", "Abdel-Rahman", "El-Hussein", "Mansour", "Soliman", "El-Khouly",
    "Hassan", "Ibrahim", "Abdel-Aziz", "El-Demerdash", "El-Shennawy", "El-Masry",
    "El-Sherif", "El-Naggar", "Abdel-Fattah", "El-Sawy", "El-Banna", "El-Khateeb",
]

CROP_PRICE_EGP_PER_FEDDAN = {
    "wheat":      (60_000,  180_000),
    "maize":      (50_000,  140_000),
    "rice":       (90_000,  220_000),
    "cotton":     (70_000,  180_000),
    "sugarcane":  (80_000,  200_000),
    "vegetables": (120_000, 350_000),
    "citrus":     (200_000, 500_000),
    "olives":     (90_000,  240_000),
    "dates":      (110_000, 380_000),
    "alfalfa":    (60_000,  140_000),
    "clover":     (60_000,  130_000),
    "sorghum":    (45_000,  120_000),
    "fruits":     (180_000, 420_000),
    "mixed":      (90_000,  260_000),
}

LISTING_HERO_IMAGES = [
    "https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=1600",
    "https://images.unsplash.com/photo-1518977676601-b53f82aba655?w=1600",
    "https://images.unsplash.com/photo-1464226184884-fa280b87c399?w=1600",
    "https://images.unsplash.com/photo-1530836369250-ef72a3f5cda8?w=1600",
    "https://images.unsplash.com/photo-1466692476868-aef1dfb1e735?w=1600",
    "https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?w=1600",
    "https://images.unsplash.com/photo-1623211089042-c8d61c1c98d4?w=1600",
    "https://images.unsplash.com/photo-1542838132-92c53300491e?w=1600",
]

INVESTMENT_MODELS = ["fractional_land", "farm_operations", "hybrid"]


def _new_id() -> str:
    return str(uuid.uuid4())


def _now() -> datetime:
    return datetime.now(timezone.utc)


def load_governorate_stats() -> dict:
    return json.loads(STATS_PATH.read_text(encoding="utf-8"))


# ─── Synthetic feature vector + ground-truth FarmScore ────────────────────────

def sample_feature_vector(gov_name: str, gov_data: dict, rng: np.random.Generator) -> dict:
    """Generate a single farmland record's 15-feature vector + metadata."""
    base_yield = gov_data["avg_yield_ton_per_fed"]
    base_score = gov_data["avg_farmscore"]
    aridity = gov_data["aridity_index"]
    region = gov_data["region"]
    water = gov_data["water_source"]

    x1_soil = float(np.clip(rng.normal(3 + (base_score - 50) / 25, 0.8), 1, 5))
    x2_productivity = float(np.clip(rng.normal(base_yield / 5.0 + 1.5, 0.7), 0.5, 5.0))

    yield_std = max(0.15 * base_yield, 0.05)
    yield_mean = base_yield * rng.normal(1.0, 0.10)
    yield_obs_std = abs(rng.normal(yield_std, yield_std * 0.3))
    x3_consistency = float(np.clip(5 - yield_obs_std / yield_std * 2.5, 0, 5))
    x4_avg_yield = float(max(0.1, yield_mean))

    if water == "nile_canal":
        x5_water_type = 2.0
    elif water == "groundwater":
        x5_water_type = 1.0
    elif water == "rainfed":
        x5_water_type = 3.0
    else:
        x5_water_type = rng.choice([1.0, 2.0])
    x6_irrigation_pct = float(np.clip(rng.normal(85 if x5_water_type == 2 else 60, 15), 0, 100))

    legal_quality = rng.beta(4, 1) if region == "delta" else rng.beta(2.5, 1.5)
    x7_legal = float(np.clip(legal_quality, 0, 1))

    env_clean_prob = 0.85 if region in ("delta", "valley") else 0.65
    x8_env_flag = 0 if rng.random() < env_clean_prob else 1

    x9_years_op = float(np.clip(rng.exponential(12) + 2, 0, 60))
    x10_doc_completeness = float(np.clip(rng.normal(72, 18), 10, 100))
    x11_aridity = aridity
    x12_distance_water_km = float(np.clip(rng.exponential(2.5), 0.05, 25))
    x13_log_size = float(np.clip(rng.normal(3.2, 0.9), np.log(5), np.log(500)))
    x14_leased = int(rng.random() < 0.25)
    x15_crop_diversity = int(np.clip(rng.poisson(1.8) + 1, 1, 6))

    return {
        "x1_soil_grade": x1_soil,
        "x2_crop_productivity_idx": x2_productivity,
        "x3_yield_consistency": x3_consistency,
        "x4_avg_yield": x4_avg_yield,
        "x5_water_source_type": x5_water_type,
        "x6_irrigation_pct": x6_irrigation_pct,
        "x7_legal_status": x7_legal,
        "x8_env_risk_flag": x8_env_flag,
        "x9_years_operation": x9_years_op,
        "x10_doc_completeness_pct": x10_doc_completeness,
        "x11_aridity_index": x11_aridity,
        "x12_distance_water_km": x12_distance_water_km,
        "x13_log_size": x13_log_size,
        "x14_leased": float(x14_leased),
        "x15_crop_diversity": float(x15_crop_diversity),

        "governorate": gov_name,
        "region": region,
        "land_size_feddan": float(np.exp(x13_log_size)),
        "primary_crop": rng.choice(gov_data["dominant_crops"]),
    }


def compute_ground_truth_farmscore(features: dict, rng: np.random.Generator) -> dict:
    """Deterministic-ish scoring formula with noise — used to label training data."""
    sub_soil = 20 + 12 * (features["x1_soil_grade"] - 1) + 5 * (features["x2_crop_productivity_idx"] - 1)
    sub_soil += -8 * features["x8_env_risk_flag"]
    sub_soil = np.clip(sub_soil + rng.normal(0, 4), 0, 100)

    sub_yield = 30 + 9 * features["x3_yield_consistency"] + 5 * np.log1p(features["x4_avg_yield"])
    sub_yield = np.clip(sub_yield + rng.normal(0, 5), 0, 100)

    if features["x5_water_source_type"] == 2:
        sub_water = 65 + 0.25 * features["x6_irrigation_pct"]
    elif features["x5_water_source_type"] == 1:
        sub_water = 45 + 0.20 * features["x6_irrigation_pct"]
    else:
        sub_water = 25 + 0.10 * features["x6_irrigation_pct"]
    sub_water -= 1.5 * features["x12_distance_water_km"]
    sub_water = np.clip(sub_water + rng.normal(0, 4), 0, 100)

    sub_legal = features["x7_legal_status"] * 100
    sub_legal = np.clip(sub_legal + rng.normal(0, 3), 0, 100)

    sub_climate = 60 + 250 * (features["x11_aridity_index"] - 0.05) - 25 * features["x8_env_risk_flag"]
    sub_climate = np.clip(sub_climate + rng.normal(0, 5), 0, 100)

    sub_operational = 30 + min(50, features["x9_years_operation"] * 1.3) + 4 * features["x15_crop_diversity"]
    sub_operational = np.clip(sub_operational + rng.normal(0, 4), 0, 100)

    composite = (
        0.25 * sub_soil +
        0.25 * sub_yield +
        0.20 * sub_water +
        0.15 * sub_legal +
        0.10 * sub_climate +
        0.05 * sub_operational
    )
    composite = float(np.clip(composite, 0, 100))

    return {
        "sub_score_soil": round(float(sub_soil), 2),
        "sub_score_yield": round(float(sub_yield), 2),
        "sub_score_water": round(float(sub_water), 2),
        "sub_score_legal": round(float(sub_legal), 2),
        "sub_score_climate": round(float(sub_climate), 2),
        "sub_score_operational": round(float(sub_operational), 2),
        "composite_score": round(composite, 2),
    }


def risk_band_for(score: float) -> str:
    if score >= 80: return "low"
    if score >= 65: return "moderate"
    if score >= 50: return "high"
    return "speculative"


# ─── Training data (500 rows) ─────────────────────────────────────────────────

def build_training_csv(stats: dict, n_rows: int, rng: np.random.Generator) -> pd.DataFrame:
    govs = list(stats.keys())
    shares = np.array([stats[g]["share_pct"] for g in govs], dtype=float)
    shares /= shares.sum()
    counts = (shares * n_rows).round().astype(int)
    counts[-1] = n_rows - counts[:-1].sum()

    rows = []
    for gov, count in zip(govs, counts):
        for _ in range(count):
            feats = sample_feature_vector(gov, stats[gov], rng)
            score = compute_ground_truth_farmscore(feats, rng)
            jitter_lat = rng.normal(0, 0.10)
            jitter_lon = rng.normal(0, 0.10)
            row = {
                "listing_id": _new_id(),
                **feats,
                **score,
                "farmscore_label": score["composite_score"],
                "risk_band_label": risk_band_for(score["composite_score"]),
                "coordinates_lat": stats[gov]["lat"] + jitter_lat,
                "coordinates_lon": stats[gov]["lon"] + jitter_lon,
                "actual_yield_outcome": None,
            }
            crop = feats["primary_crop"]
            lo, hi = CROP_PRICE_EGP_PER_FEDDAN.get(crop, (80_000, 200_000))
            row["asking_price_egp_per_feddan"] = float(np.clip(rng.uniform(lo, hi), lo, hi))
            row["annual_lease_egp_per_feddan"] = row["asking_price_egp_per_feddan"] * float(rng.uniform(0.04, 0.10))
            rows.append(row)
    return pd.DataFrame(rows)


# ─── Build 20 demo listings (from the 500 train rows, picked for diversity) ───

def pick_diverse_listings(train_df: pd.DataFrame, n: int, rng: np.random.Generator) -> pd.DataFrame:
    chosen_idx: list[int] = []
    for gov in train_df["governorate"].unique():
        sub = train_df[train_df["governorate"] == gov]
        sample_n = min(3, max(1, len(sub) // 25))
        chosen_idx.extend(sub.sample(sample_n, random_state=rng.integers(0, 1 << 30)).index.tolist())
    chosen_idx = list(dict.fromkeys(chosen_idx))[:n]
    while len(chosen_idx) < n:
        extra = train_df.sample(1, random_state=rng.integers(0, 1 << 30)).index.tolist()
        if extra[0] not in chosen_idx:
            chosen_idx.append(extra[0])
    return train_df.loc[chosen_idx].reset_index(drop=True)


def make_full_listings(picks: pd.DataFrame, stats: dict, rng: np.random.Generator) -> list[dict]:
    listings = []
    for i, row in picks.iterrows():
        gov = row["governorate"]
        gov_data = stats[gov]
        models = []
        primary_pick = rng.choice([0, 1, 2, 3], p=[0.30, 0.25, 0.20, 0.25])
        if primary_pick == 0:
            models = ["fractional_land"]
        elif primary_pick == 1:
            models = ["farm_operations"]
        elif primary_pick == 2:
            models = ["hybrid"]
        else:
            models = ["fractional_land", "farm_operations", "hybrid"]

        size = round(float(row["land_size_feddan"]), 1)
        ask_per_fed = round(float(row["asking_price_egp_per_feddan"]) / 1000) * 1000
        total_valuation = size * ask_per_fed
        target_raise = round(total_valuation * float(rng.uniform(0.30, 0.85)) / 10_000) * 10_000
        raised_so_far = round(target_raise * float(rng.uniform(0.0, 0.85)) / 1000) * 1000
        min_invest = int(rng.choice([5_000, 10_000, 25_000, 50_000]))
        years_op = int(row["x9_years_operation"])

        secondary = []
        n_secondary = max(0, int(row["x15_crop_diversity"]) - 1)
        if n_secondary > 0:
            pool = [c for c in gov_data["dominant_crops"] if c != row["primary_crop"]]
            if pool:
                secondary = rng.choice(pool, size=min(n_secondary, len(pool)), replace=False).tolist()

        listing = {
            "id": row["listing_id"],
            "landowner_id": _new_id(),
            "name": _make_listing_name(row["primary_crop"], gov, i, rng),
            "description": _make_description(row["primary_crop"], gov, gov_data, size, years_op),
            "governorate": gov,
            "coordinates_lat": float(row["coordinates_lat"]),
            "coordinates_lon": float(row["coordinates_lon"]),
            "boundary_geojson": None,
            "land_size_feddan": size,
            "primary_crop": row["primary_crop"],
            "secondary_crops": secondary,
            "years_operating": years_op,
            "current_use_status": rng.choice(["active", "leased", "active", "active"]),
            "asking_price_egp_per_feddan": ask_per_fed,
            "total_valuation_egp": total_valuation,
            "current_annual_lease_egp": round(float(row["annual_lease_egp_per_feddan"]) * size / 1000) * 1000 if rng.random() < 0.5 else None,
            "investment_models": models,
            "min_investment_egp": min_invest,
            "target_raise_egp": target_raise,
            "raised_so_far_egp": raised_so_far,
            "listing_status": "active",
            "hero_image_url": LISTING_HERO_IMAGES[i % len(LISTING_HERO_IMAGES)],
            "gallery_image_urls": [LISTING_HERO_IMAGES[(i + k) % len(LISTING_HERO_IMAGES)] for k in (1, 2)],
            "created_at": (_now() - timedelta(days=int(rng.integers(7, 180)))).isoformat(),
            "published_at": (_now() - timedelta(days=int(rng.integers(1, 90)))).isoformat(),
            "funding_deadline": (_now() + timedelta(days=int(rng.integers(15, 90)))).isoformat(),
            "feature_vector": {
                k: float(row[k]) for k in [
                    "x1_soil_grade","x2_crop_productivity_idx","x3_yield_consistency","x4_avg_yield",
                    "x5_water_source_type","x6_irrigation_pct","x7_legal_status","x8_env_risk_flag",
                    "x9_years_operation","x10_doc_completeness_pct","x11_aridity_index",
                    "x12_distance_water_km","x13_log_size","x14_leased","x15_crop_diversity",
                ]
            },
        }
        listings.append(listing)
    return listings


def _make_listing_name(crop: str, gov: str, idx: int, rng) -> str:
    descriptors = ["Estate", "Cooperative", "Farm", "Grove", "Fields", "Orchards", "Pivot", "Plots"]
    word = rng.choice(descriptors) if crop not in ("citrus", "olives", "dates", "fruits") else rng.choice(["Orchards", "Grove", "Estate"])
    crop_label = crop.title()
    if crop in ("citrus", "olives", "dates", "fruits"):
        return f"{gov} {crop_label} {word}"
    return f"{gov} {crop_label} {word} #{idx + 1:02d}"


def _make_description(crop: str, gov: str, gov_data: dict, size: float, years: int) -> str:
    return (
        f"Established {crop} operation in the {gov} governorate ({gov_data['region']} region). "
        f"{size:.1f} feddan with {years} years of documented operation. "
        f"Irrigation: {gov_data['water_source'].replace('_', ' ')}. "
        f"Regional average FarmScore: {gov_data['avg_farmscore']}. "
        f"{gov_data['notes']}"
    )


# ─── Pre-compute FarmScores for the 20 listings ───────────────────────────────

def precompute_farm_scores(listings: list[dict], stats: dict, rng: np.random.Generator) -> list[dict]:
    out = []
    for listing in listings:
        feats = listing["feature_vector"]
        wrapper = dict(feats)
        score_breakdown = compute_ground_truth_farmscore(wrapper, rng)
        composite = score_breakdown["composite_score"]
        gov = listing["governorate"]
        gov_data = stats[gov]
        base_lease_yield = (listing["current_annual_lease_egp"] or 0) / max(1, listing["total_valuation_egp"]) * 100
        if base_lease_yield < 0.5:
            base_lease_yield = float(rng.uniform(5, 9))
        multiplier = 0.5 if composite < 50 else 0.8 if composite < 65 else 1.0 if composite < 80 else 1.2
        proj_yield_mid = base_lease_yield * multiplier
        proj_yield_low = max(0.5, proj_yield_mid - rng.uniform(1.0, 2.5))
        proj_yield_high = proj_yield_mid + rng.uniform(1.0, 2.5)

        appr_mid = gov_data["appreciation_cagr_pct"]
        appr_adjust = 1 + 0.5 * (score_breakdown["sub_score_soil"] - 50) / 50 + \
                      0.3 * (score_breakdown["sub_score_water"] - 50) / 50
        appr_mid = appr_mid * max(0.5, min(1.5, appr_adjust))
        appr_low = appr_mid - rng.uniform(0.8, 1.8)
        appr_high = appr_mid + rng.uniform(0.8, 1.8)

        out.append({
            "listing_id": listing["id"],
            "composite_score": composite,
            "score_std_dev": round(float(rng.uniform(3, 7)), 2),
            **score_breakdown,
            "document_completeness_pct": round(float(feats["x10_doc_completeness_pct"]), 1),
            "risk_band": risk_band_for(composite),
            "projected_yield_low": round(float(proj_yield_low), 2),
            "projected_yield_high": round(float(proj_yield_high), 2),
            "projected_appreciation_low": round(float(appr_low), 2),
            "projected_appreciation_high": round(float(appr_high), 2),
            "blended_irr_low": round(float(proj_yield_low + appr_low), 2) if "hybrid" in listing["investment_models"] else None,
            "blended_irr_high": round(float(proj_yield_high + appr_high), 2) if "hybrid" in listing["investment_models"] else None,
            "feature_vector_json": feats,
            "model_version": "v0.1-mock",
            "scored_at": _now().isoformat(),
        })
    return out


# ─── Personas (investors + landowners) ────────────────────────────────────────

def make_landowners(listings: list[dict], rng: np.random.Generator) -> list[dict]:
    out = []
    for listing in listings:
        is_female = rng.random() < 0.18
        first = rng.choice(EGYPTIAN_FIRST_NAMES_F if is_female else EGYPTIAN_FIRST_NAMES_M)
        last = rng.choice(EGYPTIAN_LAST_NAMES)
        out.append({
            "user_id": listing["landowner_id"],
            "email": f"{first.lower()}.{last.lower().replace('-', '')}@example.com",
            "phone": f"+201{int(rng.integers(0, 10))}{int(rng.integers(10000000, 99999999))}",
            "full_name": f"{first} {last}",
            "role": "landowner",
            "kyc_status": rng.choice(["verified", "verified", "verified", "pending"]),
            "governorate": listing["governorate"],
            "listing_ids": [listing["id"]],
            "created_at": (_now() - timedelta(days=int(rng.integers(30, 365)))).isoformat(),
        })
    return out


def make_investors(rng: np.random.Generator, n: int = 10) -> list[dict]:
    out = []
    for i in range(n):
        is_female = rng.random() < 0.35
        first = rng.choice(EGYPTIAN_FIRST_NAMES_F if is_female else EGYPTIAN_FIRST_NAMES_M)
        last = rng.choice(EGYPTIAN_LAST_NAMES)
        accredited = rng.random() < 0.4
        out.append({
            "user_id": _new_id(),
            "email": f"{first.lower()}.{last.lower().replace('-', '')}@example.com",
            "phone": f"+201{int(rng.integers(0, 10))}{int(rng.integers(10000000, 99999999))}",
            "full_name": f"{first} {last}",
            "role": "investor",
            "kyc_status": "verified",
            "investor_classification": "accredited" if accredited else "retail",
            "risk_profile_json": {
                "horizon_years": int(rng.choice([1, 3, 5, 7, 10])),
                "risk_tolerance": rng.choice(["conservative", "balanced", "growth", "aggressive"]),
                "target_annual_return_pct": int(rng.choice([6, 8, 10, 12, 15])),
                "liquidity_need": rng.choice(["none", "low", "medium"]),
            },
            "created_at": (_now() - timedelta(days=int(rng.integers(30, 730)))).isoformat(),
        })
    return out


# ─── Distribution history for 3 "mature" listings ─────────────────────────────

def make_distributions(listings: list[dict], investors: list[dict], rng: np.random.Generator) -> list[dict]:
    mature = listings[:3]
    out = []
    for listing in mature:
        n_payouts = int(rng.integers(2, 6))
        annual_yield = float(rng.uniform(5, 9))
        for k in range(n_payouts):
            inv = rng.choice(investors)
            amount = round(float(rng.uniform(2_000, 25_000)) / 100) * 100
            out.append({
                "listing_id": listing["id"],
                "investor_id": inv["user_id"],
                "amount_egp": amount,
                "distribution_type": rng.choice(["yield", "yield", "yield", "appreciation"]),
                "period": f"Q{int(rng.integers(1, 5))} {2024 - k}",
                # k==0 used to yield integers(30, 30) → ValueError: low >= high
                "paid_at": (
                    _now()
                    - timedelta(
                        days=int(rng.integers(30, max(150, 30 + k * 120)))
                    )
                ).isoformat(),
                "annual_yield_realized_pct": round(annual_yield, 2),
            })
    return out


def make_seed_investments(listings: list[dict], investors: list[dict], rng: np.random.Generator) -> list[dict]:
    """Synthetic portfolio holdings so seeded investors see holdings in UI / Supabase."""
    out = []
    for listing in listings:
        inv = rng.choice(investors)
        vmin = float(listing.get("min_investment_egp") or 5000)
        cap = float(listing.get("target_raise_egp") or vmin * 10) * 0.12
        high = max(vmin + 1000.0, min(45_000.0, max(vmin, cap)))
        amount = round(float(rng.uniform(vmin + 800, high)) / 100) * 100
        valuation = max(1.0, float(listing.get("total_valuation_egp") or amount))
        models = listing.get("investment_models") or ["fractional_land"]
        mid = rng.choice(models) if isinstance(models, list) else "fractional_land"
        units = round(amount / max(1.0, vmin), 4)
        out.append({
            "id": str(uuid.uuid4()),
            "investor_id": inv["user_id"],
            "listing_id": listing["id"],
            "amount_egp": amount,
            "units": units,
            "ownership_pct": round(amount / valuation * 100.0, 4),
            "investment_model": mid,
            "status": "committed",
            "created_at": (_now() - timedelta(days=int(rng.integers(14, 200)))).isoformat(),
            "committed_at": (_now() - timedelta(days=int(rng.integers(7, 180)))).isoformat(),
        })
    return out


def apply_raise_totals(listings: list[dict], investments: list[dict]) -> None:
    by_lid: dict[str, float] = {}
    for inv in investments:
        lid = inv["listing_id"]
        by_lid[lid] = by_lid.get(lid, 0) + float(inv["amount_egp"])
    for L in listings:
        L["raised_so_far_egp"] = round(by_lid.get(L["id"], 0), 2)


# ─── Driver ───────────────────────────────────────────────────────────────────

def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--seed", type=int, default=42)
    ap.add_argument("--n", type=int, default=500, help="Training rows")
    ap.add_argument("--listings", type=int, default=20)
    args = ap.parse_args()

    rng = np.random.default_rng(args.seed)
    random.seed(args.seed)

    print("Loading governorate stats...")
    stats = load_governorate_stats()

    print(f"Generating {args.n} training rows...")
    train_df = build_training_csv(stats, args.n, rng)
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    csv_path = DATA_DIR / "mock_egypt_farmland_data.csv"
    train_df.to_csv(csv_path, index=False)
    print(f"  → {csv_path.relative_to(ROOT.parent)}  ({len(train_df)} rows, {len(train_df.columns)} cols)")

    print(f"Picking {args.listings} diverse listings...")
    picks = pick_diverse_listings(train_df, args.listings, rng)
    listings = make_full_listings(picks, stats, rng)

    print("Pre-computing FarmScores...")
    scores = precompute_farm_scores(listings, stats, rng)
    (DATA_DIR / "mock_farm_scores.json").write_text(json.dumps(scores, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"  → mock_farm_scores.json  ({len(scores)} scores)")

    print("Creating landowners + investors...")
    landowners = make_landowners(listings, rng)
    investors = make_investors(rng, n=10)
    investments = make_seed_investments(listings, investors, rng)
    apply_raise_totals(listings, investments)
    (DATA_DIR / "mock_listings.json").write_text(json.dumps(listings, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"  → mock_listings.json  ({len(listings)} listings)")

    (DATA_DIR / "mock_landowners.json").write_text(json.dumps(landowners, indent=2, ensure_ascii=False), encoding="utf-8")
    (DATA_DIR / "mock_investors.json").write_text(json.dumps(investors, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"  → mock_landowners.json + mock_investors.json")
    print(f"  → mock_investments.json ({len(investments)} positions)")
    (DATA_DIR / "mock_investments.json").write_text(json.dumps(investments, indent=2, ensure_ascii=False), encoding="utf-8")

    print("Creating distribution history...")
    distributions = make_distributions(listings, investors, rng)
    (DATA_DIR / "mock_distributions.json").write_text(json.dumps(distributions, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"  → mock_distributions.json  ({len(distributions)} payouts)")

    print("\nDONE.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
