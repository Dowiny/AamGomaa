# Keheilan FarmScore — Data Model

Quick reference for the database schema. Full DDL in `sql/schema.sql`.

## Core entities

```
users ──────────────── 1:1 ────── user_profiles
  │                                    │
  │ landowner_id                       │ (no FK; role-based)
  ▼                                    ▼
listings ───── 1:N ────── documents
  │                          │
  │ 1:N                      │ ingests text → triggers
  ▼                          ▼
farm_scores ◄── recompute on doc change
  │
  │ 1:N
  ▼
ai_insights (4 modules)

investments  many:many between users (investors) and listings
distributions  payouts (mock for hackathon)

blr_model_state  singleton-ish; latest version used for scoring
audit_log  immutable trail of admin actions
```

## Enums

| Type | Values |
|---|---|
| `user_role` | `investor`, `landowner`, `admin` |
| `kyc_status` | `not_started`, `pending`, `verified`, `rejected` |
| `listing_status` | `draft`, `pending_review`, `active`, `funded`, `closed` |
| `investment_model` | `fractional_land`, `farm_operations`, `hybrid` |
| `investment_status` | `pending`, `committed`, `active`, `exited` |
| `document_type` | `D1_*` through `D9_*` required, `O1_*` through `O8_*` optional |
| `document_status` | `uploaded`, `processing`, `verified`, `flagged`, `rejected` |
| `risk_band` | `low`, `moderate`, `high`, `speculative` |
| `insight_module` | `thesis`, `red_flags`, `comparables`, `recommendations` |

## Required (D1–D9) and optional (O1–O8) documents

### Required (listing cannot go live without these)
| Code | Description | Egyptian context |
|---|---|---|
| D1 | Title Deed | عقد التمليك |
| D2 | Full Title Search | Shahr Al-Aqari |
| D3 | Tax Records | مديرية الضرائب العقارية |
| D4 | Property Survey | feddan/m² boundaries |
| D5 | Soil Map | MALR soil survey |
| D6 | Historical Crop Yields | APH records, sales receipts |
| D7 | Lease Agreement (if applicable) | — |
| D8 | Owner Identity | National ID (الرقم القومي) |
| D9 | Active Use Declaration | Current crops, harvest cycles |

### Optional (boost FarmScore sub-scores)
| Code | Description | Boosts |
|---|---|---|
| O1 | Phase I Environmental Assessment | Climate/Risk |
| O2 | Water Rights + Well Logs | Water Access |
| O3 | Irrigation Map | Water Access |
| O4 | Soil Test Results (lab) | Soil Fertility |
| O5 | Pesticide Application Records | Climate/Risk |
| O6 | Irrigation Water Quality Tests | Water Access |
| O7 | Organic Certification | Yield + premium |
| O8 | Past Land Use Records | Soil + Risk |

## FarmScore sub-score weights

| Sub-score | Weight | Primary inputs |
|---|---|---|
| Soil Fertility | 25% | D5 + O4 + O5 |
| Yield History | 25% | D6 + O7 |
| Water Access | 20% | O2 + O3 + O6 |
| Legal Verification | 15% | D1 + D2 + D3 + D4 |
| Climate & Risk | 10% | O1 + O8 + governorate aridity |
| Operational Track Record | 5% | declared + D6 |

## Mock data files

| File | Purpose |
|---|---|
| `backend/data/mock_egypt_farmland_data.csv` | 500 rows for BLR training |
| `backend/data/mock_listings.json` | 20 listings across all governorates + models |
| `backend/data/mock_investors.json` | 10 investor profiles |
| `backend/data/mock_landowners.json` | 20 landowner profiles |
| `backend/data/mock_farm_scores.json` | Pre-computed scores for the 20 listings |
| `backend/data/mock_ai_insights.json` | Cached insights for the 20 listings |
| `backend/data/mock_distributions.json` | Historical distributions for 3 mature listings |
| `backend/data/egypt_governorate_stats.json` | Aridity, CAGR, dominant crops per governorate |
| `backend/data/blr_model_state.json` | Trained BLR weights + covariance |
