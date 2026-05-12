import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer, } from "recharts";
export default function SubScoreRadar({ sub }) {
    const data = [
        { metric: "Soil", value: sub.soil },
        { metric: "Yield", value: sub.yield },
        { metric: "Water", value: sub.water },
        { metric: "Legal", value: sub.legal },
        { metric: "Climate", value: sub.climate },
        { metric: "Ops", value: sub.operational },
    ];
    return (_jsx("div", { className: "w-full h-72", children: _jsx(ResponsiveContainer, { width: "100%", height: "100%", children: _jsxs(RadarChart, { cx: "50%", cy: "52%", outerRadius: "78%", data: data, children: [_jsx(PolarGrid, { stroke: "#E7E5DD" }), _jsx(PolarAngleAxis, { dataKey: "metric", tick: { fill: "#6B7368", fontSize: 11, fontFamily: "IBM Plex Sans" } }), _jsx(PolarRadiusAxis, { angle: 90, domain: [0, 100], tick: false, axisLine: false }), _jsx(Radar, { name: "FarmScore", dataKey: "value", stroke: "#2D5016", fill: "#2D5016", fillOpacity: 0.22, strokeWidth: 2 })] }) }) }));
}
