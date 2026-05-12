import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, ArrowLeft, CheckCircle2 } from "lucide-react";
import FarmScoreBadge from "@/components/FarmScoreBadge";
import { ApiError, api } from "@/lib/api";
const STEPS = ["Basic info", "Financial", "Documents", "Review"];
const GOVS = [
    "Beheira", "Kafr El-Sheikh", "Fayyum", "Minya", "Sharqia",
    "Sohag", "Assiut", "New Valley", "Suez Canal Zone",
];
const CROPS = [
    "wheat", "maize", "rice", "cotton", "sugarcane", "vegetables",
    "citrus", "olives", "dates", "alfalfa", "clover",
];
function featureVectorPayload(form) {
    return {
        x1_soil_grade: form.x1_soil_grade,
        x2_crop_productivity_idx: form.x2_crop_productivity_idx,
        x3_yield_consistency: form.x3_yield_consistency,
        x4_avg_yield: form.x4_avg_yield,
        x5_water_source_type: form.x5_water_source_type,
        x6_irrigation_pct: form.x6_irrigation_pct,
        x7_legal_status: form.x7_legal_status,
        x8_env_risk_flag: form.x8_env_risk_flag,
        x9_years_operation: form.x9_years_operation,
        x10_doc_completeness_pct: form.x10_doc_completeness_pct,
        x11_aridity_index: form.x11_aridity_index,
        x12_distance_water_km: form.x12_distance_water_km,
        x13_log_size: Math.log(Math.max(1, form.land_size_feddan)),
        x14_leased: form.x14_leased,
        x15_crop_diversity: form.x15_crop_diversity,
    };
}
export default function ListingWizard() {
    const navigate = useNavigate();
    const qc = useQueryClient();
    const [step, setStep] = useState(0);
    const [previewScore, setPreviewScore] = useState(null);
    const [previewing, setPreviewing] = useState(false);
    const [form, setForm] = useState({
        name: "",
        governorate: "Beheira",
        primary_crop: "wheat",
        land_size_feddan: 50,
        years_operating: 5,
        coordinates_lat: 30.85,
        coordinates_lon: 30.34,
        current_use_status: "active",
        asking_price_egp_per_feddan: 120000,
        current_annual_lease_egp: 0,
        investment_models: ["fractional_land"],
        min_investment_egp: 10000,
        target_raise_egp: 1000000,
        x1_soil_grade: 3,
        x2_crop_productivity_idx: 2.8,
        x3_yield_consistency: 3.5,
        x4_avg_yield: 2.8,
        x5_water_source_type: 2,
        x6_irrigation_pct: 90,
        x7_legal_status: 0.85,
        x8_env_risk_flag: 0,
        x9_years_operation: 5,
        x10_doc_completeness_pct: 30,
        x11_aridity_index: 0.15,
        x12_distance_water_km: 0.5,
        x13_log_size: Math.log(50),
        x14_leased: 0,
        x15_crop_diversity: 2,
    });
    const totalValuation = useMemo(() => form.land_size_feddan * form.asking_price_egp_per_feddan, [form.land_size_feddan, form.asking_price_egp_per_feddan]);
    const saveListing = useMutation({
        mutationFn: async () => {
            const models = form.investment_models.length ? form.investment_models : ["fractional_land"];
            const fv = featureVectorPayload(form);
            const created = await api.createListing({
                name: form.name.trim() || `${form.primary_crop} parcel — ${form.governorate}`,
                description: `${form.primary_crop} operation (${form.land_size_feddan} feddan) in ${form.governorate}. Posted via Keheilan listing wizard.`,
                governorate: form.governorate,
                coordinates_lat: form.coordinates_lat,
                coordinates_lon: form.coordinates_lon,
                land_size_feddan: form.land_size_feddan,
                primary_crop: form.primary_crop,
                secondary_crops: [],
                years_operating: form.years_operating,
                current_use_status: form.current_use_status,
                asking_price_egp_per_feddan: form.asking_price_egp_per_feddan,
                total_valuation_egp: totalValuation,
                current_annual_lease_egp: form.current_annual_lease_egp || null,
                investment_models: models,
                min_investment_egp: form.min_investment_egp,
                target_raise_egp: form.target_raise_egp,
                feature_vector: fv,
            });
            try {
                await api.scoreFull(created.id);
            }
            catch {
                console.warn("[ListingWizard] scoreFull failed — listing saved without persisted score");
            }
            return created;
        },
        onSuccess: async (listing) => {
            await qc.invalidateQueries({ queryKey: ["listings"] });
            navigate(`/landowner/listings/${listing.id}/documents`);
        },
    });
    function update(k, v) {
        setForm((f) => ({ ...f, [k]: v }));
    }
    async function previewScoreNow() {
        setPreviewing(true);
        try {
            const result = await api.scorePreliminary({
                feature_vector: featureVectorPayload(form),
                governorate: form.governorate,
                primary_crop: form.primary_crop,
                annual_lease_egp: form.current_annual_lease_egp || null,
                total_valuation_egp: totalValuation,
                investment_models: form.investment_models,
                preliminary: true,
            });
            setPreviewScore({
                composite: result.composite_score,
                std: result.score_std_dev,
                sub: result.sub_scores,
            });
        }
        catch (e) {
            console.error(e);
        }
        finally {
            setPreviewing(false);
        }
    }
    const saveErr = saveListing.error instanceof ApiError
        ? JSON.stringify(saveListing.error.payload ?? saveListing.error.message)
        : saveListing.error
            ? String(saveListing.error)
            : null;
    return (_jsxs("div", { className: "container-narrow py-8", children: [_jsx("h1", { className: "font-display text-3xl text-ink", children: "New Listing" }), _jsx("ol", { className: "mt-4 flex items-center gap-3 text-xs", children: STEPS.map((s, i) => (_jsxs("li", { className: "flex items-center gap-2 flex-1", children: [_jsx("span", { className: `inline-flex items-center justify-center w-6 h-6 rounded-full text-[11px] ${i <= step ? "bg-primary text-white" : "bg-bg text-mute border border-line"}`, children: i + 1 }), _jsx("span", { className: i <= step ? "text-ink" : "text-mute", children: s }), i < STEPS.length - 1 && _jsx("span", { className: "flex-1 h-px bg-line" })] }, s))) }), _jsxs("section", { className: "surface-elevated p-6 mt-5", children: [step === 0 && (_jsxs("div", { className: "grid sm:grid-cols-2 gap-4", children: [_jsx(Field, { label: "Land name", children: _jsx("input", { className: "input", value: form.name, onChange: (e) => update("name", e.target.value), placeholder: "e.g. Beheira Cotton Cooperative" }) }), _jsx(Field, { label: "Governorate", children: _jsx("select", { className: "input", value: form.governorate, onChange: (e) => update("governorate", e.target.value), children: GOVS.map((g) => _jsx("option", { value: g, children: g }, g)) }) }), _jsx(Field, { label: "Primary crop", children: _jsx("select", { className: "input", value: form.primary_crop, onChange: (e) => update("primary_crop", e.target.value), children: CROPS.map((c) => _jsx("option", { value: c, children: c }, c)) }) }), _jsx(Field, { label: "Land size (feddan)", children: _jsx("input", { type: "number", className: "input numeric", value: form.land_size_feddan, onChange: (e) => update("land_size_feddan", parseFloat(e.target.value) || 0) }) }), _jsx(Field, { label: "Years operating", children: _jsx("input", { type: "number", className: "input numeric", value: form.years_operating, onChange: (e) => update("years_operating", parseInt(e.target.value) || 0) }) }), _jsx(Field, { label: "Soil grade (1\u20135)", children: _jsx("input", { type: "number", min: 1, max: 5, step: 0.1, className: "input numeric", value: form.x1_soil_grade, onChange: (e) => update("x1_soil_grade", parseFloat(e.target.value) || 1) }) }), _jsx(Field, { label: "Water source", children: _jsxs("select", { className: "input", value: form.x5_water_source_type, onChange: (e) => update("x5_water_source_type", parseFloat(e.target.value)), children: [_jsx("option", { value: 1, children: "Groundwater (well)" }), _jsx("option", { value: 2, children: "Nile / canal" }), _jsx("option", { value: 3, children: "Rain-fed" })] }) }), _jsx(Field, { label: "Irrigation coverage %", children: _jsx("input", { type: "number", min: 0, max: 100, className: "input numeric", value: form.x6_irrigation_pct, onChange: (e) => update("x6_irrigation_pct", parseFloat(e.target.value) || 0) }) })] })), step === 1 && (_jsxs("div", { className: "grid sm:grid-cols-2 gap-4", children: [_jsx(Field, { label: "Asking price (EGP / feddan)", children: _jsx("input", { type: "number", className: "input numeric", value: form.asking_price_egp_per_feddan, onChange: (e) => update("asking_price_egp_per_feddan", parseFloat(e.target.value) || 0) }) }), _jsx(Field, { label: "Total valuation (computed)", children: _jsxs("div", { className: "input numeric bg-bg", children: [totalValuation.toLocaleString(), " EGP"] }) }), _jsx(Field, { label: "Current annual lease income (EGP, optional)", children: _jsx("input", { type: "number", className: "input numeric", value: form.current_annual_lease_egp, onChange: (e) => update("current_annual_lease_egp", parseFloat(e.target.value) || 0) }) }), _jsx(Field, { label: "Minimum investment (EGP)", children: _jsx("input", { type: "number", className: "input numeric", value: form.min_investment_egp, onChange: (e) => update("min_investment_egp", parseFloat(e.target.value) || 0) }) }), _jsx(Field, { label: "Target raise (EGP)", children: _jsx("input", { type: "number", className: "input numeric", value: form.target_raise_egp, onChange: (e) => update("target_raise_egp", parseFloat(e.target.value) || 0) }) }), _jsx(Field, { label: "Investment model(s)", children: _jsx("div", { className: "flex flex-wrap gap-2", children: ["fractional_land", "farm_operations", "hybrid"].map((m) => (_jsxs("label", { className: "flex items-center gap-2 text-sm", children: [_jsx("input", { type: "checkbox", className: "accent-primary", checked: form.investment_models.includes(m), onChange: (e) => {
                                                    const next = new Set(form.investment_models);
                                                    if (e.target.checked)
                                                        next.add(m);
                                                    else
                                                        next.delete(m);
                                                    update("investment_models", Array.from(next));
                                                } }), m.replace(/_/g, " ")] }, m))) }) })] })), step === 2 && (_jsxs("div", { children: [_jsx("p", { className: "text-sm text-mute mb-3", children: "Document uploads happen in the Document Center after the listing draft is saved. Required: title deed, title search, tax records, survey, soil map, yield history, owner ID, active use declaration." }), _jsxs("div", { className: "surface p-4", children: [_jsx("p", { className: "text-xs text-mute", children: "Preview FarmScore based on declared data only:" }), _jsx("button", { type: "button", onClick: previewScoreNow, className: "btn-accent mt-2", disabled: previewing, children: previewing ? "Scoring…" : "Generate preliminary FarmScore" }), previewScore && (_jsxs("div", { className: "mt-4 flex items-center gap-4", children: [_jsx(FarmScoreBadge, { composite: previewScore.composite, std: previewScore.std, subScores: previewScore.sub, size: 150 }), _jsx("p", { className: "text-xs text-mute max-w-sm italic", children: "Preliminary \u2014 uncertainty is wider because no documents have been verified yet. Upload required documents to tighten the band." })] }))] })] })), step === 3 && (_jsxs("div", { children: [_jsx("h2", { className: "font-medium text-ink mb-2", children: "Review your listing" }), _jsxs("dl", { className: "grid sm:grid-cols-2 gap-y-2 text-sm", children: [_jsx(Row, { k: "Name", children: form.name || "—" }), _jsx(Row, { k: "Governorate", children: form.governorate }), _jsx(Row, { k: "Primary crop", children: form.primary_crop }), _jsxs(Row, { k: "Land size", children: [form.land_size_feddan, " fed"] }), _jsxs(Row, { k: "Asking price", children: [form.asking_price_egp_per_feddan.toLocaleString(), " EGP/fed"] }), _jsxs(Row, { k: "Target raise", children: [form.target_raise_egp.toLocaleString(), " EGP"] }), _jsx(Row, { k: "Models", children: form.investment_models.join(", ") || "fractional_land" })] }), _jsxs("p", { className: "text-xs text-mute italic mt-4", children: ["On submit we POST to the FastAPI backend (Supabase when configured); you must pick a concrete landowner in the persona menu so", " ", _jsx("span", { className: "font-mono", children: "X-User-Id" }), " points at a seeded profile. Redirects to the Document Center afterward."] })] })), saveErr && (_jsxs("p", { className: "text-xs text-risk-speculative mt-4 break-words", role: "alert", children: ["Could not save: ", saveErr] })), _jsxs("div", { className: "mt-6 flex justify-between", children: [_jsxs("button", { type: "button", onClick: () => setStep((s) => Math.max(0, s - 1)), disabled: step === 0 || saveListing.isPending, className: "btn-ghost", children: [_jsx(ArrowLeft, { size: 14 }), " Back"] }), step < STEPS.length - 1 ? (_jsxs("button", { type: "button", onClick: () => setStep((s) => s + 1), className: "btn-primary", disabled: saveListing.isPending, children: ["Continue ", _jsx(ArrowRight, { size: 14 })] })) : (_jsx("button", { type: "button", onClick: () => saveListing.mutate(), disabled: saveListing.isPending, className: "btn-primary", children: saveListing.isPending ? "Saving to API…" : _jsxs(_Fragment, { children: ["Save draft ", _jsx(CheckCircle2, { size: 14 })] }) }))] })] })] }));
}
function Field({ label, children }) {
    return (_jsxs("label", { className: "block", children: [_jsx("span", { className: "text-xs uppercase tracking-widest text-mute", children: label }), _jsx("div", { className: "mt-1", children: children })] }));
}
function Row({ k, children }) {
    return (_jsxs(_Fragment, { children: [_jsx("dt", { className: "text-mute", children: k }), _jsx("dd", { className: "text-ink numeric", children: children })] }));
}
