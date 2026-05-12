import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import clsx from "clsx";
import { CheckCircle2, Circle } from "lucide-react";
const REQUIRED = [
    "D1_title_deed", "D2_title_search", "D3_tax_records", "D4_property_survey",
    "D5_soil_map", "D6_yield_history", "D8_owner_identity", "D9_active_use_declaration",
];
const OPTIONAL = [
    "D7_lease_agreement", "O1_env_assessment", "O2_water_rights", "O3_irrigation_map",
    "O4_soil_test", "O5_pesticide_records", "O6_water_quality", "O7_organic_cert", "O8_past_land_use",
];
function shortLabel(slot) {
    return slot.split("_")[0];
}
export default function CompletenessMeter({ pct, uploadedRequired = [], uploadedOptional = [], showSlots = true, className, }) {
    const uploadedSet = new Set([...uploadedRequired, ...uploadedOptional]);
    return (_jsxs("div", { className: clsx("space-y-3", className), children: [_jsxs("div", { children: [_jsxs("div", { className: "flex items-center justify-between text-xs text-mute mb-1", children: [_jsx("span", { className: "uppercase tracking-wider", children: "Document completeness" }), _jsxs("span", { className: "numeric text-ink font-medium", children: [pct.toFixed(0), "%"] })] }), _jsx("div", { className: "h-2 bg-line rounded-full overflow-hidden", children: _jsx("div", { className: "h-full bg-primary transition-[width] duration-700 ease-out", style: { width: `${Math.min(100, Math.max(0, pct))}%` } }) }), _jsx("p", { className: "text-[11px] text-mute mt-1.5 italic", children: "Higher completeness increases FarmScore accuracy and investor confidence." })] }), showSlots && (_jsxs("div", { className: "space-y-2", children: [_jsx(SlotRow, { title: "Required", items: REQUIRED, uploadedSet: uploadedSet }), _jsx(SlotRow, { title: "Optional (boosts sub-scores)", items: OPTIONAL, uploadedSet: uploadedSet })] }))] }));
}
function SlotRow({ title, items, uploadedSet, }) {
    return (_jsxs("div", { children: [_jsx("div", { className: "text-[11px] uppercase tracking-wider text-mute mb-1", children: title }), _jsx("div", { className: "flex flex-wrap gap-1.5", children: items.map((slot) => {
                    const has = uploadedSet.has(slot);
                    const Icon = has ? CheckCircle2 : Circle;
                    return (_jsxs("span", { title: slot.replace(/^[A-Z]\d+_/, "").replace(/_/g, " "), className: clsx("inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-medium border", has
                            ? "bg-primary-50 border-primary-100 text-primary-700"
                            : "bg-bg border-line text-mute"), children: [_jsx(Icon, { size: 10, strokeWidth: 2.4 }), shortLabel(slot)] }, slot));
                }) })] }));
}
