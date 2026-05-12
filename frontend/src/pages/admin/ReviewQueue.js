import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { ShieldCheck, FileWarning, Activity } from "lucide-react";
import { api } from "@/lib/api";
import { fmtEGPCompact } from "@/lib/format";
export default function AdminReviewQueue() {
    const listingsQ = useQuery({
        queryKey: ["listings", "all"],
        queryFn: () => api.listListings(),
    });
    const modelInfoQ = useQuery({
        queryKey: ["model", "info"],
        queryFn: () => api.modelInfo(),
    });
    const all = listingsQ.data || [];
    const pending = all.filter((l) => l.listing_status === "pending_review" || l.listing_status === "draft");
    const active = all.filter((l) => l.listing_status === "active");
    const flagged = [];
    return (_jsxs("div", { className: "container-wide py-8 space-y-6", children: [_jsxs("header", { children: [_jsx("h1", { className: "font-display text-3xl text-ink", children: "Admin Review Queue" }), _jsx("p", { className: "text-sm text-mute", children: "Minimal admin surface for the demo: listings needing review and model status." })] }), _jsxs("div", { className: "grid sm:grid-cols-3 gap-4", children: [_jsx(Kpi, { icon: Activity, label: "Pending review", value: pending.length.toString() }), _jsx(Kpi, { icon: ShieldCheck, label: "Active listings", value: active.length.toString() }), _jsx(Kpi, { icon: FileWarning, label: "Flagged documents", value: flagged.length.toString() })] }), _jsxs("section", { className: "surface p-5", children: [_jsx("h2", { className: "text-base font-medium text-ink mb-3", children: "Model status" }), modelInfoQ.data ? (_jsxs("dl", { className: "grid sm:grid-cols-3 gap-3 text-sm", children: [_jsx(KV, { k: "Version", children: modelInfoQ.data.version }), _jsx(KV, { k: "Training samples", children: modelInfoQ.data.n_samples }), _jsx(KV, { k: "Status", children: "Healthy" })] })) : (_jsx("p", { className: "text-mute text-sm", children: "Loading model info\u2026" }))] }), _jsxs("section", { className: "surface p-5", children: [_jsx("h2", { className: "text-base font-medium text-ink mb-3", children: "Listings pending review" }), pending.length === 0 ? (_jsx("p", { className: "text-sm text-mute italic", children: "No listings pending review." })) : (_jsxs("table", { className: "w-full text-sm", children: [_jsx("thead", { children: _jsxs("tr", { className: "text-left text-xs text-mute uppercase tracking-wider border-b border-line", children: [_jsx("th", { className: "py-2", children: "Listing" }), _jsx("th", { children: "Governorate" }), _jsx("th", { children: "Target raise" }), _jsx("th", { children: "Status" }), _jsx("th", {})] }) }), _jsx("tbody", { className: "divide-y divide-line", children: pending.map((l) => (_jsxs("tr", { children: [_jsx("td", { className: "py-2", children: l.name }), _jsx("td", { className: "text-xs text-mute", children: l.governorate }), _jsx("td", { className: "numeric", children: fmtEGPCompact(l.target_raise_egp) }), _jsx("td", { className: "text-xs uppercase tracking-wider text-accent", children: l.listing_status }), _jsx("td", { children: _jsx(Link, { to: `/listings/${l.id}`, className: "text-xs text-primary hover:underline", children: "Open \u2192" }) })] }, l.id))) })] }))] }), _jsxs("section", { className: "surface p-5", children: [_jsx("h2", { className: "text-base font-medium text-ink mb-3", children: "All active listings" }), _jsxs("table", { className: "w-full text-sm", children: [_jsx("thead", { children: _jsxs("tr", { className: "text-left text-xs text-mute uppercase tracking-wider border-b border-line", children: [_jsx("th", { className: "py-2", children: "Listing" }), _jsx("th", { children: "Governorate" }), _jsx("th", { children: "Crop" }), _jsx("th", { children: "Target" }), _jsx("th", { children: "Raised" }), _jsx("th", {})] }) }), _jsx("tbody", { className: "divide-y divide-line", children: active.map((l) => (_jsxs("tr", { children: [_jsx("td", { className: "py-2", children: l.name }), _jsx("td", { className: "text-xs text-mute", children: l.governorate }), _jsx("td", { className: "text-xs", children: l.primary_crop }), _jsx("td", { className: "numeric", children: fmtEGPCompact(l.target_raise_egp) }), _jsx("td", { className: "numeric", children: fmtEGPCompact(l.raised_so_far_egp) }), _jsx("td", { children: _jsx(Link, { to: `/listings/${l.id}`, className: "text-xs text-primary hover:underline", children: "View \u2192" }) })] }, l.id))) })] })] })] }));
}
function Kpi({ icon: Icon, label, value }) {
    return (_jsxs("div", { className: "surface p-4", children: [_jsxs("div", { className: "flex items-center justify-between", children: [_jsx("span", { className: "text-[10px] uppercase tracking-widest text-mute", children: label }), _jsx(Icon, { size: 14, className: "text-mute" })] }), _jsx("div", { className: "font-display text-2xl text-ink mt-1", children: value })] }));
}
function KV({ k, children }) {
    return (_jsxs("div", { children: [_jsx("div", { className: "text-[10px] uppercase tracking-widest text-mute", children: k }), _jsx("div", { className: "text-ink mt-0.5 numeric", children: children })] }));
}
