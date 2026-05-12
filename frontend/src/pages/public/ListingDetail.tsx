import { useMemo } from "react";
import { useParams, Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  MapPin, Sprout, Calendar, FileText, ArrowLeft, Droplets, AlertTriangle, ScrollText,
} from "lucide-react";
import { api } from "@/lib/api";
import {
  fmtEGP, fmtEGPCompact, fmtFeddan, fmtPct, fmtRange, modelLabel, cropLabel,
} from "@/lib/format";
import FarmScoreBadge from "@/components/FarmScoreBadge";
import SubScoreRadar from "@/components/SubScoreRadar";
import RiskBandPill from "@/components/RiskBandPill";
import CompletenessMeter from "@/components/CompletenessMeter";
import AIInsightCard, { RedFlagRow } from "@/components/AIInsightCard";
import InvestmentPanel from "@/components/InvestmentPanel";
import RiskOutlookBanner from "@/components/RiskOutlookBanner";

import type { InsightsBundle, Listing as ListingT, FarmScore as FarmScoreT } from "@/lib/api";

function insightsIncomplete(ins: InsightsBundle | null | undefined): boolean {
  if (!ins) return true;
  if (ins.thesis?.trim()) return false;
  if (ins.comparables?.trim()) return false;
  if (ins.red_flags?.length) return false;
  if (ins.recommendations?.length) return false;
  return true;
}

