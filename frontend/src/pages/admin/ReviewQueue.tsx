import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { ShieldCheck, FileWarning, Activity } from "lucide-react";
import { api } from "@/lib/api";
import { fmtEGPCompact } from "@/lib/format";

export default function AdminReviewQueue() {
  const listingsQ = useQuery({
    queryKey: ["listings", "all"],
    queryFn: () => api.listListings(),
  });
  const modelInfoQ = useQuery({
    queryKey: ["model", "info"],
    queryFn: () => api.modelInfo(),
  });

  const all = listingsQ.data || [];
  const pending = all.filter((l) => l.listing_status === "pending_review" || l.listing_status === "draft");
  const active = all.filter((l) => l.listing_status === "active");
  const flagged: typeof all = [];

  return (
    <div className="container-wide py-8 space-y-6">
      <header>
        <h1 className="font-display text-3xl text-ink">Admin Review Queue</h1>
        <p className="text-sm text-mute">Minimal admin surface for the demo: listings needing review and model status.</p>
      </header>

      <div className="grid sm:grid-cols-3 gap-4">
        <Kpi icon={Activity} label="Pending review" value={pending.length.toString()} />
        <Kpi icon={ShieldCheck} label="Active listings" value={active.length.toString()} />
        <Kpi icon={FileWarning} label="Flagged documents" value={flagged.length.toString()} />
      </div>

      <section className="surface p-5">
        <h2 className="text-base font-medium text-ink mb-3">Model status</h2>
        {modelInfoQ.data ? (
          <dl className="grid sm:grid-cols-3 gap-3 text-sm">
            <KV k="Version">{modelInfoQ.data.version}</KV>
            <KV k="Training samples">{modelInfoQ.data.n_samples}</KV>
            <KV k="Status">Healthy</KV>
          </dl>
        ) : (
          <p className="text-mute text-sm">Loading model info…</p>
        )}
      </section>

      <section className="surface p-5">
        <h2 className="text-base font-medium text-ink mb-3">Listings pending review</h2>
        {pending.length === 0 ? (
          <p className="text-sm text-mute italic">No listings pending review.</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-mute uppercase tracking-wider border-b border-line">
                <th className="py-2">Listing</th>
                <th>Governorate</th>
                <th>Target raise</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {pending.map((l) => (
                <tr key={l.id}>
                  <td className="py-2">{l.name}</td>
                  <td className="text-xs text-mute">{l.governorate}</td>
                  <td className="numeric">{fmtEGPCompact(l.target_raise_egp)}</td>
                  <td className="text-xs uppercase tracking-wider text-accent">{l.listing_status}</td>
                  <td>
                    <Link to={`/listings/${l.id}`} className="text-xs text-primary hover:underline">Open →</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="surface p-5">
        <h2 className="text-base font-medium text-ink mb-3">All active listings</h2>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-mute uppercase tracking-wider border-b border-line">
              <th className="py-2">Listing</th>
              <th>Governorate</th>
              <th>Crop</th>
              <th>Target</th>
              <th>Raised</th>
              <th></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {active.map((l) => (
              <tr key={l.id}>
                <td className="py-2">{l.name}</td>
                <td className="text-xs text-mute">{l.governorate}</td>
                <td className="text-xs">{l.primary_crop}</td>
                <td className="numeric">{fmtEGPCompact(l.target_raise_egp)}</td>
                <td className="numeric">{fmtEGPCompact(l.raised_so_far_egp)}</td>
                <td>
                  <Link to={`/listings/${l.id}`} className="text-xs text-primary hover:underline">View →</Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}

function Kpi({ icon: Icon, label, value }: { icon: typeof Activity; label: string; value: string }) {
  return (
    <div className="surface p-4">
      <div className="flex items-center justify-between">
        <span className="text-[10px] uppercase tracking-widest text-mute">{label}</span>
        <Icon size={14} className="text-mute" />
      </div>
      <div className="font-display text-2xl text-ink mt-1">{value}</div>
    </div>
  );
}

function KV({ k, children }: { k: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="text-[10px] uppercase tracking-widest text-mute">{k}</div>
      <div className="text-ink mt-0.5 numeric">{children}</div>
    </div>
  );
}
