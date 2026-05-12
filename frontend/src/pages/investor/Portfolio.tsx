import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, LineChart, Line, XAxis, YAxis, CartesianGrid } from "recharts";
import { TrendingUp, Wallet, PiggyBank, ShieldCheck } from "lucide-react";
import { api } from "@/lib/api";
import { fmtEGP, fmtEGPCompact, fmtPct, modelLabel, riskColor } from "@/lib/format";
import RiskBandPill from "@/components/RiskBandPill";

export default function InvestorPortfolio() {
  const investmentsQ = useQuery({ queryKey: ["investments", "mine"], queryFn: () => api.listInvestments() });
  const distributionsQ = useQuery({ queryKey: ["distributions", "mine"], queryFn: () => api.listDistributions() });
  const listingsQ = useQuery({ queryKey: ["listings", "active"], queryFn: () => api.listListings({ status: "active" }) });

  const investments = investmentsQ.data || [];
  const listings = listingsQ.data || [];
  const distributions = distributionsQ.data || [];

  const listingsById = Object.fromEntries(listings.map((l) => [l.id, l]));

  const scoresQ = useQuery({
    queryKey: ["scores", "portfolio", investments.map((i) => i.listing_id).join(",")],
    queryFn: async () => {
      const entries = await Promise.all(
        investments.map(async (inv) => {
          try {
            const s = await api.getScore(inv.listing_id);
            return [inv.listing_id, s] as const;
          } catch {
            return [inv.listing_id, null] as const;
          }
        })
      );
      return Object.fromEntries(entries);
    },
    enabled: investments.length > 0,
  });

  const totalInvested = investments.reduce((sum, i) => sum + i.amount_egp, 0);
  const totalReceived = distributions.reduce((sum, d) => sum + d.amount_egp, 0);
  const portfolioFarmScore = investments.length
    ? investments.reduce((sum, i) => {
        const s = scoresQ.data?.[i.listing_id];
        return sum + (s?.composite_score ?? 60) * i.amount_egp;
      }, 0) / Math.max(1, totalInvested)
    : 0;

  const riskCounts = investments.reduce<Record<string, number>>((acc, inv) => {
    const band = scoresQ.data?.[inv.listing_id]?.risk_band ?? "moderate";
    acc[band] = (acc[band] ?? 0) + inv.amount_egp;
    return acc;
  }, {});

  const pieData = Object.entries(riskCounts).map(([k, v]) => ({ name: k, value: v }));

  // Synthetic cumulative-returns curve from distribution history
  const cumulativeData = distributions
    .slice()
    .sort((a, b) => new Date(a.paid_at).getTime() - new Date(b.paid_at).getTime())
    .reduce<{ date: string; cumulative: number }[]>((acc, d, i) => {
      const prev = acc[i - 1]?.cumulative ?? 0;
      acc.push({ date: new Date(d.paid_at).toLocaleDateString("en-EG", { month: "short", year: "2-digit" }), cumulative: prev + d.amount_egp });
      return acc;
    }, []);

  return (
    <div className="container-wide py-8 space-y-6">
      <header>
        <h1 className="font-display text-3xl text-ink">My Portfolio</h1>
        <p className="text-sm text-mute">All investments and distributions across the Keheilan marketplace.</p>
      </header>

      <div className="grid sm:grid-cols-4 gap-4">
        <Kpi icon={Wallet} label="Total invested" value={fmtEGPCompact(totalInvested)} />
        <Kpi icon={PiggyBank} label="Total received" value={fmtEGPCompact(totalReceived)} />
        <Kpi icon={ShieldCheck} label="Avg FarmScore" value={portfolioFarmScore ? portfolioFarmScore.toFixed(0) : "—"} />
        <Kpi icon={TrendingUp} label="Positions" value={investments.length.toString()} />
      </div>

      <div className="grid lg:grid-cols-[1fr,360px] gap-6">
        {/* Holdings table */}
        <section className="surface p-5">
          <h2 className="text-base font-medium text-ink mb-3">Holdings</h2>
          {investments.length === 0 ? (
            <p className="text-sm text-mute italic">
              No investments yet. <Link className="text-primary hover:underline" to="/marketplace">Browse marketplace →</Link>
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-mute uppercase tracking-wider border-b border-line">
                    <th className="py-2">Listing</th>
                    <th>Model</th>
                    <th className="text-right">Invested</th>
                    <th className="text-right">Ownership</th>
                    <th className="text-right">Risk</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {investments.map((inv) => {
                    const l = listingsById[inv.listing_id];
                    const score = scoresQ.data?.[inv.listing_id];
                    return (
                      <tr key={inv.id} className="hover:bg-bg/50">
                        <td className="py-3">
                          <Link to={`/listings/${inv.listing_id}`} className="text-ink hover:text-primary">
                            {l?.name || inv.listing_id.slice(0, 8)}
                          </Link>
                          <div className="text-xs text-mute">{l?.governorate}</div>
                        </td>
                        <td className="text-xs text-mute">{modelLabel(inv.investment_model)}</td>
                        <td className="text-right numeric">{fmtEGP(inv.amount_egp)}</td>
                        <td className="text-right numeric">{fmtPct(inv.ownership_pct, 3)}</td>
                        <td className="text-right">
                          {score ? <RiskBandPill band={score.risk_band} size="sm" /> : "—"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Risk distribution + chart */}
        <aside className="space-y-5">
          <div className="surface p-5">
            <h2 className="text-base font-medium text-ink mb-3">Risk distribution</h2>
            {pieData.length === 0 ? (
              <p className="text-xs text-mute italic">No data yet.</p>
            ) : (
              <div className="h-44">
                <ResponsiveContainer>
                  <PieChart>
                    <Pie data={pieData} dataKey="value" innerRadius={40} outerRadius={70} paddingAngle={2}>
                      {pieData.map((d, i) => (
                        <Cell key={i} fill={riskColor(d.name)} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v: number) => fmtEGP(v)} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          <div className="surface p-5">
            <h2 className="text-base font-medium text-ink mb-3">Cumulative distributions</h2>
            {cumulativeData.length === 0 ? (
              <p className="text-xs text-mute italic">No distributions received yet.</p>
            ) : (
              <div className="h-44">
                <ResponsiveContainer>
                  <LineChart data={cumulativeData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E7E5DD" />
                    <XAxis dataKey="date" tick={{ fontSize: 10, fill: "#6B7368" }} />
                    <YAxis tick={{ fontSize: 10, fill: "#6B7368" }} />
                    <Tooltip formatter={(v: number) => fmtEGP(v)} />
                    <Line dataKey="cumulative" stroke="#2D5016" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </aside>
      </div>

      <section className="surface p-5">
        <h2 className="text-base font-medium text-ink mb-3">Distribution history</h2>
        {distributions.length === 0 ? (
          <p className="text-sm text-mute italic">No distributions yet.</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-mute uppercase tracking-wider border-b border-line">
                <th className="py-2">Date</th>
                <th>Listing</th>
                <th>Period</th>
                <th>Type</th>
                <th className="text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {distributions.map((d, i) => (
                <tr key={i}>
                  <td className="py-2 text-xs text-mute">{new Date(d.paid_at).toLocaleDateString()}</td>
                  <td className="text-sm">{listingsById[d.listing_id]?.name || d.listing_id.slice(0, 8)}</td>
                  <td className="text-xs text-mute">{d.period}</td>
                  <td className="text-xs capitalize">{d.distribution_type}</td>
                  <td className="text-right numeric">{fmtEGP(d.amount_egp)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}

function Kpi({ icon: Icon, label, value }: { icon: typeof Wallet; label: string; value: string }) {
  return (
    <div className="surface p-4">
      <div className="flex items-center justify-between">
        <span className="text-[10px] uppercase tracking-widest text-mute">{label}</span>
        <Icon size={14} className="text-mute" />
      </div>
      <div className="font-display text-2xl text-ink mt-1 numeric">{value}</div>
    </div>
  );
}
