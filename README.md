# Keheilan FarmScore Marketplace

**AI-first fractional agriculture investment platform for Egyptian farmland.**

A two-sided marketplace where Egyptian landowners list parcels, an AI scoring engine (FarmScore) generates a composite health score with Bayesian confidence intervals, and an AI Insights Engine produces analyst-grade due diligence narratives for investors.

> Hackathon 2026 · Keheilan Asset Management · AISprint

---

## What this is

```
A Vite + React frontend (TypeScript, Tailwind)
  reads/writes via a Supabase database (Postgres + Storage + Auth)
  and calls a FastAPI backend (Python)
    which runs EasyOCR on uploaded PDFs
    which runs a River + NumPy Bayesian Linear Regression model on listing features
    which calls Google Gemini (with Groq fallback) for natural-language insights
  and renders everything on a marketplace + listing detail experience
```

Three personas: **Investor**, **Landowner**, **Admin (minimal)**.
Three investment models: **Fractional Land**, **Farm Operations**, **Hybrid**.

---

## Repository layout

```
Keheilan/
├── frontend/                 Vite + React + TS + Tailwind
│   └── src/
│       ├── pages/            Marketplace, ListingDetail, persona dashboards
│       ├── components/       FarmScoreBadge, AIInsightCard, MapView, etc.
│       └── lib/              api client, supabase client, persona switcher
├── backend/                  FastAPI Python service
│   ├── app/
│   │   ├── farmscore/        Bayesian Linear Regression engine
│   │   ├── insights/         Gemini + Groq orchestrator
│   │   ├── ocr/              EasyOCR runner
│   │   └── routers/          REST API endpoints
│   ├── scripts/              Mock data + Supabase seeders
│   └── data/                 Generated CSV/JSON for demo
├── sql/                      Postgres schema for Supabase
├── docs/                     ARCHITECTURE.md, SETUP.md, DATA_MODEL.md
└── .env.example              All env keys with comments
```

---

## Quick start

```bash
# 1. Copy env, fill in your free-tier keys
cp .env.example .env

# 2. Backend
cd backend
python -m venv .venv
.venv\Scripts\activate                    # Windows
pip install -r requirements.txt
python scripts/generate_mock_data.py      # creates mock CSV + JSON
python scripts/train_blr.py               # trains the initial BLR weights
uvicorn app.main:app --reload --port 8000

# 3. Frontend (new terminal)
cd frontend
npm install
npm run dev                               # opens http://localhost:5173
```

See `docs/SETUP.md` for full instructions, including obtaining the four API keys.

---

## What's working

### Backend (`/backend`)
- ✅ FastAPI with typed Pydantic schemas
- ✅ Bayesian Linear Regression FarmScore engine (closed-form posterior, online updates)
- ✅ Six sub-scores per spec: Soil / Yield / Water / Legal / Climate / Operational
- ✅ Risk band derivation + ROI projection with confidence intervals
- ✅ AI Insights Engine — 4 modules: Thesis · Red Flags · Comparables · Recommendations
- ✅ Gemini 1.5 Flash primary, Groq Llama 3 fallback
- ✅ EasyOCR pipeline for English + Arabic documents
- ✅ Listings / Investments / Documents REST endpoints
- ✅ Mock data generator: 500 training rows + 20 demo listings

### Frontend (`/frontend`)
- ✅ Vite + React 18 + TS, Tailwind earth-tone theme
- ✅ Persona switcher (top right) — flip between Investor / Landowner / Admin without auth
- ✅ Marketplace with FarmScore filter, risk filter, governorate map view
- ✅ Listing Detail page — FarmScore radial chart, sub-score breakdown, AI insights cards, financial projections, document vault
- ✅ Investor portfolio dashboard with mock holdings + distributions
- ✅ Landowner listing wizard (4 steps) + document upload with completeness meter
- ✅ Mock investment flow ("Invest now" → confirmation, no real payment)
- ✅ Admin minimal review queue

---

## Reference platforms

- **AcreTrader** — individual offering page structure, document vaults
- **FarmTogether** — blended return modeling, accreditation tiers, sophisticated filtering

The Keheilan platform differentiates by being **AI-first**: scoring is automatic and probabilistic (BLR with confidence intervals), not manually underwritten.

---

## Key environment variables

```bash
# LLMs (free tiers)
GEMINI_API_KEY=...     # https://aistudio.google.com/
GROQ_API_KEY=...       # https://console.groq.com/

# Supabase (free tier)
SUPABASE_URL=https://xxxx.supabase.co
SUPABASE_ANON_KEY=...               # anon / publishable key
SUPABASE_SERVICE_ROLE_KEY=...       # backend only, never frontend

# Maps: we use OpenStreetMap via Leaflet — no token / signup required.
# VITE_MAPBOX_TOKEN is intentionally empty.

# Backend URL
VITE_BACKEND_URL=http://localhost:8000/
```

See `.env.example` for the full list.

---

## Development

- `docs/SETUP.md` — full setup walkthrough including how to get each free API key
- `docs/ARCHITECTURE.md` — system architecture, data flow, scoring math
- `docs/DATA_MODEL.md` — database schema reference

---

## License

Hackathon project. Not for production use.
