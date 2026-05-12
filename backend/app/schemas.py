"""Shared Pydantic schemas for API I/O."""

from __future__ import annotations
from datetime import datetime
from typing import Any, Literal, Optional
from uuid import UUID

from pydantic import BaseModel, Field, field_validator


# ─── Enums (as Literal types for OpenAPI cleanliness) ─────────────────────────
UserRole = Literal["investor", "landowner", "admin"]
KycStatus = Literal["not_started", "pending", "verified", "rejected"]
ListingStatus = Literal["draft", "pending_review", "active", "funded", "closed"]
InvestmentModel = Literal["fractional_land", "farm_operations", "hybrid"]
InvestmentStatus = Literal["pending", "committed", "active", "exited"]
RiskBand = Literal["low", "moderate", "high", "speculative"]
InsightModule = Literal["thesis", "red_flags", "comparables", "recommendations"]

DocumentType = Literal[
    "D1_title_deed", "D2_title_search", "D3_tax_records", "D4_property_survey",
    "D5_soil_map", "D6_yield_history", "D7_lease_agreement", "D8_owner_identity",
    "D9_active_use_declaration",
    "O1_env_assessment", "O2_water_rights", "O3_irrigation_map",
    "O4_soil_test", "O5_pesticide_records", "O6_water_quality",
    "O7_organic_cert", "O8_past_land_use",
]
DocumentStatus = Literal["uploaded", "processing", "verified", "flagged", "rejected"]


REQUIRED_DOC_TYPES = [
    "D1_title_deed", "D2_title_search", "D3_tax_records", "D4_property_survey",
    "D5_soil_map", "D6_yield_history", "D8_owner_identity", "D9_active_use_declaration",
]
OPTIONAL_DOC_TYPES = [
    "D7_lease_agreement",
    "O1_env_assessment", "O2_water_rights", "O3_irrigation_map",
    "O4_soil_test", "O5_pesticide_records", "O6_water_quality",
    "O7_organic_cert", "O8_past_land_use",
]


# ─── Feature vector ───────────────────────────────────────────────────────────
class FeatureVector(BaseModel):
    """15-dim feature vector per BLR spec."""
    x1_soil_grade: float = Field(ge=0, le=5)
    x2_crop_productivity_idx: float = Field(ge=0, le=6)
    x3_yield_consistency: float = Field(ge=0, le=5)
    x4_avg_yield: float = Field(ge=0)
    x5_water_source_type: float = Field(ge=0, le=4)
    x6_irrigation_pct: float = Field(ge=0, le=100)
    x7_legal_status: float = Field(ge=0, le=1)
    x8_env_risk_flag: float = Field(ge=0, le=1)
    x9_years_operation: float = Field(ge=0)
    x10_doc_completeness_pct: float = Field(ge=0, le=100)
    x11_aridity_index: float = Field(ge=0, le=1)
    x12_distance_water_km: float = Field(ge=0)
    x13_log_size: float
    x14_leased: float = Field(ge=0, le=1)
    x15_crop_diversity: float = Field(ge=0)


# ─── FarmScore ────────────────────────────────────────────────────────────────
class SubScores(BaseModel):
    soil: float
    yield_: float = Field(alias="yield")
    water: float
    legal: float
    climate: float
    operational: float

    model_config = {"populate_by_name": True}


class FarmScore(BaseModel):
    listing_id: UUID | str
    composite_score: float
    score_std_dev: float
    sub_scores: SubScores
    document_completeness_pct: float
    risk_band: RiskBand

    projected_yield_low: Optional[float] = None
    projected_yield_high: Optional[float] = None
    projected_appreciation_low: Optional[float] = None
    projected_appreciation_high: Optional[float] = None
    blended_irr_low: Optional[float] = None
    blended_irr_high: Optional[float] = None

    feature_vector: Optional[dict[str, float]] = None
    model_version: str = "v0.1-mock"
    scored_at: datetime


class ScoreRequest(BaseModel):
    """Request to score either preliminary (declared data only) or full (with docs)."""
    listing_id: Optional[str] = None
    feature_vector: FeatureVector
    governorate: str
    primary_crop: str
    annual_lease_egp: Optional[float] = None
    total_valuation_egp: Optional[float] = None
    investment_models: list[InvestmentModel] = Field(default_factory=lambda: ["fractional_land"])
    preliminary: bool = False


