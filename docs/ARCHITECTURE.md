# Keheilan FarmScore — Architecture

## 1. System layers

```
┌──────────────────────────────────────────────────────────────────┐
│                    FRONTEND (Vite + React + TS)                  │
│   public landing · marketplace · listing detail                  │
│   investor onboarding · portfolio · invest flow                  │
│   landowner onboarding · listing wizard · doc center             │
│   admin review queue (minimal)                                   │
└────────────────────────────┬─────────────────────────────────────┘
                             │ HTTPS / JSON
┌────────────────────────────▼─────────────────────────────────────┐
│                     BACKEND (FastAPI · Python)                   │
│  routers/                                                        │
│    ├── listings        CRUD + publish flow                       │
│    ├── farmscore       /score/preliminary, /score/full, /update  │
│    ├── insights        /generate, /get                           │
│    ├── documents       upload + OCR trigger                      │
│    ├── investments     commit, list                              │
│    └── users           dev persona switcher                      │
│                                                                  │
│  services/                                                       │
│    ├── farmscore/      Bayesian Linear Regression engine         │
│    ├── insights/       Gemini primary + Groq fallback            │
│    └── ocr/            EasyOCR runner (English + Arabic)         │
└──────┬─────────────────┬───────────────────────┬─────────────────┘
       │                 │                       │
┌──────▼───────┐  ┌──────▼──────────┐   ┌────────▼────────────┐
│  Supabase    │  │  Google Gemini  │   │  Groq (Llama 3)     │
│  - Postgres  │  │  1.5 Flash      │   │  fallback           │
│  - Storage   │  │  (Insights)     │   │                     │
│  - Auth*     │  └─────────────────┘   └─────────────────────┘
└──────────────┘    *integration pending; dev uses persona switcher
```

## 2. FarmScore engine — Bayesian Linear Regression

### Why Bayesian Linear Regression
1. Returns a posterior **distribution**, not just a point → confidence intervals (`74 ± 6`)
2. **Closed-form** updates — no MCMC, no GPU, fast online learning
3. Encodes **prior** knowledge from AcreTrader/FarmTogether literature
4. Handles **small datasets** gracefully (Egyptian farmland data is sparse)

### 15-dimensional feature vector

| # | Feature | Source |
|---|---|---|
| x1 | Soil classification grade (1–5, ordinal) | D5 soil map / O4 soil test |
| x2 | Crop productivity index (continuous) | D5 soil map metadata |
| x3 | Yield consistency (inverted std of historical yields) | D6 yield history |
| x4 | Average annual yield (feddan-normalized) | D6 yield history |
| x5 | Water source type (well=1, canal=2, rain-fed=3) | declared + O2 |
| x6 | Irrigation coverage % (0–100) | O3 irrigation map |
| x7 | Legal status composite (title + tax + survey) | D1+D2+D3+D4 |
| x8 | Environmental risk flag (0/1) | O1 phase I assessment |
| x9 | Years of documented operation | declared + D6 |
| x10 | Document completeness % | system-derived |
| x11 | Governorate aridity index | static lookup |
| x12 | Distance to water source (km) | derived from coordinates |
| x13 | Land size (feddan, log-transformed) | declared |
| x14 | Lease status (leased=1, owner-operated=0) | declared |
| x15 | Crop type diversity (count of unique crops, last 3 cycles) | declared |

### Math (closed-form posterior update)

For a feature matrix `X` (n × d) and target `y` (n,):

```
Prior:
    w  ~ Normal(μ₀, Σ₀)            μ₀ = 0,  Σ₀ = (1/α) I
    σ² ~ InverseGamma(a₀, b₀)

Posterior (after observing X, y):
    Σ_n = (Σ₀⁻¹ + β XᵀX)⁻¹
    μ_n = Σ_n (Σ₀⁻¹ μ₀ + β Xᵀy)

Predictive distribution at x*:
    mean      = μ_nᵀ x*
    variance  = 1/β + x*ᵀ Σ_n x*

We expose: composite_score = mean,  score_std_dev = √variance
```

### Online update trigger
- New verified listing → single-row posterior update
- Listing maturity (real yield observed) → update with outcome
- Weekly batch if >10 new points accumulated

## 3. AI Insights engine

Four modules per listing:

| Module | Purpose | Output type | Audience |
|---|---|---|---|
| **A. Thesis** | 3–5 sentence narrative on strengths/risks | text paragraph | Investor |
| **B. Red Flags** | Bullet list of specific concerns + severity | JSON array | Investor |
| **C. Comparables** | Comparison to 2–3 similar listings in same governorate | text paragraph | Investor |
| **D. Recommendations** | "Which docs to upload next" for landowner | JSON array | Landowner |

### Provider fallback
1. **Primary:** Gemini 1.5 Flash (1M context, 15 req/min free)
2. **Fallback:** Groq Llama 3-8B (fast, high free limits)
3. **Cache:** results keyed by `(listing_id, doc_hash)` in `ai_insights` table

## 4. Document pipeline

```
File upload (frontend) → Supabase Storage `documents/` bucket
                       → POST /documents/{id}/ingest
                       → EasyOCR (en + ar) extracts text
                       → store ocr_text in documents table
                       → recompute doc_hash
                       → trigger /score/full recalc
                       → trigger /insights/generate refresh
```

OCR runs locally in the backend (no API key). First run downloads ~100MB model weights to `backend/.easyocr_models/`.

## 5. Investment flow (mocked payments)

```
Investor clicks "Invest Now" → enters EGP amount
  → POST /investments { listing_id, amount, model }
  → Insert investments row (status='pending')
  → Update listings.raised_so_far_egp atomically
  → UI shows confirmation modal
```

Real payment integration (Fawry/Instapay) is roadmap.

## 6. Three investment models

| Model | Field | Returns |
|---|---|---|
| **Fractional Land** | `fractional_land` | Lease income + appreciation (5–10y) |
| **Farm Operations** | `farm_operations` | Profit-share on harvest (1–3y cycles) |
| **Hybrid** | `hybrid` | Blended IRR (3–7y) |

Single listing may offer multiple models — `listings.investment_models` is an array.

## 7. Risk band mapping

| FarmScore | Risk band | Color |
|---|---|---|
| 80–100 | Low | `#2D7D46` |
| 65–79 | Moderate | `#D4A017` |
| 50–64 | High | `#E8620A` |
| 0–49 | Speculative | `#C0392B` |

## 8. ROI projection formula

```
yield_multiplier = { <50: 0.5, 50–64: 0.8, 65–79: 1.0, 80+: 1.2 }

projected_annual_yield_pct =
    base_yield_rate(governorate, crop) × yield_multiplier(FarmScore)
    ± confidence_interval_from_BLR_posterior

projected_annual_appreciation_pct =
    governorate_CAGR_baseline ×
    (1 + 0.5 × (soil_score - 50)/50) ×
    (1 + 0.3 × (water_score - 50)/50)
    ± uncertainty_band
```
