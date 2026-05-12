/** Formatting helpers for currency, percent, feddan, dates. */
const EGP = new Intl.NumberFormat("en-EG", {
    style: "currency",
    currency: "EGP",
    maximumFractionDigits: 0,
});
const EGP_COMPACT = new Intl.NumberFormat("en-EG", {
    notation: "compact",
    maximumFractionDigits: 1,
});
export function fmtEGP(value) {
    if (value == null)
        return "—";
    return EGP.format(value);
}
export function fmtEGPCompact(value) {
    if (value == null)
        return "—";
    return `EGP ${EGP_COMPACT.format(value)}`;
}
export function fmtPct(value, digits = 1) {
    if (value == null)
        return "—";
    return `${value.toFixed(digits)}%`;
}
export function fmtRange(low, high) {
    if (low == null || high == null)
        return "—";
    return `${low.toFixed(1)}% – ${high.toFixed(1)}%`;
}
export function fmtFeddan(value) {
    if (value == null)
        return "—";
    return `${value.toFixed(1)} fed`;
}
export function fmtScore(value, digits = 0) {
    if (value == null)
        return "—";
    return value.toFixed(digits);
}
export function fmtDate(iso) {
    if (!iso)
        return "—";
    try {
        return new Date(iso).toLocaleDateString("en-EG", {
            year: "numeric",
            month: "short",
            day: "numeric",
        });
    }
    catch {
        return "—";
    }
}
export function daysUntil(iso) {
    if (!iso)
        return null;
    const target = new Date(iso).getTime();
    const now = Date.now();
    return Math.max(0, Math.ceil((target - now) / 86_400_000));
}
export function cropLabel(slug) {
    return slug.charAt(0).toUpperCase() + slug.slice(1).replace(/_/g, " ");
}
export function modelLabel(model) {
    switch (model) {
        case "fractional_land":
            return "Fractional Land";
        case "farm_operations":
            return "Farm Operations";
        case "hybrid":
            return "Hybrid";
        default:
            return model;
    }
}
export function riskColor(band) {
    switch (band) {
        case "low":
            return "#2D7D46";
        case "moderate":
            return "#D4A017";
        case "high":
            return "#E8620A";
        case "speculative":
            return "#C0392B";
        default:
            return "#6B7368";
    }
}
