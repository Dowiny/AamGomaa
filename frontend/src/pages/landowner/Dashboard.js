import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Plus, FileText } from "lucide-react";
import { api } from "@/lib/api";
import { usePersona } from "@/lib/mock-user";
import { fmtEGPCompact, fmtFeddan } from "@/lib/format";
import RiskBandPill from "@/components/RiskBandPill";
import FarmScoreBadge from "@/components/FarmScoreBadge";
export default function LandownerDashboard() {
    const [persona] = usePersona();
    const listingsQ = useQuery({
        queryKey: ["listings", "all"],
        queryFn: () => api.listListings(),
    });
    const myListings = (listingsQ.data || []).filter((l) => l.landowner_id === persona.userId);
    // Fall back: show all if no landowner matches (demo convenience)
    const showListings = myListings.length > 0 ? myListings : (listingsQ.data || []).slice(0, 3);
    return (_jsxs("div", { className: "container-wide py-8 space-y-6", children: [_jsxs("header", { className: "flex items-end justify-between gap-3 flex-wrap", children: [_jsxs("div", { children: [_jsx("h1", { className: "font-display text-3xl text-ink", children: "Landowner Dashboard" }), _jsx("p", { className: "text-sm text-mute", children: myListings.length > 0
                                    ? `${myListings.length} of your listings`
                                    : "Preview mode — showing 3 sample listings" })] }), _jsxs(Link, { to: "/landowner/listings/new", className: "btn-primary", children: [_jsx(Plus, { size: 14 }), " New listing"] })] }), _jsx("div", { className: "grid md:grid-cols-2 lg:grid-cols-3 gap-5", children: showListings.map((l) => (_jsx(ListingTile, { listingId: l.id }, l.id))) })] }));
}
function ListingTile({ listingId }) {
    const q = useQuery({ queryKey: ["listing", listingId], queryFn: () => api.getListing(listingId) });
    const completenessQ = useQuery({
        queryKey: ["completeness", listingId],
        queryFn: () => api.getCompleteness(listingId),
    });
    if (!q.data)
        return _jsx("div", { className: "surface p-5 h-40 animate-pulse bg-bg" });
    const { listing, farmscore } = q.data;
    return (_jsxs("div", { className: "surface p-5", children: [_jsxs("div", { className: "flex items-start gap-3", children: [_jsxs("div", { className: "flex-1 min-w-0", children: [_jsx("div", { className: "text-xs text-mute uppercase tracking-wider", children: listing.listing_status }), _jsx("h3", { className: "font-medium text-ink truncate", children: listing.name }), _jsxs("div", { className: "text-xs text-mute", children: [listing.governorate, " \u00B7 ", fmtFeddan(listing.land_size_feddan)] })] }), farmscore && (_jsx(FarmScoreBadge, { composite: farmscore.composite_score, size: 70, showLabel: false, subScores: farmscore.sub_scores }))] }), _jsxs("div", { className: "mt-3 flex items-center gap-2", children: [farmscore && _jsx(RiskBandPill, { band: farmscore.risk_band, size: "sm" }), _jsxs("span", { className: "text-xs text-mute numeric", children: [fmtEGPCompact(listing.raised_so_far_egp), " / ", fmtEGPCompact(listing.target_raise_egp)] })] }), _jsxs("div", { className: "mt-3 text-xs text-mute", children: ["Completeness: ", _jsxs("span", { className: "text-ink numeric", children: [completenessQ.data?.completeness_pct?.toFixed(0) ?? "—", "%"] })] }), _jsxs("div", { className: "mt-4 flex gap-2", children: [_jsx(Link, { to: `/listings/${listing.id}`, className: "btn-ghost flex-1 text-xs", children: "View listing" }), _jsxs(Link, { to: `/landowner/listings/${listing.id}/documents`, className: "btn-ghost flex-1 text-xs", children: [_jsx(FileText, { size: 12 }), " Documents"] })] })] }));
}
