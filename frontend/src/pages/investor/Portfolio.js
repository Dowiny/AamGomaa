import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, LineChart, Line, XAxis, YAxis, CartesianGrid } from "recharts";
import { TrendingUp, Wallet, PiggyBank, ShieldCheck } from "lucide-react";
import { api } from "@/lib/api";
import { fmtEGP, fmtEGPCompact, fmtPct, modelLabel, riskColor } from "@/lib/format";
import RiskBandPill from "@/components/RiskBandPill";
export default function InvestorPortfolio() {
    const investmentsQ = useQuery({ queryKey: ["investments", "mine"], queryFn: () => api.listInvestments() });
    const distributionsQ = useQuery({ queryKey: ["distributions", "mine"], queryFn: () => api.listDistributions() });
    const listingsQ = useQuery({ queryKey: ["listings", "active"], queryFn: () => api.listListings({ status: "active" }) });
    const investments = investmentsQ.data || [];
    const listings = listingsQ.data || [];
    const distributions = distributionsQ.data || [];
    const listingsById = Object.fromEntries(listings.map((l) => [l.id, l]));
    const scoresQ = useQuery({
        queryKey: ["scores", "portfolio", investments.map((i) => i.listing_id).join(",")],
        queryFn: async () => {
            const entries = await Promise.all(investments.map(async (inv) => {
                try {
                    const s = await api.getScore(inv.listing_id);
                    return [inv.listing_id, s];
                }
                catch {
                    return [inv.listing_id, null];
                }
            }));
            return Object.fromEntries(entries);
        },
        enabled: investments.length > 0,
    });
    const totalInvested = investments.reduce((sum, i) => sum + i.amount_egp, 0);
    const totalReceived = distributions.reduce((sum, d) => sum + d.amount_egp, 0);
    const portfolioFarmScore = investments.length
        ? investments.reduce((sum, i) => {
            const s = scoresQ.data?.[i.listing_id];
            return sum + (s?.composite_score ?? 60) * i.amount_egp;
        }, 0) / Math.max(1, totalInvested)
        : 0;
    const riskCounts = investments.reduce((acc, inv) => {
        const band = scoresQ.data?.[inv.listing_id]?.risk_band ?? "moderate";
        acc[band] = (acc[band] ?? 0) + inv.amount_egp;
        return acc;
    }, {});
    const pieData = Object.entries(riskCounts).map(([k, v]) => ({ name: k, value: v }));
    // Synthetic cumulative-returns curve from distribution history
    const cumulativeData = distributions
        .slice()
        .sort((a, b) => new Date(a.paid_at).getTime() - new Date(b.paid_at).getTime())
        .reduce((acc, d, i) => {
        const prev = acc[i - 1]?.cumulative ?? 0;
        acc.push({ date: new Date(d.paid_at).toLocaleDateString("en-EG", { month: "short", year: "2-digit" }), cumulative: prev + d.amount_egp });
        return acc;
    }, []);
    return (_jsxs("div", { className: "container-wide py-8 space-y-6", children: [_jsxs("header", { children: [_jsx("h1", { className: "font-display text-3xl text-ink", children: "My Portfolio" }), _jsx("p", { className: "text-sm text-mute", children: "All investments and distributions across the Keheilan marketplace." })] }), _jsxs("div", { className: "grid sm:grid-cols-4 gap-4", children: [_jsx(Kpi, { icon: Wallet, label: "Total invested", value: fmtEGPCompact(totalInvested) }), _jsx(Kpi, { icon: PiggyBank, label: "Total received", value: fmtEGPCompact(totalReceived) }), _jsx(Kpi, { icon: ShieldCheck, label: "Avg FarmScore", value: portfolioFarmScore ? portfolioFarmScore.toFixed(0) : "—" }), _jsx(Kpi, { icon: TrendingUp, label: "Positions", value: investments.length.toString() })] }), _jsxs("div", { className: "grid lg:grid-cols-[1fr,360px] gap-6", children: [_jsxs("section", { className: "surface p-5", children: [_jsx("h2", { className: "text-base font-medium text-ink mb-3", children: "Holdings" }), investments.length === 0 ? (_jsxs("p", { className: "text-sm text-mute italic", children: ["No investments yet. ", _jsx(Link, { className: "text-primary hover:underline", to: "/marketplace", children: "Browse marketplace \u2192" })] })) : (_jsx("div", { className: "overflow-x-auto", children: _jsxs("table", { className: "w-full text-sm", children: [_jsx("thead", { children: _jsxs("tr", { className: "text-left text-xs text-mute uppercase tracking-wider border-b border-line", children: [_jsx("th", { className: "py-2", children: "Listing" }), _jsx("th", { children: "Model" }), _jsx("th", { className: "text-right", children: "Invested" }), _jsx("th", { className: "text-right", children: "Ownership" }), _jsx("th", { className: "text-right", children: "Risk" })] }) }), _jsx("tbody", { className: "divide-y divide-line", children: investments.map((inv) => {
                                                const l = listingsById[inv.listing_id];
                                                const score = scoresQ.data?.[inv.listing_id];
                                                return (_jsxs("tr", { className: "hover:bg-bg/50", children: [_jsxs("td", { className: "py-3", children: [_jsx(Link, { to: `/listings/${inv.listing_id}`, className: "text-ink hover:text-primary", children: l?.name || inv.listing_id.slice(0, 8) }), _jsx("div", { className: "text-xs text-mute", children: l?.governorate })] }), _jsx("td", { className: "text-xs text-mute", children: modelLabel(inv.investment_model) }), _jsx("td", { className: "text-right numeric", children: fmtEGP(inv.amount_egp) }), _jsx("td", { className: "text-right numeric", children: fmtPct(inv.ownership_pct, 3) }), _jsx("td", { className: "text-right", children: score ? _jsx(RiskBandPill, { band: score.risk_band, size: "sm" }) : "—" })] }, inv.id));
                                            }) })] }) }))] }), _jsxs("aside", { className: "space-y-5", children: [_jsxs("div", { className: "surface p-5", children: [_jsx("h2", { className: "text-base font-medium text-ink mb-3", children: "Risk distribution" }), pieData.length === 0 ? (_jsx("p", { className: "text-xs text-mute italic", children: "No data yet." })) : (_jsx("div", { className: "h-44", children: _jsx(ResponsiveContainer, { children: _jsxs(PieChart, { children: [_jsx(Pie, { data: pieData, dataKey: "value", innerRadius: 40, outerRadius: 70, paddingAngle: 2, children: pieData.map((d, i) => (_jsx(Cell, { fill: riskColor(d.name) }, i))) }), _jsx(Tooltip, { formatter: (v) => fmtEGP(v) })] }) }) }))] }), _jsxs("div", { className: "surface p-5", children: [_jsx("h2", { className: "text-base font-medium text-ink mb-3", children: "Cumulative distributions" }), cumulativeData.length === 0 ? (_jsx("p", { className: "text-xs text-mute italic", children: "No distributions received yet." })) : (_jsx("div", { className: "h-44", children: _jsx(ResponsiveContainer, { children: _jsxs(LineChart, { data: cumulativeData, children: [_jsx(CartesianGrid, { strokeDasharray: "3 3", stroke: "#E7E5DD" }), _jsx(XAxis, { dataKey: "date", tick: { fontSize: 10, fill: "#6B7368" } }), _jsx(YAxis, { tick: { fontSize: 10, fill: "#6B7368" } }), _jsx(Tooltip, { formatter: (v) => fmtEGP(v) }), _jsx(Line, { dataKey: "cumulative", stroke: "#2D5016", strokeWidth: 2, dot: false })] }) }) }))] })] })] }), _jsxs("section", { className: "surface p-5", children: [_jsx("h2", { className: "text-base font-medium text-ink mb-3", children: "Distribution history" }), distributions.length === 0 ? (_jsx("p", { className: "text-sm text-mute italic", children: "No distributions yet." })) : (_jsxs("table", { className: "w-full text-sm", children: [_jsx("thead", { children: _jsxs("tr", { className: "text-left text-xs text-mute uppercase tracking-wider border-b border-line", children: [_jsx("th", { className: "py-2", children: "Date" }), _jsx("th", { children: "Listing" }), _jsx("th", { children: "Period" }), _jsx("th", { children: "Type" }), _jsx("th", { className: "text-right", children: "Amount" })] }) }), _jsx("tbody", { className: "divide-y divide-line", children: distributions.map((d, i) => (_jsxs("tr", { children: [_jsx("td", { className: "py-2 text-xs text-mute", children: new Date(d.paid_at).toLocaleDateString() }), _jsx("td", { className: "text-sm", children: listingsById[d.listing_id]?.name || d.listing_id.slice(0, 8) }), _jsx("td", { className: "text-xs text-mute", children: d.period }), _jsx("td", { className: "text-xs capitalize", children: d.distribution_type }), _jsx("td", { className: "text-right numeric", children: fmtEGP(d.amount_egp) })] }, i))) })] }))] })] }));
}
function Kpi({ icon: Icon, label, value }) {
    return (_jsxs("div", { className: "surface p-4", children: [_jsxs("div", { className: "flex items-center justify-between", children: [_jsx("span", { className: "text-[10px] uppercase tracking-widest text-mute", children: label }), _jsx(Icon, { size: 14, className: "text-mute" })] }), _jsx("div", { className: "font-display text-2xl text-ink mt-1 numeric", children: value })] }));
}
