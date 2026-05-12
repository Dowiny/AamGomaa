/**
 * Thin fetch client for the Keheilan FastAPI backend.
 * Sends X-User-Id header (persona switcher) so the backend can identify the
 * "current user" without a real auth token (auth will be added later).
 */

import { getCurrentPersonaUserId } from "./mock-user";

const BASE_URL = (import.meta.env.VITE_BACKEND_URL || "http://localhost:8000").replace(/\/+$/, "");

export class ApiError extends Error {
  constructor(public status: number, public payload: unknown, message: string) {
    super(message);
    this.name = "ApiError";
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const url = `${BASE_URL}${path}`;
  const headers = new Headers(init.headers);
  headers.set("Content-Type", "application/json");
  const personaId = getCurrentPersonaUserId();
  if (personaId) headers.set("X-User-Id", personaId);

  const res = await fetch(url, { ...init, headers });
  if (!res.ok) {
    const body = await res.text();
    let parsed: unknown = body;
    try {
      parsed = JSON.parse(body);
    } catch {}
    throw new ApiError(res.status, parsed, `${res.status} ${res.statusText} — ${path}`);
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

async function requestForm<T>(path: string, body: FormData): Promise<T> {
  const url = `${BASE_URL}${path}`;
  const headers = new Headers();
  const personaId = getCurrentPersonaUserId();
  if (personaId) headers.set("X-User-Id", personaId);
  const res = await fetch(url, { method: "POST", headers, body });
  if (!res.ok) {
    const errBody = await res.text();
    throw new ApiError(res.status, errBody, `${res.status} ${res.statusText} — ${path}`);
  }
  return res.json() as Promise<T>;
}

// ─── Domain types (subset that the UI uses) ──────────────────────────────────
export type RiskBand = "low" | "moderate" | "high" | "speculative";
export type InvestmentModel = "fractional_land" | "farm_operations" | "hybrid";
export type ListingStatus = "draft" | "pending_review" | "active" | "funded" | "closed";
export type UserRole = "investor" | "landowner" | "admin";

export interface SubScores {
  soil: number;
  yield: number;
  water: number;
  legal: number;
  climate: number;
  operational: number;
}

export interface FarmScore {
  listing_id: string;
  composite_score: number;
  score_std_dev: number;
  sub_scores: SubScores;
  document_completeness_pct: number;
  risk_band: RiskBand;
  projected_yield_low: number | null;
  projected_yield_high: number | null;
  projected_appreciation_low: number | null;
  projected_appreciation_high: number | null;
  blended_irr_low: number | null;
  blended_irr_high: number | null;
  model_version: string;
  scored_at: string;
}

export interface Listing {
  id: string;
  landowner_id: string | null;
  name: string;
  description: string | null;
  governorate: string;
  coordinates_lat: number;
  coordinates_lon: number;
  land_size_feddan: number;
  primary_crop: string;
  secondary_crops: string[];
  years_operating: number;
  current_use_status: "active" | "fallow" | "leased";
  asking_price_egp_per_feddan: number;
  total_valuation_egp: number;
  current_annual_lease_egp: number | null;
  investment_models: InvestmentModel[];
  min_investment_egp: number;
  target_raise_egp: number;
  raised_so_far_egp: number;
  listing_status: ListingStatus;
  hero_image_url: string | null;
  gallery_image_urls: string[];
  created_at?: string | null;
  published_at?: string | null;
  funding_deadline?: string | null;
  feature_vector?: Record<string, number>;
}

export interface RedFlag {
  flag: string;
  severity: "low" | "medium" | "high";
  detail: string;
}

export interface LandownerRecommendation {
  recommendation: string;
  impact: string;
}

export interface InsightsBundle {
  listing_id: string;
  thesis: string | null;
  red_flags: RedFlag[];
  comparables: string | null;
  recommendations: LandownerRecommendation[];
  generated_at: string | null;
}

export interface DocumentInfo {
  id: string;
  listing_id: string;
  document_type: string;
  file_url: string;
  file_size_bytes: number | null;
  mime_type: string | null;
  upload_status: "uploaded" | "processing" | "verified" | "flagged" | "rejected";
  flag_reason: string | null;
  uploaded_at: string;
  processed_at: string | null;
  ocr_excerpt: string | null;
}

export interface CompletenessInfo {
  listing_id: string;
  completeness_pct: number;
  uploaded_required: string[];
  uploaded_optional: string[];
  missing_required: string[];
  missing_optional: string[];
}

export interface Investment {
  id: string;
  investor_id: string;
  listing_id: string;
  amount_egp: number;
  units: number;
  ownership_pct: number;
  investment_model: InvestmentModel;
  status: "pending" | "committed" | "active" | "exited";
  created_at: string;
  committed_at: string | null;
}

export interface Distribution {
  id: string;
  listing_id: string;
  investor_id: string;
  amount_egp: number;
  distribution_type: "yield" | "appreciation" | "principal";
  period: string | null;
  paid_at: string;
}

export interface ListingDetailResponse {
  listing: Listing;
  farmscore: FarmScore | null;
  insights: InsightsBundle | null;
  documents: DocumentInfo[];
}

export interface UserBrief {
  id: string;
  full_name: string;
  email: string;
  role: UserRole;
  kyc_status: string;
  governorate?: string;
  investor_classification?: "retail" | "accredited";
  avatar_url?: string;
}

// ─── API surface ─────────────────────────────────────────────────────────────
export const api = {
  // Listings
  listListings: (params: { status?: string; governorate?: string; primary_crop?: string } = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => v && qs.set(k, v));
    return request<Listing[]>(`/listings${qs.size ? `?${qs.toString()}` : ""}`);
  },
  getListing: (id: string) => request<ListingDetailResponse>(`/listings/${id}`),

  /** Create listing draft (landowner persona should set X-User-Id) */
  createListing: (payload: {
    name: string;
    description?: string | null;
    governorate: string;
    coordinates_lat: number;
    coordinates_lon: number;
    land_size_feddan: number;
    primary_crop: string;
    secondary_crops?: string[];
    years_operating?: number;
    current_use_status?: "active" | "fallow" | "leased";
    asking_price_egp_per_feddan: number;
    total_valuation_egp: number;
    current_annual_lease_egp?: number | null;
    investment_models?: InvestmentModel[];
    min_investment_egp: number;
    target_raise_egp: number;
    funding_deadline?: string | null;
    feature_vector: Record<string, number>;
  }) =>
    request<Listing>(`/listings`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  publishListing: (id: string) => request<Listing>(`/listings/${id}/publish`, { method: "POST" }),
  getCompleteness: (id: string) => request<CompletenessInfo>(`/listings/${id}/completeness`),

  // FarmScore
  getScore: (listingId: string) => request<FarmScore | null>(`/score/${listingId}`),
  scorePreliminary: (payload: unknown) =>
    request<FarmScore>(`/score/preliminary`, { method: "POST", body: JSON.stringify(payload) }),
  scoreFull: (listingId: string, featureOverrides?: Record<string, number>) =>
    request<FarmScore>(`/score/full`, {
      method: "POST",
      body: JSON.stringify({ listing_id: listingId, feature_overrides: featureOverrides ?? null }),
    }),
  modelInfo: () => request<{ version: string; n_samples: number }>(`/score/model/info`),

  // Insights
  generateInsights: (listingId: string, force = false) =>
    request<InsightsBundle>(`/insights/${listingId}/generate${force ? "?force=true" : ""}`, {
      method: "POST",
    }),
  getInsights: (listingId: string) => request<InsightsBundle>(`/insights/${listingId}`),

  // Documents
  listDocuments: (listingId: string) =>
    request<DocumentInfo[]>(`/documents/listing/${listingId}`),
  uploadDocument: (params: { listingId: string; documentType: string; file: File }) => {
    const fd = new FormData();
    fd.append("listing_id", params.listingId);
    fd.append("document_type", params.documentType);
    fd.append("file", params.file);
    return requestForm<DocumentInfo>(`/documents/upload`, fd);
  },
  ingestDocument: (documentId: string, fast = false) =>
    request<DocumentInfo>(`/documents/${documentId}/ingest${fast ? "?fast=true" : ""}`, {
      method: "POST",
    }),

  // Investments
  listInvestments: (listingId?: string) =>
    request<Investment[]>(`/investments${listingId ? `?listing_id=${listingId}` : ""}`),
  createInvestment: (payload: {
    listing_id: string;
    amount_egp: number;
    investment_model: InvestmentModel;
  }) =>
    request<Investment>(`/investments`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  listDistributions: () => request<Distribution[]>(`/investments/distributions`),

  // Users
  me: () => request<UserBrief>(`/users/me`),
  listUsers: (role?: UserRole) =>
    request<UserBrief[]>(`/users${role ? `?role=${role}` : ""}`),
};
