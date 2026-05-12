"""
Hybrid data store.

When Supabase is configured (real keys in .env), it talks to Supabase.
When not configured (placeholder env values), it falls back to the local
mock JSON files in backend/data/. This keeps the demo fully runnable
without a Supabase account.

All access goes through `Store` so callers don't need to know which
backend is active.
"""

from __future__ import annotations
import json
import threading
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Optional
from uuid import uuid4

from .config import get_settings


class _MockBackend:
    """In-memory + file-persisted mock backend."""

    def __init__(self, data_dir: Path) -> None:
        self.data_dir = data_dir
        self._lock = threading.RLock()
        self.listings: list[dict] = self._load_json("mock_listings.json")
        self.farm_scores: list[dict] = self._load_json("mock_farm_scores.json")
        self.investors: list[dict] = self._load_json("mock_investors.json")
        self.landowners: list[dict] = self._load_json("mock_landowners.json")
        self.distributions: list[dict] = self._load_json("mock_distributions.json")
        self.investments: list[dict] = self._load_json("mock_investments.json", default=[])
        self.documents: list[dict] = self._load_json("mock_documents.json", default=[])
        self.insights: list[dict] = self._load_json("mock_ai_insights.json", default=[])
        self.governorate_stats: dict = self._load_json("egypt_governorate_stats.json", default={})

    def _load_json(self, name: str, default: Any = None):
        path = self.data_dir / name
        if not path.exists():
            return default if default is not None else []
        try:
            return json.loads(path.read_text(encoding="utf-8"))
        except Exception:
            return default if default is not None else []

    def _save_json(self, name: str, payload: Any) -> None:
        path = self.data_dir / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(json.dumps(payload, indent=2, ensure_ascii=False, default=str), encoding="utf-8")

    # ─── Listings ─────────────────────────────────────────────────────────────
    def list_listings(self, *, status: Optional[str] = None, governorate: Optional[str] = None,
                      crop: Optional[str] = None) -> list[dict]:
        with self._lock:
            rows = self.listings
            if status:
                rows = [r for r in rows if r.get("listing_status") == status]
            if governorate:
                rows = [r for r in rows if r.get("governorate") == governorate]
            if crop:
                rows = [r for r in rows if r.get("primary_crop") == crop]
            return [dict(r) for r in rows]

    def get_listing(self, listing_id: str) -> Optional[dict]:
        with self._lock:
            for r in self.listings:
                if r.get("id") == listing_id:
                    return dict(r)
            return None

    def upsert_listing(self, listing: dict) -> dict:
        with self._lock:
            for i, r in enumerate(self.listings):
                if r.get("id") == listing.get("id"):
                    self.listings[i] = listing
                    break
            else:
                if not listing.get("id"):
                    listing["id"] = str(uuid4())
                listing.setdefault("created_at", datetime.now(timezone.utc).isoformat())
                self.listings.append(listing)
            self._save_json("mock_listings.json", self.listings)
            return dict(listing)

    # ─── FarmScores ───────────────────────────────────────────────────────────
    def get_farmscore(self, listing_id: str) -> Optional[dict]:
        with self._lock:
            for r in self.farm_scores:
                if r.get("listing_id") == listing_id:
                    return dict(r)
            return None

    def upsert_farmscore(self, score: dict) -> dict:
        with self._lock:
            for i, r in enumerate(self.farm_scores):
                if r.get("listing_id") == score.get("listing_id"):
                    self.farm_scores[i] = score
                    break
            else:
                self.farm_scores.append(score)
            self._save_json("mock_farm_scores.json", self.farm_scores)
            return dict(score)

    # ─── Insights ─────────────────────────────────────────────────────────────
    def get_insights_for_listing(self, listing_id: str) -> list[dict]:
        with self._lock:
            return [dict(r) for r in self.insights if r.get("listing_id") == listing_id]

    def upsert_insight(self, insight: dict) -> dict:
        with self._lock:
            for i, r in enumerate(self.insights):
                if r.get("listing_id") == insight.get("listing_id") and r.get("module") == insight.get("module"):
                    self.insights[i] = insight
                    break
            else:
                self.insights.append(insight)
            self._save_json("mock_ai_insights.json", self.insights)
            return dict(insight)

    # ─── Documents ────────────────────────────────────────────────────────────
    def list_documents_for_listing(self, listing_id: str) -> list[dict]:
        with self._lock:
            return [dict(r) for r in self.documents if r.get("listing_id") == listing_id]

    def upsert_document(self, doc: dict) -> dict:
        with self._lock:
            for i, r in enumerate(self.documents):
                if r.get("id") == doc.get("id"):
                    self.documents[i] = doc
                    break
            else:
                if not doc.get("id"):
                    doc["id"] = str(uuid4())
                doc.setdefault("uploaded_at", datetime.now(timezone.utc).isoformat())
                self.documents.append(doc)
            self._save_json("mock_documents.json", self.documents)
            return dict(doc)

    # ─── Investments ──────────────────────────────────────────────────────────
    def list_investments(self, *, investor_id: Optional[str] = None,
                         listing_id: Optional[str] = None) -> list[dict]:
        with self._lock:
            rows = self.investments
            if investor_id:
                rows = [r for r in rows if r.get("investor_id") == investor_id]
            if listing_id:
                rows = [r for r in rows if r.get("listing_id") == listing_id]
            return [dict(r) for r in rows]

    def create_investment(self, inv: dict) -> dict:
        with self._lock:
            if not inv.get("id"):
                inv["id"] = str(uuid4())
            inv.setdefault("created_at", datetime.now(timezone.utc).isoformat())
            self.investments.append(inv)
            self._save_json("mock_investments.json", self.investments)
            for i, r in enumerate(self.listings):
                if r.get("id") == inv.get("listing_id"):
                    self.listings[i]["raised_so_far_egp"] = (
                        (self.listings[i].get("raised_so_far_egp") or 0) + inv["amount_egp"]
                    )
                    self._save_json("mock_listings.json", self.listings)
                    break
            return dict(inv)

    # ─── Users ────────────────────────────────────────────────────────────────
    def get_user(self, user_id: str) -> Optional[dict]:
        with self._lock:
            for r in self.investors + self.landowners:
                if r.get("user_id") == user_id or r.get("id") == user_id:
                    out = dict(r)
                    out["id"] = out.get("user_id") or out.get("id")
                    return out
            return None

    def list_users(self, role: Optional[str] = None) -> list[dict]:
        with self._lock:
            rows = (self.investors if role == "investor" else
                    self.landowners if role == "landowner" else
                    self.investors + self.landowners)
            return [{"id": r.get("user_id") or r.get("id"), **r} for r in rows]

    # ─── Distributions ────────────────────────────────────────────────────────
    def list_distributions(self, *, investor_id: Optional[str] = None,
                           listing_id: Optional[str] = None) -> list[dict]:
        with self._lock:
            rows = self.distributions
            if investor_id:
                rows = [r for r in rows if r.get("investor_id") == investor_id]
            if listing_id:
                rows = [r for r in rows if r.get("listing_id") == listing_id]
            return [dict(r) for r in rows]