export default function ListingDetail() {
  const qc = useQueryClient();
  const { listingId = "" } = useParams();

  const detailQ = useQuery({
    queryKey: ["listing", listingId],
    queryFn: () => api.getListing(listingId),
    enabled: !!listingId,
  });

  const completenessQ = useQuery({
    queryKey: ["completeness", listingId],
    queryFn: () => api.getCompleteness(listingId),
    enabled: !!listingId,
  });

  const allListingsQ = useQuery({
    queryKey: ["listings", "active"],
    queryFn: () => api.listListings({ status: "active" }),
  });

  const shouldBootstrapInsights = Boolean(
    listingId &&
      detailQ.isSuccess &&
      detailQ.data?.farmscore &&
      insightsIncomplete(detailQ.data.insights),
  );

  const insightBootstrapQ = useQuery({
    queryKey: ["insights-bootstrap", listingId],
    queryFn: async () => {
      const bundle = await api.generateInsights(listingId);
      await qc.invalidateQueries({ queryKey: ["listing", listingId] });
      return bundle;
    },
    enabled: shouldBootstrapInsights && !!listingId,
    staleTime: Infinity,
    retry: 1,
  });

  const insightsEff = useMemo(() => {
    const cached = detailQ.data?.insights;
    if (cached && !insightsIncomplete(cached)) return cached;
    return insightBootstrapQ.data ?? cached ?? null;
  }, [detailQ.data?.insights, insightBootstrapQ.data]);

  if (detailQ.isError) {
    return (
      <div className="container-wide py-16 space-y-3">
        <p className="text-risk-speculative font-medium">Could not load this listing.</p>
        <p className="text-sm text-mute">
          Is the API running and <code className="font-mono text-ink">VITE_BACKEND_URL</code> correct?
        </p>
        <pre className="text-xs bg-bg p-3 rounded border border-line overflow-auto max-h-40">
          {(detailQ.error as Error)?.message ?? String(detailQ.error)}
        </pre>
      </div>
    );
  }

  if (detailQ.isLoading || !detailQ.data) {
    return (
      <div className="container-wide py-16 text-center text-mute">Loading listing…</div>
    );
  }

  const { listing, farmscore, documents: documentsRaw } = detailQ.data;
  const documents = documentsRaw ?? [];
  const aiBootstrapping =
    !!(insightBootstrapQ.isFetching || insightBootstrapQ.isPending || insightBootstrapQ.isLoading);

  const comparables = (allListingsQ.data || [])
    .filter((l) => l.id !== listing.id && (l.governorate === listing.governorate || l.primary_crop === listing.primary_crop))
    .slice(0, 6);

  return (
    <div>
      {/* HERO */}
      <section className="bg-surface border-b border-line">
        <div className="container-wide py-6">
          <Link
            to="/marketplace"
            className="inline-flex items-center gap-1 text-xs text-mute hover:text-ink mb-3"
          >
            <ArrowLeft size={12} /> Back to marketplace
          </Link>

          <div className="grid lg:grid-cols-[1fr,360px] gap-8 items-start">
            {/* Left: image + meta */}
            <div>
              <div className="relative aspect-[16/9] rounded-card overflow-hidden bg-bg">
                {listing.hero_image_url && (
                  <img src={listing.hero_image_url} alt={listing.name} className="w-full h-full object-cover" />
                )}
                <div className="absolute top-4 left-4 flex gap-2">
                  {farmscore && <RiskBandPill band={farmscore.risk_band} size="lg" />}
                  <span className="badge bg-surface/90 text-ink border border-line">
                    <MapPin size={11} /> {listing.governorate}
                  </span>
                </div>
              </div>

              <div className="mt-5">
                <h1 className="font-display text-4xl text-ink">{listing.name}</h1>
                <div className="mt-2 flex flex-wrap items-center gap-4 text-sm text-mute">
                  <span className="flex items-center gap-1"><Sprout size={14} /> {cropLabel(listing.primary_crop)}</span>
                  <span>·</span>
                  <span>{fmtFeddan(listing.land_size_feddan)}</span>
                  <span>·</span>
                  <span>{listing.years_operating} yrs operating</span>
                  <span>·</span>
                  <span className="capitalize">{listing.current_use_status}</span>
                </div>

                {listing.description && (
                  <p className="mt-4 text-sm text-ink leading-relaxed max-w-3xl">{listing.description}</p>
                )}

                <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <KeyStat label="Asking / fed" value={fmtEGPCompact(listing.asking_price_egp_per_feddan)} />
                  <KeyStat label="Total valuation" value={fmtEGPCompact(listing.total_valuation_egp)} />
                  <KeyStat label="Min investment" value={fmtEGPCompact(listing.min_investment_egp)} />
                  <KeyStat
                    label="Models"
                    value={(listing.investment_models ?? ["fractional_land"]).map(modelLabel).join(" · ")}
                  />
                </div>
              </div>
            </div>

            {/* Right: FarmScore + investment panel placeholder */}
            <div className="space-y-5">
              {farmscore && (
                <div className="surface-elevated p-5 text-center">
                  <FarmScoreBadge
                    composite={farmscore.composite_score}
                    std={farmscore.score_std_dev}
                    subScores={farmscore.sub_scores}
                    size={210}
                  />
                  <p className="mt-2 text-xs text-mute italic">
                    Composite score, ± standard deviation from Bayesian Linear Regression posterior.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {farmscore && <RiskOutlookBanner listing={listing} farmscore={farmscore} />}

      {/* MAIN CONTENT */}
      <section className="container-wide py-10">
        <div className="grid lg:grid-cols-[1fr,360px] gap-8 items-start">
          <div className="space-y-8">
            {/* FarmScore breakdown */}
            {farmscore && (
              <div className="surface p-6">
                <h2 className="text-lg font-medium text-ink mb-1">FarmScore Breakdown</h2>
                <p className="text-xs text-mute mb-4">
                  Each sub-score is independently computed from declared data + uploaded documents.
                </p>
                <div className="grid md:grid-cols-2 gap-6">
                  <SubScoreRadar sub={farmscore.sub_scores} />
                  <div className="space-y-2">
                    {Object.entries(farmscore.sub_scores).map(([k, v]) => (
                      <SubScoreRow key={k} name={k} value={v as number} />
                    ))}
                    {completenessQ.data && (
                      <div className="mt-4 pt-4 border-t border-line">
                        <CompletenessMeter
                          pct={completenessQ.data.completeness_pct}
                          uploadedRequired={completenessQ.data.uploaded_required}
                          uploadedOptional={completenessQ.data.uploaded_optional}
                          showSlots={false}
                        />
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-2xl text-ink">AI Due Diligence</h2>
              {aiBootstrapping && (
                <span className="text-xs text-accent font-medium animate-pulse">Generating via Gemini/Groq (can take ~10–40s)</span>
              )}
            </div>

            {/* AI INSIGHTS */}
            <div className="grid md:grid-cols-2 gap-5">
              <AIInsightCard variant="thesis" generatedAt={insightsEff?.generated_at}>
                {insightsEff?.thesis ? (
                  <p>{insightsEff.thesis}</p>
                ) : aiBootstrapping ? (
                  <p className="text-mute italic">Calling LLM providers for thesis narrative…</p>
                ) : insightBootstrapQ.isError ? (
                  <p className="text-risk-speculative text-sm">Could not generate thesis (check Gemini/Groq keys on the backend).</p>
                ) : (
                  <p className="text-mute italic">No thesis cached yet.</p>
                )}
              </AIInsightCard>

              <AIInsightCard variant="red_flags" generatedAt={insightsEff?.generated_at}>
                {insightsEff && insightsEff.red_flags.length > 0 ? (
                  <div>
                    {insightsEff.red_flags.map((f, i) => (
                      <RedFlagRow key={i} {...f} />
                    ))}
                  </div>
                ) : aiBootstrapping ? (
                  <p className="text-mute italic">Screening disclosures for red-flag patterns…</p>
                ) : (
                  <p className="text-mute italic">No material red flags identified.</p>
                )}
              </AIInsightCard>

              <AIInsightCard variant="comparables" generatedAt={insightsEff?.generated_at}>
                {insightsEff?.comparables ? (
                  <p>{insightsEff.comparables}</p>
                ) : aiBootstrapping ? (
                  <p className="text-mute italic">Synthesizing governorate comps…</p>
                ) : (
                  <p className="text-mute italic">No comparables narrative yet.</p>
                )}
              </AIInsightCard>

              <AIInsightCard variant="recommendations" generatedAt={insightsEff?.generated_at}>
                {insightsEff && insightsEff.recommendations.length > 0 ? (
                  <ul className="space-y-2">
                    {insightsEff.recommendations.map((r, i) => (
                      <li key={i} className="flex gap-2">
                        <span className="text-accent">•</span>
                        <div>
                          <div className="text-ink">{r.recommendation}</div>
                          <div className="text-xs text-mute mt-0.5">{r.impact}</div>
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : aiBootstrapping ? (
                  <p className="text-mute italic">Drafting landowner playbook items…</p>
                ) : (
                  <p className="text-mute italic">No recommendations available.</p>
                )}
              </AIInsightCard>
            </div>

            {/* Financial Projections */}
            {farmscore && (
              <FinancialProjections farmscore={farmscore} listing={listing} />
            )}

            {/* Document Vault */}
            <div className="surface p-6">
              <h2 className="text-lg font-medium text-ink mb-1">Document Vault</h2>
              <p className="text-xs text-mute mb-4">
                Documents reviewed by the AI scoring + insights engines. Full files available to committed investors.
              </p>
              {documents.length === 0 ? (
                <p className="text-sm text-mute italic">No documents uploaded yet.</p>
              ) : (
                <ul className="divide-y divide-line">
                  {documents.map((d) => (
                    <li key={d.id} className="flex items-center gap-3 py-2.5">
                      <FileText size={16} className="text-mute" />
                      <div className="flex-1">
                        <div className="text-sm text-ink">{d.document_type}</div>
                        {d.ocr_excerpt && (
                          <div className="text-[11px] text-mute mt-0.5 line-clamp-1">
                            {d.ocr_excerpt}
                          </div>
                        )}
                      </div>
                      <span className={`text-[10px] uppercase tracking-widest font-semibold ${
                        d.upload_status === "verified" ? "text-risk-low" :
                        d.upload_status === "flagged" ? "text-risk-speculative" : "text-mute"
                      }`}>
                        {d.upload_status}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Comparable carousel */}
            {comparables.length > 0 && (
              <div>
                <h2 className="font-display text-2xl text-ink mb-3">Comparable listings</h2>
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {comparables.slice(0, 3).map((c) => (
                    <Link
                      key={c.id}
                      to={`/listings/${c.id}`}
                      className="surface p-4 hover:shadow-card transition block"
                    >
                      <div className="text-xs text-mute">{c.governorate}</div>
                      <div className="font-medium text-ink text-sm mt-0.5 truncate">{c.name}</div>
                      <div className="text-xs text-mute mt-1">
                        {fmtFeddan(c.land_size_feddan)} · {fmtEGPCompact(c.asking_price_egp_per_feddan)}/fed
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* RIGHT COLUMN — Investment panel */}
          <InvestmentPanel listing={listing} farmscore={farmscore} />
        </div>
      </section>
    </div>
  );
}

function KeyStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="surface px-3 py-2">
      <div className="text-[10px] uppercase tracking-widest text-mute">{label}</div>
      <div className="text-ink font-medium mt-0.5 numeric">{value}</div>
    </div>
  );
}

function SubScoreRow({ name, value }: { name: string; value: number }) {
  const niceName = name.charAt(0).toUpperCase() + name.slice(1);
  const v = Number.isFinite(value) ? value : 0;
  const color = v >= 75 ? "#2D7D46" : v >= 60 ? "#D4A017" : v >= 45 ? "#E8620A" : "#C0392B";
  return (
    <div>
      <div className="flex items-center justify-between text-sm">
        <span className="text-ink">{niceName}</span>
        <span className="numeric font-medium">{v.toFixed(0)}</span>
      </div>
      <div className="h-1 bg-line rounded-full mt-1 overflow-hidden">
        <div
          className="h-full transition-[width] duration-700"
          style={{ width: `${v}%`, background: color }}
        />
      </div>
    </div>
  );
}

function FinancialProjections({ listing, farmscore }: { listing: ListingT; farmscore: FarmScoreT }) {
  const hasHybrid = (listing.investment_models ?? []).includes("hybrid");
  return (
    <div className="surface p-6">
      <h2 className="text-lg font-medium text-ink mb-1">Financial Projections</h2>
      <p className="text-xs text-mute mb-5">
        Distribution-based ranges derived from the BLR posterior, governorate appreciation history, and lease data.
      </p>
      <div className="grid sm:grid-cols-3 gap-4">
        <ProjBlock
          title="Annual Cash Yield"
          range={fmtRange(farmscore.projected_yield_low, farmscore.projected_yield_high)}
        />
        <ProjBlock
          title="Annual Appreciation"
          range={fmtRange(farmscore.projected_appreciation_low, farmscore.projected_appreciation_high)}
        />
        <ProjBlock
          title="Blended IRR (Hybrid)"
          range={hasHybrid ? fmtRange(farmscore.blended_irr_low, farmscore.blended_irr_high) : "Hybrid model not offered"}
          dim={!hasHybrid}
        />
      </div>
      <p className="text-[11px] text-mute italic mt-4">
        These are AI-projected ranges, not guarantees. Returns depend on harvest outcomes, market prices, currency, and operational execution.
      </p>
    </div>
  );
}

function ProjBlock({ title, range, dim }: { title: string; range: string; dim?: boolean }) {
  return (
    <div className={`rounded-md border border-line p-4 ${dim ? "opacity-50" : ""}`}>
      <div className="text-[10px] uppercase tracking-widest text-mute">{title}</div>
      <div className="font-display text-2xl text-ink mt-1 numeric">{range}</div>
    </div>
  );
}
