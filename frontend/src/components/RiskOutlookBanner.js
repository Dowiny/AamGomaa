import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { fmtRange } from "@/lib/format";
import RiskBandPill from "@/components/RiskBandPill";
import { AlertTriangle, Gauge, TrendingUp } from "lucide-react";
function bandNarrative(band) {
    switch (band) {
        case "low":
            return "Model inputs and document coverage point to comparatively stable agronomic and entitlement risk. Return bands are narrower; execution and market price shocks remain.";
        case "moderate":
            return "Balanced agronomic/regulatory exposures typical of Egyptian Nile-adjacent operations. Yield and valuation outcomes have meaningful dispersion.";
        case "high":
            return "Sub-scores imply elevated agronomic or legal/water exposures. Investor capital should sized with wider downside allowances.";
        case "speculative":
            return "Sparse documentation, weak water entitlement, or high environmental flags drive wide forecast intervals—treat IRR/yield projections as illustrative only.";
        default:
            return "";
    }
}
export default function RiskOutlookBanner({ listing, farmscore }) {
    const hasHybrid = (listing.investment_models ?? []).includes("hybrid");
    const std = Number.isFinite(farmscore.score_std_dev) ? farmscore.score_std_dev : 0;
    const docPct = Number.isFinite(farmscore.document_completeness_pct)
        ? farmscore.document_completeness_pct
        : 0;
    const horizon = "~12–36 month operating horizon assumed for headline ranges.";
    return (_jsx("section", { className: "bg-surface border-b border-line", children: _jsxs("div", { className: "container-wide py-5", children: [_jsxs("div", { className: "flex flex-wrap items-start justify-between gap-4", children: [_jsxs("div", { children: [_jsxs("h2", { className: "font-display text-xl text-ink flex items-center gap-2", children: [_jsx(Gauge, { size: 22, className: "text-accent" }), " Risk & return outlook"] }), _jsxs("p", { className: "text-xs text-mute mt-1 max-w-3xl", children: ["Probabilistic ranges from FarmScore BLR posterior + lease / appreciation priors\u2014not guaranteed cash flows. Forecast uncertainty \u00B1", std.toFixed(1), " points around the composite."] })] }), _jsx(RiskBandPill, { band: farmscore.risk_band, size: "lg" })] }), _jsxs("p", { className: "text-sm text-ink mt-4 flex gap-2", children: [_jsx(AlertTriangle, { size: 16, className: "text-accent shrink-0 mt-0.5" }), _jsx("span", { children: bandNarrative(farmscore.risk_band) })] }), _jsxs("div", { className: "grid sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-5", children: [_jsx(OutlookStat, { label: "Cash yield outlook (annual %)", value: fmtRange(farmscore.projected_yield_low, farmscore.projected_yield_high), detail: "Lease / gross-receipt share implied yield channel before currency." }), _jsx(OutlookStat, { label: "Capital growth outlook (CAGR %)", value: fmtRange(farmscore.projected_appreciation_low, farmscore.projected_appreciation_high), detail: horizon }), _jsx(OutlookStat, { label: "Blended return (Hybrid only)", value: hasHybrid ? fmtRange(farmscore.blended_irr_low, farmscore.blended_irr_high) : "Offered models only", detail: hasHybrid ? "Sum of illustrative yield + appreciation paths for hybrid parcels." : "Select hybrid model to populate." }), _jsx(OutlookStat, { label: "Document coverage", value: `${docPct.toFixed(0)}%`, detail: "Low coverage widens credible intervals\u2014the AI Insights module flags specifics." })] }), _jsxs("p", { className: "text-[11px] text-mute mt-4 flex items-center gap-1", children: [_jsx(TrendingUp, { size: 12 }), " Egyptians agriculture faces policy, subsidy, FX, water allocation, and climate volatility\u2014size positions accordingly."] })] }) }));
}
function OutlookStat({ label, value, detail }) {
    return (_jsxs("div", { className: "rounded-lg border border-line bg-bg/40 px-3 py-2.5", children: [_jsx("div", { className: "text-[10px] uppercase tracking-widest text-mute", children: label }), _jsx("div", { className: "font-display text-xl text-ink mt-0.5 numeric", children: value }), _jsx("p", { className: "text-[11px] text-mute mt-1 leading-snug", children: detail })] }));
}
