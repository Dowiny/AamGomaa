import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import clsx from "clsx";
function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
}
function compositeColor(score) {
    if (score >= 80)
        return "#2D7D46";
    if (score >= 65)
        return "#D4A017";
    if (score >= 50)
        return "#E8620A";
    return "#C0392B";
}
const SUB_LABELS = [
    { key: "soil", abbr: "SO" },
    { key: "yield", abbr: "YL" },
    { key: "water", abbr: "WA" },
    { key: "legal", abbr: "LG" },
    { key: "climate", abbr: "CL" },
    { key: "operational", abbr: "OP" },
];
export default function FarmScoreBadge({ composite, std, subScores, size = 220, showLabel = true, className, }) {
    const c = clamp(composite, 0, 100);
    const stroke = 12;
    const innerStroke = 6;
    const innerGap = 14; // gap between outer ring and inner arcs
    const outerR = (size - stroke) / 2;
    const innerR = outerR - innerGap - innerStroke;
    const cx = size / 2;
    const cy = size / 2;
    const outerC = 2 * Math.PI * outerR;
    const fillFraction = c / 100;
    const outerDashOffset = outerC * (1 - fillFraction);
    const outerColor = compositeColor(c);
    // Inner sub-score arcs: 6 equal slices, each shows its own % fill
    const sliceAngle = 360 / 6;
    const sliceGapDeg = 3;
    const innerCirc = 2 * Math.PI * innerR;
    const slicePxArc = (innerCirc * (sliceAngle - sliceGapDeg)) / 360;
    const sliceGapPx = (innerCirc * sliceGapDeg) / 360;
    return (_jsx("div", { className: clsx("inline-flex flex-col items-center", className), children: _jsxs("svg", { width: size, height: size, viewBox: `0 0 ${size} ${size}`, children: [_jsx("circle", { cx: cx, cy: cy, r: outerR, fill: "none", stroke: "#E7E5DD", strokeWidth: stroke }), _jsx("circle", { cx: cx, cy: cy, r: outerR, fill: "none", stroke: outerColor, strokeWidth: stroke, strokeLinecap: "round", strokeDasharray: outerC, strokeDashoffset: outerDashOffset, transform: `rotate(-90 ${cx} ${cy})`, style: {
                        transition: "stroke-dashoffset 900ms cubic-bezier(.22,.65,.34,1)",
                    } }), SUB_LABELS.map((s, i) => {
                    const val = subScores ? subScores[s.key] : null;
                    const frac = clamp((val ?? 0) / 100, 0, 1);
                    const filled = slicePxArc * frac;
                    const empty = slicePxArc - filled + (innerCirc - slicePxArc);
                    const rotation = -90 + i * sliceAngle + sliceGapDeg / 2;
                    return (_jsxs("g", { children: [_jsx("circle", { cx: cx, cy: cy, r: innerR, fill: "none", stroke: "#EFEDE5", strokeWidth: innerStroke, strokeDasharray: `${slicePxArc} ${sliceGapPx + innerCirc}`, transform: `rotate(${rotation} ${cx} ${cy})` }), _jsx("circle", { cx: cx, cy: cy, r: innerR, fill: "none", stroke: compositeColor(val ?? 0), strokeWidth: innerStroke, strokeLinecap: "round", strokeDasharray: `${filled} ${empty}`, transform: `rotate(${rotation} ${cx} ${cy})`, style: {
                                    transition: "stroke-dasharray 900ms cubic-bezier(.22,.65,.34,1)",
                                } })] }, s.key));
                }), _jsx("text", { x: cx, y: cy - 4, textAnchor: "middle", fontFamily: '"DM Serif Display", serif', fontSize: size * 0.32, fill: "#1A1A18", children: Math.round(c) }), showLabel && (_jsxs(_Fragment, { children: [_jsx("text", { x: cx, y: cy + size * 0.16, textAnchor: "middle", fontFamily: '"IBM Plex Sans"', fontSize: size * 0.07, fill: "#6B7368", letterSpacing: 2, children: "FARMSCORE" }), std != null && std > 0 && (_jsxs("text", { x: cx, y: cy + size * 0.26, textAnchor: "middle", fontFamily: '"DM Mono", monospace', fontSize: size * 0.07, fill: "#6B7368", children: ["\u00B1 ", std.toFixed(1)] }))] }))] }) }));
}
