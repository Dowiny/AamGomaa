import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useMemo } from "react";
import { useParams, Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { MapPin, Sprout, FileText, ArrowLeft, } from "lucide-react";
import { api } from "@/lib/api";
import { fmtEGPCompact, fmtFeddan, fmtRange, modelLabel, cropLabel, } from "@/lib/format";
import FarmScoreBadge from "@/components/FarmScoreBadge";
import SubScoreRadar from "@/components/SubScoreRadar";
import RiskBandPill from "@/components/RiskBandPill";
import CompletenessMeter from "@/components/CompletenessMeter";
import AIInsightCard, { RedFlagRow } from "@/components/AIInsightCard";
import InvestmentPanel from "@/components/InvestmentPanel";
import RiskOutlookBanner from "@/components/RiskOutlookBanner";
function insightsIncomplete(ins) {
    if (!ins)
        return true;
    if (ins.thesis?.trim())
        return false;
    if (ins.comparables?.trim())
        return false;
    if (ins.red_flags?.length)
        return false;
    if (ins.recommendations?.length)
        return false;
    return true;
}
export default function ListingDetail() {
    const qc = useQueryClient();
    const { listingId = "" } = useParams();
    const detailQ = useQuery({
        queryKey: ["listing", listingId],
        queryFn: () => api.getListing(listingId),
        enabled: !!listingId,
    });
    const completenessQ = useQuery({
        queryKey: ["completeness", listingId],
        queryFn: () => api.getCompleteness(listingId),
        enabled: !!listingId,
    });
    const allListingsQ = useQuery({
        queryKey: ["listings", "active"],
        queryFn: () => api.listListings({ status: "active" }),
    });
    const shouldBootstrapInsights = Boolean(listingId &&
        detailQ.isSuccess &&
        detailQ.data?.farmscore &&
        insightsIncomplete(detailQ.data.insights));
    const insightBootstrapQ = useQuery({
        queryKey: ["insights-bootstrap", listingId],
        queryFn: async () => {
            const bundle = await api.generateInsights(listingId);
            await qc.invalidateQueries({ queryKey: ["listing", listingId] });
            return bundle;
        },
        enabled: shouldBootstrapInsights && !!listingId,
        staleTime: Infinity,
        retry: 1,
    });
    const insightsEff = useMemo(() => {
        const cached = detailQ.data?.insights;
        if (cached && !insightsIncomplete(cached))
            return cached;
        return insightBootstrapQ.data ?? cached ?? null;
    }, [detailQ.data?.insights, insightBootstrapQ.data]);
    if (detailQ.isError) {
        return (_jsxs("div", { className: "container-wide py-16 space-y-3", children: [_jsx("p", { className: "text-risk-speculative font-medium", children: "Could not load this listing." }), _jsxs("p", { className: "text-sm text-mute", children: ["Is the API running and ", _jsx("code", { className: "font-mono text-ink", children: "VITE_BACKEND_URL" }), " correct?"] }), _jsx("pre", { className: "text-xs bg-bg p-3 rounded border border-line overflow-auto max-h-40", children: detailQ.error?.message ?? String(detailQ.error) })] }));
    }
    if (detailQ.isLoading || !detailQ.data) {
        return (_jsx("div", { className: "container-wide py-16 text-center text-mute", children: "Loading listing\u2026" }));
    }
    const { listing, farmscore, documents: documentsRaw } = detailQ.data;
    const documents = documentsRaw ?? [];
    const aiBootstrapping = !!(insightBootstrapQ.isFetching || insightBootstrapQ.isPending || insightBootstrapQ.isLoading);
    const comparables = (allListingsQ.data || [])
        .filter((l) => l.id !== listing.id && (l.governorate === listing.governorate || l.primary_crop === listing.primary_crop))
        .slice(0, 6);
    return (_jsxs("div", { children: [_jsx("section", { className: "bg-surface border-b border-line", children: _jsxs("div", { className: "container-wide py-6", children: [_jsxs(Link, { to: "/marketplace", className: "inline-flex items-center gap-1 text-xs text-mute hover:text-ink mb-3", children: [_jsx(ArrowLeft, { size: 12 }), " Back to marketplace"] }), _jsxs("div", { className: "grid lg:grid-cols-[1fr,360px] gap-8 items-start", children: [_jsxs("div", { children: [_jsxs("div", { className: "relative aspect-[16/9] rounded-card overflow-hidden bg-bg", children: [listing.hero_image_url && (_jsx("img", { src: listing.hero_image_url, alt: listing.name, className: "w-full h-full object-cover" })), _jsxs("div", { className: "absolute top-4 left-4 flex gap-2", children: [farmscore && _jsx(RiskBandPill, { band: farmscore.risk_band, size: "lg" }), _jsxs("span", { className: "badge bg-surface/90 text-ink border border-line", children: [_jsx(MapPin, { size: 11 }), " ", listing.governorate] })] })] }), _jsxs("div", { className: "mt-5", children: [_jsx("h1", { className: "font-display text-4xl text-ink", children: listing.name }), _jsxs("div", { className: "mt-2 flex flex-wrap items-center gap-4 text-sm text-mute", children: [_jsxs("span", { className: "flex items-center gap-1", children: [_jsx(Sprout, { size: 14 }), " ", cropLabel(listing.primary_crop)] }), _jsx("span", { children: "\u00B7" }), _jsx("span", { children: fmtFeddan(listing.land_size_feddan) }), _jsx("span", { children: "\u00B7" }), _jsxs("span", { children: [listing.years_operating, " yrs operating"] }), _jsx("span", { children: "\u00B7" }), _jsx("span", { className: "capitalize", children: listing.current_use_status })] }), listing.description && (_jsx("p", { className: "mt-4 text-sm text-ink leading-relaxed max-w-3xl", children: listing.description })), _jsxs("div", { className: "mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3", children: [_jsx(KeyStat, { label: "Asking / fed", value: fmtEGPCompact(listing.asking_price_egp_per_feddan) }), _jsx(KeyStat, { label: "Total valuation", value: fmtEGPCompact(listing.total_valuation_egp) }), _jsx(KeyStat, { label: "Min investment", value: fmtEGPCompact(listing.min_investment_egp) }), _jsx(KeyStat, { label: "Models", value: (listing.investment_models ?? ["fractional_land"]).map(modelLabel).join(" · ") })] })] })] }), _jsx("div", { className: "space-y-5", children: farmscore && (_jsxs("div", { className: "surface-elevated p-5 text-center", children: [_jsx(FarmScoreBadge, { composite: farmscore.composite_score, std: farmscore.score_std_dev, subScores: farmscore.sub_scores, size: 210 }), _jsx("p", { className: "mt-2 text-xs text-mute italic", children: "Composite score, \u00B1 standard deviation from Bayesian Linear Regression posterior." })] })) })] })] }) }), farmscore && _jsx(RiskOutlookBanner, { listing: listing, farmscore: farmscore }), _jsx("section", { className: "container-wide py-10", children: _jsxs("div", { className: "grid lg:grid-cols-[1fr,360px] gap-8 items-start", children: [_jsxs("div", { className: "space-y-8", children: [farmscore && (_jsxs("div", { className: "surface p-6", children: [_jsx("h2", { className: "text-lg font-medium text-ink mb-1", children: "FarmScore Breakdown" }), _jsx("p", { className: "text-xs text-mute mb-4", children: "Each sub-score is independently computed from declared data + uploaded documents." }), _jsxs("div", { className: "grid md:grid-cols-2 gap-6", children: [_jsx(SubScoreRadar, { sub: farmscore.sub_scores }), _jsxs("div", { className: "space-y-2", children: [Object.entries(farmscore.sub_scores).map(([k, v]) => (_jsx(SubScoreRow, { name: k, value: v }, k))), completenessQ.data && (_jsx("div", { className: "mt-4 pt-4 border-t border-line", children: _jsx(CompletenessMeter, { pct: completenessQ.data.completeness_pct, uploadedRequired: completenessQ.data.uploaded_required, uploadedOptional: completenessQ.data.uploaded_optional, showSlots: false }) }))] })] })] })), _jsxs("div", { className: "flex flex-wrap items-center justify-between gap-2", children: [_jsx("h2", { className: "font-display text-2xl text-ink", children: "AI Due Diligence" }), aiBootstrapping && (_jsx("span", { className: "text-xs text-accent font-medium animate-pulse", children: "Generating via Gemini/Groq (can take ~10\u201340s)" }))] }), _jsxs("div", { className: "grid md:grid-cols-2 gap-5", children: [_jsx(AIInsightCard, { variant: "thesis", generatedAt: insightsEff?.generated_at, children: insightsEff?.thesis ? (_jsx("p", { children: insightsEff.thesis })) : aiBootstrapping ? (_jsx("p", { className: "text-mute italic", children: "Calling LLM providers for thesis narrative\u2026" })) : insightBootstrapQ.isError ? (_jsx("p", { className: "text-risk-speculative text-sm", children: "Could not generate thesis (check Gemini/Groq keys on the backend)." })) : (_jsx("p", { className: "text-mute italic", children: "No thesis cached yet." })) }), _jsx(AIInsightCard, { variant: "red_flags", generatedAt: insightsEff?.generated_at, children: insightsEff && insightsEff.red_flags.length > 0 ? (_jsx("div", { children: insightsEff.red_flags.map((f, i) => (_jsx(RedFlagRow, { ...f }, i))) })) : aiBootstrapping ? (_jsx("p", { className: "text-mute italic", children: "Screening disclosures for red-flag patterns\u2026" })) : (_jsx("p", { className: "text-mute italic", children: "No material red flags identified." })) }), _jsx(AIInsightCard, { variant: "comparables", generatedAt: insightsEff?.generated_at, children: insightsEff?.comparables ? (_jsx("p", { children: insightsEff.comparables })) : aiBootstrapping ? (_jsx("p", { className: "text-mute italic", children: "Synthesizing governorate comps\u2026" })) : (_jsx("p", { className: "text-mute italic", children: "No comparables narrative yet." })) }), _jsx(AIInsightCard, { variant: "recommendations", generatedAt: insightsEff?.generated_at, children: insightsEff && insightsEff.recommendations.length > 0 ? (_jsx("ul", { className: "space-y-2", children: insightsEff.recommendations.map((r, i) => (_jsxs("li", { className: "flex gap-2", children: [_jsx("span", { className: "text-accent", children: "\u2022" }), _jsxs("div", { children: [_jsx("div", { className: "text-ink", children: r.recommendation }), _jsx("div", { className: "text-xs text-mute mt-0.5", children: r.impact })] })] }, i))) })) : aiBootstrapping ? (_jsx("p", { className: "text-mute italic", children: "Drafting landowner playbook items\u2026" })) : (_jsx("p", { className: "text-mute italic", children: "No recommendations available." })) })] }), farmscore && (_jsx(FinancialProjections, { farmscore: farmscore, listing: listing })), _jsxs("div", { className: "surface p-6", children: [_jsx("h2", { className: "text-lg font-medium text-ink mb-1", children: "Document Vault" }), _jsx("p", { className: "text-xs text-mute mb-4", children: "Documents reviewed by the AI scoring + insights engines. Full files available to committed investors." }), documents.length === 0 ? (_jsx("p", { className: "text-sm text-mute italic", children: "No documents uploaded yet." })) : (_jsx("ul", { className: "divide-y divide-line", children: documents.map((d) => (_jsxs("li", { className: "flex items-center gap-3 py-2.5", children: [_jsx(FileText, { size: 16, className: "text-mute" }), _jsxs("div", { className: "flex-1", children: [_jsx("div", { className: "text-sm text-ink", children: d.document_type }), d.ocr_excerpt && (_jsx("div", { className: "text-[11px] text-mute mt-0.5 line-clamp-1", children: d.ocr_excerpt }))] }), _jsx("span", { className: `text-[10px] uppercase tracking-widest font-semibold ${d.upload_status === "verified" ? "text-risk-low" :
                                                            d.upload_status === "flagged" ? "text-risk-speculative" : "text-mute"}`, children: d.upload_status })] }, d.id))) }))] }), comparables.length > 0 && (_jsxs("div", { children: [_jsx("h2", { className: "font-display text-2xl text-ink mb-3", children: "Comparable listings" }), _jsx("div", { className: "grid sm:grid-cols-2 lg:grid-cols-3 gap-4", children: comparables.slice(0, 3).map((c) => (_jsxs(Link, { to: `/listings/${c.id}`, className: "surface p-4 hover:shadow-card transition block", children: [_jsx("div", { className: "text-xs text-mute", children: c.governorate }), _jsx("div", { className: "font-medium text-ink text-sm mt-0.5 truncate", children: c.name }), _jsxs("div", { className: "text-xs text-mute mt-1", children: [fmtFeddan(c.land_size_feddan), " \u00B7 ", fmtEGPCompact(c.asking_price_egp_per_feddan), "/fed"] })] }, c.id))) })] }))] }), _jsx(InvestmentPanel, { listing: listing, farmscore: farmscore })] }) })] }));
}
function KeyStat({ label, value }) {
    return (_jsxs("div", { className: "surface px-3 py-2", children: [_jsx("div", { className: "text-[10px] uppercase tracking-widest text-mute", children: label }), _jsx("div", { className: "text-ink font-medium mt-0.5 numeric", children: value })] }));
}
function SubScoreRow({ name, value }) {
    const niceName = name.charAt(0).toUpperCase() + name.slice(1);
    const v = Number.isFinite(value) ? value : 0;
    const color = v >= 75 ? "#2D7D46" : v >= 60 ? "#D4A017" : v >= 45 ? "#E8620A" : "#C0392B";
    return (_jsxs("div", { children: [_jsxs("div", { className: "flex items-center justify-between text-sm", children: [_jsx("span", { className: "text-ink", children: niceName }), _jsx("span", { className: "numeric font-medium", children: v.toFixed(0) })] }), _jsx("div", { className: "h-1 bg-line rounded-full mt-1 overflow-hidden", children: _jsx("div", { className: "h-full transition-[width] duration-700", style: { width: `${v}%`, background: color } }) })] }));
}
function FinancialProjections({ listing, farmscore }) {
    const hasHybrid = (listing.investment_models ?? []).includes("hybrid");
    return (_jsxs("div", { className: "surface p-6", children: [_jsx("h2", { className: "text-lg font-medium text-ink mb-1", children: "Financial Projections" }), _jsx("p", { className: "text-xs text-mute mb-5", children: "Distribution-based ranges derived from the BLR posterior, governorate appreciation history, and lease data." }), _jsxs("div", { className: "grid sm:grid-cols-3 gap-4", children: [_jsx(ProjBlock, { title: "Annual Cash Yield", range: fmtRange(farmscore.projected_yield_low, farmscore.projected_yield_high) }), _jsx(ProjBlock, { title: "Annual Appreciation", range: fmtRange(farmscore.projected_appreciation_low, farmscore.projected_appreciation_high) }), _jsx(ProjBlock, { title: "Blended IRR (Hybrid)", range: hasHybrid ? fmtRange(farmscore.blended_irr_low, farmscore.blended_irr_high) : "Hybrid model not offered", dim: !hasHybrid })] }), _jsx("p", { className: "text-[11px] text-mute italic mt-4", children: "These are AI-projected ranges, not guarantees. Returns depend on harvest outcomes, market prices, currency, and operational execution." })] }));
}
function ProjBlock({ title, range, dim }) {
    return (_jsxs("div", { className: `rounded-md border border-line p-4 ${dim ? "opacity-50" : ""}`, children: [_jsx("div", { className: "text-[10px] uppercase tracking-widest text-mute", children: title }), _jsx("div", { className: "font-display text-2xl text-ink mt-1 numeric", children: range })] }));
}
