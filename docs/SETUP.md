# Keheilan FarmScore — Setup Guide

## 0. Prerequisites

- **Node.js** 20+ (with npm)
- **Python** 3.11+
- **Git**
- A code editor (VS Code / Cursor recommended)

## 1. Get the three free API keys (~10 min total)

> Maps use OpenStreetMap via Leaflet — no token, no account, no signup. The `VITE_MAPBOX_TOKEN` env var is intentionally left blank.


### A. Google Gemini (primary LLM)
1. Visit **https://aistudio.google.com/**
2. Sign in with any Google account
3. Click **Get API Key → Create API key in new project**
4. Copy the key (starts with `AIzaSy...`)
5. Save it for step 3 below

**Free tier:** 15 req/min, 1M tokens/min, 1500 req/day.

### B. Groq (fallback LLM)
1. Visit **https://console.groq.com/**
2. Sign in with GitHub or Google
3. Go to **API Keys → Create API Key**
4. Copy the key (starts with `gsk_...`)

### C. Supabase (database + storage + auth)
1. Visit **https://supabase.com/** → Start your project → sign in with GitHub
2. Create a new organization, then a new project (pick any region, set a strong DB password)
3. Wait ~2 min for provisioning
4. Go to **Project Settings → API** and copy three values:
   - `Project URL` → `SUPABASE_URL`
   - `anon public` → `SUPABASE_ANON_KEY` (also goes in `VITE_SUPABASE_ANON_KEY`)
   - `service_role secret` → `SUPABASE_SERVICE_ROLE_KEY` (backend only)
5. Go to **SQL Editor** → New query → paste contents of `sql/schema.sql` → Run
6. Go to **Storage** → New bucket → name it `documents` → set to **Private**

## 2. Clone & install

```bash
git clone <your-repo-url>
cd Keheilan
cp .env.example .env
# open .env in your editor and paste the three keys you just collected
```

## 3. Backend setup

```bash
cd backend
python -m venv .venv

# Windows
.venv\Scripts\activate
# macOS / Linux
source .venv/bin/activate

pip install --upgrade pip
pip install -r requirements.txt
```

First-run EasyOCR will lazily download ~100 MB of model weights to `backend/.easyocr_models/`. That's normal.

### Generate mock data + train BLR
```bash
python scripts/generate_mock_data.py
python scripts/train_blr.py
```

This writes:
- `backend/data/mock_egypt_farmland_data.csv` (500 training rows)
- `backend/data/mock_listings.json` (20 demo listings)
- `backend/data/mock_investors.json` / `mock_landowners.json`
- `backend/data/mock_farm_scores.json` (pre-computed scores)
- `backend/data/blr_model_state.json` (trained model weights)

### Seed Supabase (optional — only after creating the project)
```bash
python scripts/seed_supabase.py
```

This pushes the 20 listings + scores + insights into your Supabase tables.

### Start the API
```bash
uvicorn app.main:app --reload --port 8000
```

Visit **http://localhost:8000/docs** for the Swagger UI.

## 4. Frontend setup

```bash
cd ../frontend
npm install
npm run dev
```

Visit **http://localhost:5173**.

## 5. Verify the stack

### Smoke tests
- Open Swagger UI at `http://localhost:8000/docs` → run `GET /listings` → expect 20 items
- Open `http://localhost:5173` → marketplace should render all 20 listings with FarmScore badges
- Click any listing → AI insights should auto-generate (or be cached if you ran `generate_mock_data.py` with `--with-insights`)
- Top-right: persona switcher → flip between Investor / Landowner / Admin views

## 6. Common issues

| Issue | Fix |
|---|---|
| `easyocr` install fails on Windows | `pip install torch --index-url https://download.pytorch.org/whl/cpu` first, then retry |
| `Gemini API: 429` | Free-tier rate limit hit. The orchestrator will auto-fall-back to Groq. |
| `Supabase 400 on insert` | Run `sql/schema.sql` again; ensure all enums exist |
| Leaflet markers missing | Make sure `leaflet/dist/leaflet.css` is imported (handled by `MapView.tsx`); restart `npm run dev` after install |
| `CORS error` | Backend `app/main.py` allows `http://localhost:5173`; if you change the frontend port, update there |

## 7. Production deploy (later)

- **Frontend → Vercel:** push to GitHub, import in Vercel, paste `VITE_*` envs into Vercel settings, auto-deploys
- **Backend → Render:** New Web Service → repo → root dir `backend` → build `pip install -r requirements.txt` → start `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
- **Database:** Supabase is already cloud-hosted — no migration needed
