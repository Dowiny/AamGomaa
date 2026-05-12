import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { CheckCircle2, Calendar, AlertCircle } from "lucide-react";
import clsx from "clsx";
import { api } from "@/lib/api";
import { fmtEGP, fmtEGPCompact, fmtPct, daysUntil, modelLabel } from "@/lib/format";
export default function InvestmentPanel({ listing, farmscore, }) {
    const modelsOffered = listing.investment_models?.length ? listing.investment_models : ["fractional_land"];
    const [amount, setAmount] = useState(listing.min_investment_egp);
    const [model, setModel] = useState(modelsOffered[0]);
    const [success, setSuccess] = useState(null);
    const fundedPct = Math.min(100, (listing.raised_so_far_egp / Math.max(1, listing.target_raise_egp)) * 100);
    const remaining = Math.max(0, listing.target_raise_egp - listing.raised_so_far_egp);
    const daysLeft = daysUntil(listing.funding_deadline);
    const invest = useMutation({
        mutationFn: () => api.createInvestment({
            listing_id: listing.id,
            amount_egp: amount,
            investment_model: model,
        }),
        onSuccess: (inv) => {
            setSuccess(`Committed ${fmtEGP(inv.amount_egp)} (${inv.ownership_pct.toFixed(2)}% ownership).`);
        },
    });
    const ownership = (amount / Math.max(1, listing.total_valuation_egp)) * 100;
    const feddanEquivalent = (amount / Math.max(1, listing.asking_price_egp_per_feddan));
    return (_jsxs("aside", { className: "surface-elevated p-5 lg:sticky lg:top-24", children: [_jsxs("div", { className: "space-y-1", children: [_jsx("div", { className: "text-xs uppercase tracking-widest text-mute", children: "Target raise" }), _jsx("div", { className: "font-display text-3xl text-ink", children: fmtEGPCompact(listing.target_raise_egp) })] }), _jsxs("div", { className: "mt-3", children: [_jsx("div", { className: "h-2 bg-line rounded-full overflow-hidden", children: _jsx("div", { className: "h-full bg-accent transition-[width] duration-700", style: { width: `${fundedPct}%` } }) }), _jsxs("div", { className: "flex justify-between text-xs text-mute mt-1.5", children: [_jsx("span", { className: "numeric text-ink font-medium", children: fmtEGPCompact(listing.raised_so_far_egp) }), _jsxs("span", { children: [fmtPct(fundedPct, 0), " funded"] })] })] }), daysLeft !== null && (_jsxs("div", { className: "mt-3 flex items-center gap-2 text-xs text-mute", children: [_jsx(Calendar, { size: 12 }), daysLeft, " days remaining \u00B7 ", fmtEGPCompact(remaining), " to target"] })), modelsOffered.length > 1 && (_jsxs("div", { className: "mt-5", children: [_jsx("div", { className: "text-xs uppercase tracking-widest text-mute mb-1.5", children: "Model" }), _jsx("div", { className: "inline-flex rounded-md border border-line bg-bg p-0.5 w-full", children: modelsOffered.map((m) => (_jsx("button", { onClick: () => setModel(m), className: clsx("flex-1 text-xs py-1.5 rounded transition", model === m ? "bg-primary text-white" : "text-mute hover:text-ink"), children: modelLabel(m) }, m))) })] })), _jsxs("div", { className: "mt-5", children: [_jsx("label", { className: "text-xs uppercase tracking-widest text-mute", children: "Your investment (EGP)" }), _jsx("input", { type: "number", min: listing.min_investment_egp, step: listing.min_investment_egp, value: amount, onChange: (e) => setAmount(parseInt(e.target.value) || 0), className: "input mt-1 numeric" }), _jsxs("div", { className: "text-[11px] text-mute mt-1", children: ["Minimum ", fmtEGP(listing.min_investment_egp)] })] }), _jsxs("div", { className: "mt-3 grid grid-cols-2 gap-2 text-xs", children: [_jsx(Calc, { label: "Ownership", value: fmtPct(ownership, 3) }), _jsx(Calc, { label: "\u2248 Feddan", value: `${feddanEquivalent.toFixed(2)} fed` })] }), farmscore && (_jsxs("div", { className: "mt-4 grid grid-cols-2 gap-2 text-xs", children: [_jsx(Calc, { label: "Proj. yield", value: farmscore.projected_yield_low != null
                            ? `${farmscore.projected_yield_low.toFixed(1)}–${farmscore.projected_yield_high?.toFixed(1)}%`
                            : "—" }), _jsx(Calc, { label: "Proj. appreciation", value: farmscore.projected_appreciation_low != null
                            ? `${farmscore.projected_appreciation_low.toFixed(1)}–${farmscore.projected_appreciation_high?.toFixed(1)}%`
                            : "—" })] })), success ? (_jsxs("div", { className: "mt-4 p-3 rounded-md bg-primary-50 text-primary-700 text-sm flex items-start gap-2", children: [_jsx(CheckCircle2, { size: 16, className: "mt-0.5" }), _jsxs("div", { children: [_jsx("div", { className: "font-medium", children: "Investment confirmed" }), _jsx("div", { className: "text-xs mt-0.5", children: success })] })] })) : (_jsx("button", { type: "button", disabled: invest.isPending || amount < listing.min_investment_egp, onClick: () => invest.mutate(), className: "btn-primary w-full mt-5", children: invest.isPending ? "Processing…" : "Invest Now" })), invest.error && (_jsxs("div", { className: "mt-2 text-xs text-risk-speculative flex gap-1.5", children: [_jsx(AlertCircle, { size: 12, className: "mt-0.5" }), _jsx("span", { children: invest.error.message })] })), _jsx("p", { className: "mt-3 text-[10px] text-mute italic leading-relaxed", children: "Payment processing via secure escrow \u2014 integration with licensed Egyptian payment providers is a production-roadmap item. Funds are mock-tracked for the hackathon demo." })] }));
}
function Calc({ label, value }) {
    return (_jsxs("div", { className: "rounded-md bg-bg/80 px-3 py-1.5", children: [_jsx("div", { className: "text-[10px] uppercase tracking-wider text-mute", children: label }), _jsx("div", { className: "text-ink font-medium numeric", children: value })] }));
}