class _SupabaseBackend:
    """Live Supabase backend (used when env keys are real)."""

    def __init__(self, url: str, service_role_key: str) -> None:
        from supabase import create_client
        self.client = create_client(url, service_role_key)

    def _q(self, table: str):
        return self.client.table(table)

    def list_listings(self, *, status=None, governorate=None, crop=None):
        q = self._q("listings").select("*")
        if status: q = q.eq("listing_status", status)
        if governorate: q = q.eq("governorate", governorate)
        if crop: q = q.eq("primary_crop", crop)
        return q.execute().data or []

    def get_listing(self, listing_id):
        r = self._q("listings").select("*").eq("id", listing_id).limit(1).execute()
        return (r.data or [None])[0]

    def upsert_listing(self, listing):
        payload = dict(listing)
        if "feature_vector" in payload:
            fv = payload.pop("feature_vector")
            if fv is not None:
                payload["feature_vector_json"] = fv
        r = self._q("listings").upsert(payload).execute()
        return (r.data or [payload])[0]

    def get_farmscore(self, listing_id):
        r = (self._q("farm_scores").select("*")
             .eq("listing_id", listing_id).order("scored_at", desc=True).limit(1).execute())
        return (r.data or [None])[0]

    def upsert_farmscore(self, score):
        r = self._q("farm_scores").upsert(score, on_conflict="listing_id,scored_at").execute()
        return (r.data or [score])[0]

    def get_insights_for_listing(self, listing_id):
        return self._q("ai_insights").select("*").eq("listing_id", listing_id).execute().data or []

    def upsert_insight(self, insight):
        r = self._q("ai_insights").upsert(insight, on_conflict="listing_id,module").execute()
        return (r.data or [insight])[0]

    def list_documents_for_listing(self, listing_id):
        return self._q("documents").select("*").eq("listing_id", listing_id).execute().data or []

    def upsert_document(self, doc):
        r = self._q("documents").upsert(doc).execute()
        return (r.data or [doc])[0]

    def list_investments(self, *, investor_id=None, listing_id=None):
        q = self._q("investments").select("*")
        if investor_id: q = q.eq("investor_id", investor_id)
        if listing_id: q = q.eq("listing_id", listing_id)
        return q.execute().data or []

    def create_investment(self, inv):
        r = self._q("investments").insert(inv).execute()
        out = (r.data or [inv])[0]
        lid = inv.get("listing_id")
        if lid:
            listing = self.get_listing(lid)
            if listing:
                raised = float(listing.get("raised_so_far_egp") or 0) + float(inv["amount_egp"])
                self._q("listings").update({"raised_so_far_egp": raised}).eq("id", lid).execute()
        return out

    def get_user(self, user_id):
        r = (
            self._q("user_profiles")
            .select("*, users(role, kyc_status, email)")
            .eq("user_id", user_id)
            .limit(1)
            .execute()
        )
        row = (r.data or [None])[0]
        if not row:
            return None
        uinfo = row.get("users") or {}
        return {
            "user_id": row.get("user_id"),
            "id": row.get("user_id"),
            "full_name": row.get("full_name", ""),
            "email": uinfo.get("email"),
            "role": uinfo.get("role"),
            "kyc_status": uinfo.get("kyc_status"),
            "governorate": row.get("governorate"),
            "investor_classification": row.get("investor_classification"),
            "risk_profile_json": row.get("risk_profile_json"),
        }

    def list_users(self, role=None):
        q = self._q("users").select("*, user_profiles(*)")
        if role:
            q = q.eq("role", role)
        rows = q.execute().data or []
        out = []
        for r in rows:
            prof = r.get("user_profiles")
            if isinstance(prof, list):
                prof = prof[0] if prof else {}
            elif prof is None or not isinstance(prof, dict):
                prof = {}
            out.append({
                "id": r.get("id"),
                "user_id": r.get("id"),
                "email": r.get("email"),
                "full_name": prof.get("full_name", ""),
                "role": r.get("role"),
                "kyc_status": r.get("kyc_status"),
                "governorate": prof.get("governorate"),
                "investor_classification": prof.get("investor_classification"),
                "risk_profile_json": prof.get("risk_profile_json"),
            })
        return out

    def list_distributions(self, *, investor_id=None, listing_id=None):
        q = self._q("distributions").select("*")
        if investor_id: q = q.eq("investor_id", investor_id)
        if listing_id: q = q.eq("listing_id", listing_id)
        return q.execute().data or []


class Store:
    """Singleton facade. Chooses backend at startup based on env."""

    _instance: "Store | None" = None
    _lock = threading.Lock()

    def __new__(cls) -> "Store":
        with cls._lock:
            if cls._instance is None:
                inst = super().__new__(cls)
                settings = get_settings()
                if settings.supabase_configured:
                    try:
                        inst._backend = _SupabaseBackend(settings.supabase_url, settings.supabase_service_role_key)
                        inst._mode = "supabase"
                    except Exception as e:
                        print(f"[Store] Supabase init failed ({e}); falling back to mock backend")
                        inst._backend = _MockBackend(settings.data_dir)
                        inst._mode = "mock"
                else:
                    inst._backend = _MockBackend(settings.data_dir)
                    inst._mode = "mock"
                cls._instance = inst
            return cls._instance

    @property
    def mode(self) -> str:
        return self._mode  # type: ignore[attr-defined]

    def __getattr__(self, name: str):
        return getattr(self._backend, name)


def get_store() -> Store:
    return Store()