# ─── AI Insights ──────────────────────────────────────────────────────────────
class RedFlag(BaseModel):
    flag: str
    severity: Literal["low", "medium", "high"]
    detail: str


class LandownerRecommendation(BaseModel):
    recommendation: str
    impact: str


class AIInsight(BaseModel):
    listing_id: UUID | str
    module: InsightModule
    content: Any
    llm_provider: str
    llm_model: str
    generated_at: datetime
    doc_hash: Optional[str] = None


class InsightsBundle(BaseModel):
    """All 4 modules for a listing."""
    listing_id: UUID | str
    thesis: Optional[str] = None
    red_flags: list[RedFlag] = Field(default_factory=list)
    comparables: Optional[str] = None
    recommendations: list[LandownerRecommendation] = Field(default_factory=list)
    generated_at: Optional[datetime] = None


# ─── Listings ─────────────────────────────────────────────────────────────────
class ListingBase(BaseModel):
    name: str
    description: Optional[str] = None
    governorate: str
    coordinates_lat: float
    coordinates_lon: float
    land_size_feddan: float
    primary_crop: str
    secondary_crops: list[str] = Field(default_factory=list)
    years_operating: int = 0
    current_use_status: Literal["active", "fallow", "leased"] = "active"
    asking_price_egp_per_feddan: float
    total_valuation_egp: float
    current_annual_lease_egp: Optional[float] = None
    investment_models: list[InvestmentModel] = Field(default_factory=lambda: ["fractional_land"])
    min_investment_egp: float = 5000
    target_raise_egp: float
    funding_deadline: Optional[datetime] = None
    feature_vector: Optional[dict[str, Any]] = None


class Listing(ListingBase):
    id: str
    landowner_id: Optional[str] = None
    raised_so_far_egp: float = 0
    listing_status: ListingStatus = "draft"
    hero_image_url: Optional[str] = None
    gallery_image_urls: list[str] = Field(default_factory=list)
    boundary_geojson: Optional[dict[str, Any]] = None
    created_at: Optional[datetime] = None
    published_at: Optional[datetime] = None


class ListingDetail(BaseModel):
    """Full listing view with farmscore + insights + comparables."""
    listing: Listing
    farmscore: Optional[FarmScore] = None
    insights: Optional[InsightsBundle] = None
    documents: list["DocumentInfo"] = Field(default_factory=list)


# ─── Documents ────────────────────────────────────────────────────────────────
class DocumentInfo(BaseModel):
    id: str
    listing_id: str
    document_type: DocumentType
    file_url: str
    file_size_bytes: Optional[int] = None
    mime_type: Optional[str] = None
    upload_status: DocumentStatus
    flag_reason: Optional[str] = None
    uploaded_at: datetime
    processed_at: Optional[datetime] = None
    ocr_excerpt: Optional[str] = None


class CompletenessInfo(BaseModel):
    listing_id: str
    completeness_pct: float
    uploaded_required: list[DocumentType]
    uploaded_optional: list[DocumentType]
    missing_required: list[DocumentType]
    missing_optional: list[DocumentType]


# ─── Investments ──────────────────────────────────────────────────────────────
class InvestmentRequest(BaseModel):
    listing_id: str
    amount_egp: float = Field(gt=0)
    investment_model: InvestmentModel


class Investment(BaseModel):
    id: str
    investor_id: str
    listing_id: str
    amount_egp: float
    units: float
    ownership_pct: float
    investment_model: InvestmentModel
    status: InvestmentStatus
    created_at: datetime
    committed_at: Optional[datetime] = None


class Distribution(BaseModel):
    id: Optional[str] = None
    listing_id: str
    investor_id: Optional[str] = None
    amount_egp: float
    distribution_type: Literal["yield", "appreciation", "principal"]
    period: Optional[str] = None
    paid_at: datetime
    annual_yield_realized_pct: Optional[float] = None


# ─── Users ────────────────────────────────────────────────────────────────────
class UserBrief(BaseModel):
    id: str
    full_name: str
    email: str
    role: UserRole
    kyc_status: KycStatus
    governorate: Optional[str] = None
    investor_classification: Optional[Literal["retail", "accredited"]] = None
    avatar_url: Optional[str] = None


# ─── Comparables ──────────────────────────────────────────────────────────────
class Comparable(BaseModel):
    listing_id: str
    name: str
    governorate: str
    primary_crop: str
    farmscore: float
    asking_price_egp_per_feddan: float
    similarity_score: float


# Resolve forward refs
ListingDetail.model_rebuild()
