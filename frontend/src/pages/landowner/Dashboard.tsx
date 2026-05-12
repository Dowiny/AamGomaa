import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Plus, ArrowRight, FileText } from "lucide-react";
import { api } from "@/lib/api";
import { usePersona } from "@/lib/mock-user";
import { fmtEGPCompact, fmtFeddan } from "@/lib/format";
import RiskBandPill from "@/components/RiskBandPill";
import FarmScoreBadge from "@/components/FarmScoreBadge";

export default function LandownerDashboard() {
  const [persona] = usePersona();

  const listingsQ = useQuery({
    queryKey: ["listings", "all"],
    queryFn: () => api.listListings(),
  });

  const myListings = (listingsQ.data || []).filter((l) => l.landowner_id === persona.userId);
  // Fall back: show all if no landowner matches (demo convenience)
  const showListings = myListings.length > 0 ? myListings : (listingsQ.data || []).slice(0, 3);

  return (
    <div className="container-wide py-8 space-y-6">
      <header className="flex items-end justify-between gap-3 flex-wrap">
        <div>
          <h1 className="font-display text-3xl text-ink">Landowner Dashboard</h1>
          <p className="text-sm text-mute">
            {myListings.length > 0
              ? `${myListings.length} of your listings`
              : "Preview mode — showing 3 sample listings"}
          </p>
        </div>
        <Link to="/landowner/listings/new" className="btn-primary">
          <Plus size={14} /> New listing
        </Link>
      </header>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
        {showListings.map((l) => (
          <ListingTile key={l.id} listingId={l.id} />
        ))}
      </div>
    </div>
  );
}

function ListingTile({ listingId }: { listingId: string }) {
  const q = useQuery({ queryKey: ["listing", listingId], queryFn: () => api.getListing(listingId) });
  const completenessQ = useQuery({
    queryKey: ["completeness", listingId],
    queryFn: () => api.getCompleteness(listingId),
  });

  if (!q.data) return <div className="surface p-5 h-40 animate-pulse bg-bg" />;
  const { listing, farmscore } = q.data;
  return (
    <div className="surface p-5">
      <div className="flex items-start gap-3">
        <div className="flex-1 min-w-0">
          <div className="text-xs text-mute uppercase tracking-wider">{listing.listing_status}</div>
          <h3 className="font-medium text-ink truncate">{listing.name}</h3>
          <div className="text-xs text-mute">{listing.governorate} · {fmtFeddan(listing.land_size_feddan)}</div>
        </div>
        {farmscore && (
          <FarmScoreBadge composite={farmscore.composite_score} size={70} showLabel={false} subScores={farmscore.sub_scores} />
        )}
      </div>

      <div className="mt-3 flex items-center gap-2">
        {farmscore && <RiskBandPill band={farmscore.risk_band} size="sm" />}
        <span className="text-xs text-mute numeric">
          {fmtEGPCompact(listing.raised_so_far_egp)} / {fmtEGPCompact(listing.target_raise_egp)}
        </span>
      </div>

      <div className="mt-3 text-xs text-mute">
        Completeness: <span className="text-ink numeric">{completenessQ.data?.completeness_pct?.toFixed(0) ?? "—"}%</span>
      </div>

      <div className="mt-4 flex gap-2">
        <Link to={`/listings/${listing.id}`} className="btn-ghost flex-1 text-xs">View listing</Link>
        <Link to={`/landowner/listings/${listing.id}/documents`} className="btn-ghost flex-1 text-xs">
          <FileText size={12} /> Documents
        </Link>
      </div>
    </div>
  );
}
