import { useEffect, useMemo, useRef } from "react";
import {
  MapContainer,
  TileLayer,
  CircleMarker,
  Popup,
  useMap,
  AttributionControl,
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Link } from "react-router-dom";
import type { FarmScore, Listing } from "@/lib/api";
import { riskColor } from "@/lib/format";

/**
 * Map view using OpenStreetMap tiles via react-leaflet (no API key required).
 *
 * Each listing is rendered as a colored CircleMarker keyed by risk band.
 * Click → popup with brief stats + a link into the listing detail page.
 */

const INITIAL_CENTER: [number, number] = [28.5, 30.8]; // central Egypt
const INITIAL_ZOOM = 6;

type Props = {
  listings: Listing[];
  scoresByListingId: Record<string, FarmScore | undefined | null>;
  onListingClick?: (id: string) => void;
  height?: number;
};

export default function MapView({
  listings,
  scoresByListingId,
  onListingClick,
  height = 480,
}: Props) {
  const markers = useMemo(
    () =>
      listings
        .filter((l) => Number.isFinite(l.coordinates_lat) && Number.isFinite(l.coordinates_lon))
        .map((l) => {
          const score = scoresByListingId[l.id];
          return {
            listing: l,
            score: score ?? null,
            color: riskColor(score?.risk_band || "moderate"),
          };
        }),
    [listings, scoresByListingId]
  );

  return (
    <div
      className="rounded-card overflow-hidden border border-line shadow-soft relative"
      style={{ height }}
    >
      <MapContainer
        center={INITIAL_CENTER}
        zoom={INITIAL_ZOOM}
        minZoom={4}
        maxZoom={17}
        scrollWheelZoom
        style={{ height: "100%", width: "100%" }}
        attributionControl={false}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <AttributionControl position="bottomright" prefix={false} />

        <FitToBounds markers={markers} />

        {markers.map(({ listing, score, color }) => (
          <CircleMarker
            key={listing.id}
            center={[listing.coordinates_lat, listing.coordinates_lon]}
            radius={9}
            pathOptions={{
              color: "#FFFFFF",
              weight: 2,
              fillColor: color,
              fillOpacity: 0.92,
            }}
          >
            <Popup>
              <div className="text-sm p-1 max-w-[15rem]">
                <div className="font-medium text-ink leading-tight">{listing.name}</div>
                <div className="text-mute text-xs mt-0.5">
                  {listing.governorate} · {listing.primary_crop}
                </div>
                {score && (
                  <div className="mt-1 text-xs text-ink">
                    <span className="font-medium">Score {score.composite_score.toFixed(0)}</span>
                    {" · "}
                    <span className="capitalize">{score.risk_band}</span>
                  </div>
                )}
                {onListingClick ? (
                  <button
                    type="button"
                    onClick={() => onListingClick(listing.id)}
                    className="mt-2 text-primary text-xs hover:underline"
                  >
                    View listing →
                  </button>
                ) : (
                  <Link
                    to={`/listings/${listing.id}`}
                    className="mt-2 text-primary text-xs hover:underline inline-block"
                  >
                    View listing →
                  </Link>
                )}
              </div>
            </Popup>
          </CircleMarker>
        ))}
      </MapContainer>
    </div>
  );
}

/** Fit the map to the marker set once on mount / when markers change. */
function FitToBounds({
  markers,
}: {
  markers: Array<{ listing: Listing }>;
}) {
  const map = useMap();
  const fitted = useRef(false);

  useEffect(() => {
    if (!map || markers.length === 0) return;
    const bounds = L.latLngBounds(
      markers.map((m) => [m.listing.coordinates_lat, m.listing.coordinates_lon] as [number, number])
    );
    if (bounds.isValid()) {
      map.fitBounds(bounds, { padding: [40, 40], maxZoom: 9 });
      fitted.current = true;
    }
  }, [map, markers]);

  return null;
}
