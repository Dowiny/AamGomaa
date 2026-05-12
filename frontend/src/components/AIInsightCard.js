import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import clsx from "clsx";
import { Sparkles, AlertTriangle, AlertCircle, AlertOctagon, ScaleIcon, Lightbulb, FileText } from "lucide-react";
const VARIANT_META = {
    thesis: { label: "Investment Thesis", Icon: FileText, accent: "border-l-accent" },
    red_flags: { label: "Red Flag Alerts", Icon: AlertTriangle, accent: "border-l-risk-high" },
    comparables: { label: "Comparable Analysis", Icon: ScaleIcon, accent: "border-l-primary" },
    recommendations: { label: "Landowner Recommendations", Icon: Lightbulb, accent: "border-l-accent" },
};
export default function AIInsightCard({ variant, children, generatedAt, loading, className, }) {
    const meta = VARIANT_META[variant];
    const { Icon } = meta;
    return (_jsxs("section", { className: clsx("surface p-5 border-l-4", meta.accent, className), children: [_jsxs("header", { className: "flex items-start justify-between mb-3", children: [_jsxs("div", { className: "flex items-center gap-2", children: [_jsx(Icon, { size: 16, className: "text-ink/70", strokeWidth: 2.2 }), _jsx("h3", { className: "text-sm font-semibold tracking-wide text-ink", children: meta.label })] }), _jsxs("span", { className: "text-[10px] uppercase tracking-widest text-mute flex items-center gap-1", children: [_jsx(Sparkles, { size: 10 }), "AI Generated"] })] }), _jsx("div", { className: "text-sm text-ink leading-relaxed", children: loading ? _jsx(Skeleton, {}) : children }), generatedAt && (_jsxs("div", { className: "mt-3 text-[10px] text-mute", children: ["Refreshed ", new Date(generatedAt).toLocaleString()] }))] }));
}
function Skeleton() {
    return (_jsxs("div", { className: "space-y-2 animate-pulse", children: [_jsx("div", { className: "h-3 rounded bg-line w-11/12" }), _jsx("div", { className: "h-3 rounded bg-line w-10/12" }), _jsx("div", { className: "h-3 rounded bg-line w-9/12" }), _jsx("div", { className: "h-3 rounded bg-line w-7/12" })] }));
}
export function RedFlagRow({ flag, severity, detail, }) {
    const sev = {
        low: { label: "LOW", color: "text-risk-moderate", Icon: AlertCircle },
        medium: { label: "MEDIUM", color: "text-risk-high", Icon: AlertTriangle },
        high: { label: "HIGH", color: "text-risk-speculative", Icon: AlertOctagon },
    }[severity] || { label: severity.toUpperCase(), color: "text-mute", Icon: AlertCircle };
    const { Icon } = sev;
    return (_jsxs("div", { className: "py-2 first:pt-0 last:pb-0 border-b border-line last:border-b-0", children: [_jsxs("div", { className: "flex items-center gap-2", children: [_jsx(Icon, { size: 14, className: sev.color, strokeWidth: 2.2 }), _jsx("span", { className: "font-medium text-ink text-sm", children: flag }), _jsx("span", { className: clsx("text-[10px] font-semibold tracking-widest", sev.color), children: sev.label })] }), _jsx("p", { className: "text-xs text-mute mt-1 pl-6", children: detail })] }));
}
