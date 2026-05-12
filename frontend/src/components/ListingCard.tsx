import { Link } from "react-router-dom";
import { MapPin, Sprout, Calendar, TrendingUp } from "lucide-react";
import clsx from "clsx";
import type { FarmScore, Listing } from "@/lib/api";
import { fmtEGPCompact, fmtFeddan, fmtPct, fmtRange, cropLabel } from "@/lib/format";
import FarmScoreBadge from "./FarmScoreBadge";
import RiskBandPill from "./RiskBandPill";

type Props = {
  listing: Listing;
  farmscore?: FarmScore | null;
  className?: string;
};

export default function ListingCard({ listing, farmscore, className }: Props) {
  const fundedPct = Math.min(100, (listing.raised_so_far_egp / Math.max(1, listing.target_raise_egp)) * 100);
  const score = farmscore?.composite_score ?? null;
  const band = farmscore?.risk_band ?? "moderate";

  return (
    <Link
      to={`/listings/${listing.id}`}
      className={clsx(
        "group block surface overflow-hidden hover:shadow-card transition",
        className
      )}
    >
      <div className="relative h-44 bg-bg overflow-hidden">
        {listing.hero_image_url && (
          <img
            src={listing.hero_image_url}
            alt={listing.name}
            className="w-full h-full object-cover group-hover:scale-[1.03] transition duration-700"
          />
        )}
        <div className="absolute top-3 left-3">
          <RiskBandPill band={band} size="sm" />
        </div>
        {score != null && (
          <div className="absolute -bottom-8 right-4">
            <div className="rounded-full bg-surface shadow-card p-1.5">
              <FarmScoreBadge composite={score} std={null} size={64} showLabel={false} />
            </div>
          </div>
        )}
      </div>

      <div className="p-4 pt-5">
        <div className="flex items-start gap-2">
          <div className="flex-1 min-w-0">
            <h3 className="font-display text-lg text-ink truncate">{listing.name}</h3>
            <div className="flex items-center gap-3 text-xs text-mute mt-0.5">
              <span className="flex items-center gap-1">
                <MapPin size={11} /> {listing.governorate}
              </span>
              <span className="flex items-center gap-1">
                <Sprout size={11} /> {cropLabel(listing.primary_crop)}
              </span>
            </div>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
          <Stat label="Size" value={fmtFeddan(listing.land_size_feddan)} />
          <Stat label="Op. years" value={`${listing.years_operating}y`} />
          <Stat label="Min. invest" value={fmtEGPCompact(listing.min_investment_egp)} />
          <Stat
            label="Target"
            value={fmtEGPCompact(listing.target_raise_egp)}
          />
        </div>

        {farmscore && (
          <div className="mt-3 pt-3 border-t border-line">
            <div className="flex items-center justify-between text-xs text-mute mb-1">
              <span className="flex items-center gap-1">
                <TrendingUp size={11} /> Projected yield
              </span>
              <span className="numeric text-ink">
                {fmtRange(farmscore.projected_yield_low, farmscore.projected_yield_high)}
              </span>
            </div>
          </div>
        )}

        <div className="mt-3">
          <div className="h-1.5 bg-line rounded-full overflow-hidden">
            <div
              className="h-full bg-accent transition-[width] duration-700"
              style={{ width: `${fundedPct}%` }}
            />
          </div>
          <div className="flex justify-between text-[10px] text-mute mt-1 uppercase tracking-wider">
            <span>{fmtPct(fundedPct, 0)} funded</span>
            <span className="flex items-center gap-1">
              <Calendar size={9} />
              {listing.funding_deadline ? "Open" : "Pending"}
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md bg-bg/80 px-2 py-1.5">
      <div className="text-[10px] text-mute uppercase tracking-wider">{label}</div>
      <div className="text-ink font-medium numeric">{value}</div>
    </div>
  );
}
