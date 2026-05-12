import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import clsx from "clsx";
import { Shield, ShieldAlert, ShieldX, ShieldCheck } from "lucide-react";
const COPY = {
    low: { label: "Low Risk", cls: "badge-risk-low", Icon: ShieldCheck },
    moderate: { label: "Moderate Risk", cls: "badge-risk-moderate", Icon: Shield },
    high: { label: "High Risk", cls: "badge-risk-high", Icon: ShieldAlert },
    speculative: { label: "Speculative", cls: "badge-risk-speculative", Icon: ShieldX },
};
export default function RiskBandPill({ band, size = "md", className, }) {
    const meta = COPY[band] || COPY.moderate;
    const { Icon } = meta;
    const sizeCls = size === "sm" ? "text-[10px] px-2 py-0.5"
        : size === "lg" ? "text-sm px-3 py-1"
            : "text-xs px-2.5 py-0.5";
    return (_jsxs("span", { className: clsx("badge", meta.cls, sizeCls, className), children: [_jsx(Icon, { size: size === "lg" ? 14 : 12, strokeWidth: 2.2 }), meta.label] }));
}
