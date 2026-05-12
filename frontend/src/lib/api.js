/**
 * Thin fetch client for the Keheilan FastAPI backend.
 * Sends X-User-Id header (persona switcher) so the backend can identify the
 * "current user" without a real auth token (auth will be added later).
 */
import { getCurrentPersonaUserId } from "./mock-user";
const BASE_URL = (import.meta.env.VITE_BACKEND_URL || "http://localhost:8000").replace(/\/+$/, "");
export class ApiError extends Error {
    status;
    payload;
    constructor(status, payload, message) {
        super(message);
        this.status = status;
        this.payload = payload;
        this.name = "ApiError";
    }
}
async function request(path, init = {}) {
    const url = `${BASE_URL}${path}`;
    const headers = new Headers(init.headers);
    headers.set("Content-Type", "application/json");
    const personaId = getCurrentPersonaUserId();
    if (personaId)
        headers.set("X-User-Id", personaId);
    const res = await fetch(url, { ...init, headers });
    if (!res.ok) {
        const body = await res.text();
        let parsed = body;
        try {
            parsed = JSON.parse(body);
        }
        catch { }
        throw new ApiError(res.status, parsed, `${res.status} ${res.statusText} — ${path}`);
    }
    if (res.status === 204)
        return undefined;
    return res.json();
}
async function requestForm(path, body) {
    const url = `${BASE_URL}${path}`;
    const headers = new Headers();
    const personaId = getCurrentPersonaUserId();
    if (personaId)
        headers.set("X-User-Id", personaId);
    const res = await fetch(url, { method: "POST", headers, body });
    if (!res.ok) {
        const errBody = await res.text();
        throw new ApiError(res.status, errBody, `${res.status} ${res.statusText} — ${path}`);
    }
    return res.json();
}
// ─── API surface ─────────────────────────────────────────────────────────────
export const api = {
    // Listings
    listListings: (params = {}) => {
        const qs = new URLSearchParams();
        Object.entries(params).forEach(([k, v]) => v && qs.set(k, v));
        return request(`/listings${qs.size ? `?${qs.toString()}` : ""}`);
    },
    getListing: (id) => request(`/listings/${id}`),
    /** Create listing draft (landowner persona should set X-User-Id) */
    createListing: (payload) => request(`/listings`, {
        method: "POST",
        body: JSON.stringify(payload),
    }),
    publishListing: (id) => request(`/listings/${id}/publish`, { method: "POST" }),
    getCompleteness: (id) => request(`/listings/${id}/completeness`),
    // FarmScore
    getScore: (listingId) => request(`/score/${listingId}`),
    scorePreliminary: (payload) => request(`/score/preliminary`, { method: "POST", body: JSON.stringify(payload) }),
    scoreFull: (listingId, featureOverrides) => request(`/score/full`, {
        method: "POST",
        body: JSON.stringify({ listing_id: listingId, feature_overrides: featureOverrides ?? null }),
    }),
    modelInfo: () => request(`/score/model/info`),
    // Insights
    generateInsights: (listingId, force = false) => request(`/insights/${listingId}/generate${force ? "?force=true" : ""}`, {
        method: "POST",
    }),
    getInsights: (listingId) => request(`/insights/${listingId}`),
    // Documents
    listDocuments: (listingId) => request(`/documents/listing/${listingId}`),
    uploadDocument: (params) => {
        const fd = new FormData();
        fd.append("listing_id", params.listingId);
        fd.append("document_type", params.documentType);
        fd.append("file", params.file);
        return requestForm(`/documents/upload`, fd);
    },
    ingestDocument: (documentId, fast = false) => request(`/documents/${documentId}/ingest${fast ? "?fast=true" : ""}`, {
        method: "POST",
    }),
    // Investments
    listInvestments: (listingId) => request(`/investments${listingId ? `?listing_id=${listingId}` : ""}`),
    createInvestment: (payload) => request(`/investments`, {
        method: "POST",
        body: JSON.stringify(payload),
    }),
    listDistributions: () => request(`/investments/distributions`),
    // Users
    me: () => request(`/users/me`),
    listUsers: (role) => request(`/users${role ? `?role=${role}` : ""}`),
};
