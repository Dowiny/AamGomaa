import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useMemo, useRef } from "react";
import { MapContainer, TileLayer, CircleMarker, Popup, useMap, AttributionControl, } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Link } from "react-router-dom";
import { riskColor } from "@/lib/format";
/**
 * Map view using OpenStreetMap tiles via react-leaflet (no API key required).
 *
 * Each listing is rendered as a colored CircleMarker keyed by risk band.
 * Click → popup with brief stats + a link into the listing detail page.
 */
const INITIAL_CENTER = [28.5, 30.8]; // central Egypt
const INITIAL_ZOOM = 6;
export default function MapView({ listings, scoresByListingId, onListingClick, height = 480, }) {
    const markers = useMemo(() => listings
        .filter((l) => Number.isFinite(l.coordinates_lat) && Number.isFinite(l.coordinates_lon))
        .map((l) => {
        const score = scoresByListingId[l.id];
        return {
            listing: l,
            score: score ?? null,
            color: riskColor(score?.risk_band || "moderate"),
        };
    }), [listings, scoresByListingId]);
    return (_jsx("div", { className: "rounded-card overflow-hidden border border-line shadow-soft relative", style: { height }, children: _jsxs(MapContainer, { center: INITIAL_CENTER, zoom: INITIAL_ZOOM, minZoom: 4, maxZoom: 17, scrollWheelZoom: true, style: { height: "100%", width: "100%" }, attributionControl: false, children: [_jsx(TileLayer, { attribution: '\u00A9 <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors', url: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" }), _jsx(AttributionControl, { position: "bottomright", prefix: false }), _jsx(FitToBounds, { markers: markers }), markers.map(({ listing, score, color }) => (_jsx(CircleMarker, { center: [listing.coordinates_lat, listing.coordinates_lon], radius: 9, pathOptions: {
                        color: "#FFFFFF",
                        weight: 2,
                        fillColor: color,
                        fillOpacity: 0.92,
                    }, children: _jsx(Popup, { children: _jsxs("div", { className: "text-sm p-1 max-w-[15rem]", children: [_jsx("div", { className: "font-medium text-ink leading-tight", children: listing.name }), _jsxs("div", { className: "text-mute text-xs mt-0.5", children: [listing.governorate, " \u00B7 ", listing.primary_crop] }), score && (_jsxs("div", { className: "mt-1 text-xs text-ink", children: [_jsxs("span", { className: "font-medium", children: ["Score ", score.composite_score.toFixed(0)] }), " · ", _jsx("span", { className: "capitalize", children: score.risk_band })] })), onListingClick ? (_jsx("button", { type: "button", onClick: () => onListingClick(listing.id), className: "mt-2 text-primary text-xs hover:underline", children: "View listing \u2192" })) : (_jsx(Link, { to: `/listings/${listing.id}`, className: "mt-2 text-primary text-xs hover:underline inline-block", children: "View listing \u2192" }))] }) }) }, listing.id)))] }) }));
}
/** Fit the map to the marker set once on mount / when markers change. */
function FitToBounds({ markers, }) {
    const map = useMap();
    const fitted = useRef(false);
    useEffect(() => {
        if (!map || markers.length === 0)
            return;
        const bounds = L.latLngBounds(markers.map((m) => [m.listing.coordinates_lat, m.listing.coordinates_lon]));
        if (bounds.isValid()) {
            map.fitBounds(bounds, { padding: [40, 40], maxZoom: 9 });
            fitted.current = true;
        }
    }, [map, markers]);
    return null;
}
