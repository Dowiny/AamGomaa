import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { CheckCircle2, Calendar, AlertCircle } from "lucide-react";
import clsx from "clsx";
import { api, Listing, FarmScore, InvestmentModel } from "@/lib/api";
import { fmtEGP, fmtEGPCompact, fmtPct, daysUntil, modelLabel } from "@/lib/format";

export default function InvestmentPanel({
  listing,
  farmscore,
}: {
  listing: Listing;
  farmscore: FarmScore | null;
}) {
  const modelsOffered = listing.investment_models?.length ? listing.investment_models : (["fractional_land"] as InvestmentModel[]);
  const [amount, setAmount] = useState<number>(listing.min_investment_egp);
  const [model, setModel] = useState<InvestmentModel>(modelsOffered[0]!);
  const [success, setSuccess] = useState<string | null>(null);

  const fundedPct = Math.min(100, (listing.raised_so_far_egp / Math.max(1, listing.target_raise_egp)) * 100);
  const remaining = Math.max(0, listing.target_raise_egp - listing.raised_so_far_egp);
  const daysLeft = daysUntil(listing.funding_deadline);

  const invest = useMutation({
    mutationFn: () =>
      api.createInvestment({
        listing_id: listing.id,
        amount_egp: amount,
        investment_model: model,
      }),
    onSuccess: (inv) => {
      setSuccess(`Committed ${fmtEGP(inv.amount_egp)} (${inv.ownership_pct.toFixed(2)}% ownership).`);
    },
  });

  const ownership = (amount / Math.max(1, listing.total_valuation_egp)) * 100;
  const feddanEquivalent = (amount / Math.max(1, listing.asking_price_egp_per_feddan));

  return (
    <aside className="surface-elevated p-5 lg:sticky lg:top-24">
      <div className="space-y-1">
        <div className="text-xs uppercase tracking-widest text-mute">Target raise</div>
        <div className="font-display text-3xl text-ink">{fmtEGPCompact(listing.target_raise_egp)}</div>
      </div>

      <div className="mt-3">
        <div className="h-2 bg-line rounded-full overflow-hidden">
          <div
            className="h-full bg-accent transition-[width] duration-700"
            style={{ width: `${fundedPct}%` }}
          />
        </div>
        <div className="flex justify-between text-xs text-mute mt-1.5">
          <span className="numeric text-ink font-medium">{fmtEGPCompact(listing.raised_so_far_egp)}</span>
          <span>{fmtPct(fundedPct, 0)} funded</span>
        </div>
      </div>

      {daysLeft !== null && (
        <div className="mt-3 flex items-center gap-2 text-xs text-mute">
          <Calendar size={12} />
          {daysLeft} days remaining · {fmtEGPCompact(remaining)} to target
        </div>
      )}

      {modelsOffered.length > 1 && (
        <div className="mt-5">
          <div className="text-xs uppercase tracking-widest text-mute mb-1.5">Model</div>
          <div className="inline-flex rounded-md border border-line bg-bg p-0.5 w-full">
            {modelsOffered.map((m) => (
              <button
                key={m}
                onClick={() => setModel(m)}
                className={clsx(
                  "flex-1 text-xs py-1.5 rounded transition",
                  model === m ? "bg-primary text-white" : "text-mute hover:text-ink"
                )}
              >
                {modelLabel(m)}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="mt-5">
        <label className="text-xs uppercase tracking-widest text-mute">Your investment (EGP)</label>
        <input
          type="number"
          min={listing.min_investment_egp}
          step={listing.min_investment_egp}
          value={amount}
          onChange={(e) => setAmount(parseInt(e.target.value) || 0)}
          className="input mt-1 numeric"
        />
        <div className="text-[11px] text-mute mt-1">
          Minimum {fmtEGP(listing.min_investment_egp)}
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
        <Calc label="Ownership" value={fmtPct(ownership, 3)} />
        <Calc label="≈ Feddan" value={`${feddanEquivalent.toFixed(2)} fed`} />
      </div>

      {farmscore && (
        <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
          <Calc
            label="Proj. yield"
            value={
              farmscore.projected_yield_low != null
                ? `${farmscore.projected_yield_low.toFixed(1)}–${farmscore.projected_yield_high?.toFixed(1)}%`
                : "—"
            }
          />
          <Calc
            label="Proj. appreciation"
            value={
              farmscore.projected_appreciation_low != null
                ? `${farmscore.projected_appreciation_low.toFixed(1)}–${farmscore.projected_appreciation_high?.toFixed(1)}%`
                : "—"
            }
          />
        </div>
      )}

      {success ? (
        <div className="mt-4 p-3 rounded-md bg-primary-50 text-primary-700 text-sm flex items-start gap-2">
          <CheckCircle2 size={16} className="mt-0.5" />
          <div>
            <div className="font-medium">Investment confirmed</div>
            <div className="text-xs mt-0.5">{success}</div>
          </div>
        </div>
      ) : (
        <button
          type="button"
          disabled={invest.isPending || amount < listing.min_investment_egp}
          onClick={() => invest.mutate()}
          className="btn-primary w-full mt-5"
        >
          {invest.isPending ? "Processing…" : "Invest Now"}
        </button>
      )}

      {invest.error && (
        <div className="mt-2 text-xs text-risk-speculative flex gap-1.5">
          <AlertCircle size={12} className="mt-0.5" />
          <span>{(invest.error as Error).message}</span>
        </div>
      )}

      <p className="mt-3 text-[10px] text-mute italic leading-relaxed">
        Payment processing via secure escrow — integration with licensed Egyptian
        payment providers is a production-roadmap item. Funds are mock-tracked
        for the hackathon demo.
      </p>
    </aside>
  );
}

function Calc({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md bg-bg/80 px-3 py-1.5">
      <div className="text-[10px] uppercase tracking-wider text-mute">{label}</div>
      <div className="text-ink font-medium numeric">{value}</div>
    </div>
  );
}
