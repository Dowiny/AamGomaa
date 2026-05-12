import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { LayoutGrid, MapIcon, SlidersHorizontal } from "lucide-react";
import clsx from "clsx";
import { api } from "@/lib/api";
import ListingCard from "@/components/ListingCard";
import MapView from "@/components/MapView";
import { useNavigate } from "react-router-dom";
const ALL_BANDS = ["low", "moderate", "high", "speculative"];
const ALL_MODELS = [
    { v: "fractional_land", label: "Fractional Land" },
    { v: "farm_operations", label: "Farm Operations" },
    { v: "hybrid", label: "Hybrid" },
];
export default function Marketplace() {
    const navigate = useNavigate();
    const [view, setView] = useState("grid");
    const [minScore, setMinScore] = useState(0);
    const [bands, setBands] = useState(new Set(ALL_BANDS));
    const [models, setModels] = useState(new Set(ALL_MODELS.map((m) => m.v)));
    const [governorate, setGovernorate] = useState("");
    const [crop, setCrop] = useState("");
    const listingsQ = useQuery({
        queryKey: ["listings", "active"],
        queryFn: () => api.listListings({ status: "active" }),
    });
    const allListings = listingsQ.data || [];
    // Fetch scores in parallel (one query per listing — cached separately)
    const scoresQ = useQuery({
        queryKey: ["scores", "all", allListings.map((l) => l.id).join(",")],
        queryFn: async () => {
            const entries = await Promise.all(allListings.map(async (l) => {
                try {
                    const s = await api.getScore(l.id);
                    return [l.id, s];
                }
                catch {
                    return [l.id, null];
                }
            }));
            return Object.fromEntries(entries);
        },
        enabled: allListings.length > 0,
    });
    const scoresByListing = useMemo(() => scoresQ.data || {}, [scoresQ.data]);
    const governorates = useMemo(() => Array.from(new Set(allListings.map((l) => l.governorate))).sort(), [allListings]);
    const crops = useMemo(() => Array.from(new Set(allListings.map((l) => l.primary_crop))).sort(), [allListings]);
    const filtered = useMemo(() => {
        return allListings.filter((l) => {
            if (governorate && l.governorate !== governorate)
                return false;
            if (crop && l.primary_crop !== crop)
                return false;
            if (!(l.investment_models ?? []).some((m) => models.has(m)))
                return false;
            const score = scoresByListing[l.id];
            if (score) {
                if (score.composite_score < minScore)
                    return false;
                if (!bands.has(score.risk_band))
                    return false;
            }
            return true;
        });
    }, [allListings, governorate, crop, models, bands, minScore, scoresByListing]);
    return (_jsxs("div", { className: "container-wide py-8", children: [_jsxs("header", { className: "flex flex-wrap items-end justify-between gap-3 mb-6", children: [_jsxs("div", { children: [_jsx("h1", { className: "font-display text-3xl text-ink", children: "Marketplace" }), _jsx("p", { className: "text-sm text-mute", children: listingsQ.isLoading ? "Loading…" : `${filtered.length} of ${allListings.length} active listings` })] }), _jsx(ViewToggle, { view: view, setView: setView })] }), _jsxs("div", { className: "grid lg:grid-cols-[260px,1fr] gap-6", children: [_jsxs("aside", { className: "surface p-4 h-fit sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto", children: [_jsxs("div", { className: "flex items-center gap-2 text-sm font-medium text-ink mb-3", children: [_jsx(SlidersHorizontal, { size: 14 }), "Filters"] }), _jsx(FilterBlock, { title: `Min FarmScore: ${minScore}`, children: _jsx("input", { type: "range", min: 0, max: 100, step: 5, value: minScore, onChange: (e) => setMinScore(parseInt(e.target.value)), className: "w-full accent-primary" }) }), _jsx(FilterBlock, { title: "Risk band", children: _jsx("div", { className: "grid grid-cols-2 gap-1.5", children: ALL_BANDS.map((b) => (_jsx(Checkbox, { checked: bands.has(b), onChange: (checked) => {
                                            const next = new Set(bands);
                                            if (checked)
                                                next.add(b);
                                            else
                                                next.delete(b);
                                            setBands(next);
                                        }, children: b }, b))) }) }), _jsx(FilterBlock, { title: "Investment model", children: _jsx("div", { className: "space-y-1", children: ALL_MODELS.map((m) => (_jsx(Checkbox, { checked: models.has(m.v), onChange: (checked) => {
                                            const next = new Set(models);
                                            if (checked)
                                                next.add(m.v);
                                            else
                                                next.delete(m.v);
                                            setModels(next);
                                        }, children: m.label }, m.v))) }) }), _jsx(FilterBlock, { title: "Governorate", children: _jsxs("select", { className: "input", value: governorate, onChange: (e) => setGovernorate(e.target.value), children: [_jsx("option", { value: "", children: "All" }), governorates.map((g) => (_jsx("option", { value: g, children: g }, g)))] }) }), _jsx(FilterBlock, { title: "Primary crop", children: _jsxs("select", { className: "input", value: crop, onChange: (e) => setCrop(e.target.value), children: [_jsx("option", { value: "", children: "All" }), crops.map((c) => (_jsx("option", { value: c, children: c }, c)))] }) })] }), _jsx("section", { children: view === "grid" ? (_jsxs("div", { className: "grid sm:grid-cols-2 xl:grid-cols-3 gap-5", children: [filtered.map((l) => (_jsx(ListingCard, { listing: l, farmscore: scoresByListing[l.id] }, l.id))), filtered.length === 0 && !listingsQ.isLoading && (_jsx("div", { className: "col-span-full text-center py-12 text-mute", children: "No listings match the current filters." }))] })) : (_jsx(MapView, { listings: filtered, scoresByListingId: scoresByListing, onListingClick: (id) => navigate(`/listings/${id}`), height: 640 })) })] })] }));
}
function ViewToggle({ view, setView, }) {
    return (_jsxs("div", { className: "inline-flex rounded-md border border-line bg-surface p-0.5", children: [_jsxs("button", { type: "button", onClick: () => setView("grid"), className: clsx("px-3 py-1.5 text-xs flex items-center gap-1.5 rounded transition", view === "grid" ? "bg-primary-50 text-primary-700" : "text-mute"), children: [_jsx(LayoutGrid, { size: 13 }), " Grid"] }), _jsxs("button", { type: "button", onClick: () => setView("map"), className: clsx("px-3 py-1.5 text-xs flex items-center gap-1.5 rounded transition", view === "map" ? "bg-primary-50 text-primary-700" : "text-mute"), children: [_jsx(MapIcon, { size: 13 }), " Map"] })] }));
}
function FilterBlock({ title, children }) {
    return (_jsxs("div", { className: "mb-4 last:mb-0", children: [_jsx("div", { className: "text-[11px] uppercase tracking-wider text-mute mb-2", children: title }), children] }));
}
function Checkbox({ checked, onChange, children, }) {
    return (_jsxs("label", { className: "flex items-center gap-2 text-xs text-ink cursor-pointer capitalize", children: [_jsx("input", { type: "checkbox", checked: checked, onChange: (e) => onChange(e.target.checked), className: "accent-primary" }), children] }));
}
