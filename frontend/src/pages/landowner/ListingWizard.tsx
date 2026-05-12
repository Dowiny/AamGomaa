import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, ArrowLeft, CheckCircle2 } from "lucide-react";
import FarmScoreBadge from "@/components/FarmScoreBadge";
import { ApiError, api } from "@/lib/api";
const STEPS = ["Basic info", "Financial", "Documents", "Review"];
const GOVS = [
  "Beheira", "Kafr El-Sheikh", "Fayyum", "Minya", "Sharqia",
  "Sohag", "Assiut", "New Valley", "Suez Canal Zone",
];
const CROPS = [
  "wheat", "maize", "rice", "cotton", "sugarcane", "vegetables",
  "citrus", "olives", "dates", "alfalfa", "clover",
];
function featureVectorPayload(form: {
  x1_soil_grade: number;
  x2_crop_productivity_idx: number;
  x3_yield_consistency: number;
  x4_avg_yield: number;
  x5_water_source_type: number;
  x6_irrigation_pct: number;
  x7_legal_status: number;
  x8_env_risk_flag: number;
  x9_years_operation: number;
  x10_doc_completeness_pct: number;
  x11_aridity_index: number;
  x12_distance_water_km: number;
  x13_log_size: number;
  x14_leased: number;
  x15_crop_diversity: number;
  land_size_feddan: number;
}) {
  return {
    x1_soil_grade: form.x1_soil_grade,
    x2_crop_productivity_idx: form.x2_crop_productivity_idx,
    x3_yield_consistency: form.x3_yield_consistency,
    x4_avg_yield: form.x4_avg_yield,
    x5_water_source_type: form.x5_water_source_type,
    x6_irrigation_pct: form.x6_irrigation_pct,
    x7_legal_status: form.x7_legal_status,
    x8_env_risk_flag: form.x8_env_risk_flag,
    x9_years_operation: form.x9_years_operation,
    x10_doc_completeness_pct: form.x10_doc_completeness_pct,
    x11_aridity_index: form.x11_aridity_index,
    x12_distance_water_km: form.x12_distance_water_km,
    x13_log_size: Math.log(Math.max(1, form.land_size_feddan)),
    x14_leased: form.x14_leased,
    x15_crop_diversity: form.x15_crop_diversity,
  };
}
export default function ListingWizard() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [step, setStep] = useState(0);
  const [previewScore, setPreviewScore] = useState<{ composite: number; std: number; sub: any } | null>(null);
  const [previewing, setPreviewing] = useState(false);
  const [form, setForm] = useState({
    name: "",
    governorate: "Beheira",
    primary_crop: "wheat",
    land_size_feddan: 50,
    years_operating: 5,
    coordinates_lat: 30.85,
    coordinates_lon: 30.34,
    current_use_status: "active" as const,
    asking_price_egp_per_feddan: 120000,
    current_annual_lease_egp: 0,
    investment_models: ["fractional_land"] as ("fractional_land" | "farm_operations" | "hybrid")[],
    min_investment_egp: 10000,
    target_raise_egp: 1000000,
    x1_soil_grade: 3,
    x2_crop_productivity_idx: 2.8,
    x3_yield_consistency: 3.5,
    x4_avg_yield: 2.8,
    x5_water_source_type: 2,
    x6_irrigation_pct: 90,
    x7_legal_status: 0.85,
    x8_env_risk_flag: 0,
    x9_years_operation: 5,
    x10_doc_completeness_pct: 30,
    x11_aridity_index: 0.15,
    x12_distance_water_km: 0.5,
    x13_log_size: Math.log(50),
    x14_leased: 0,
    x15_crop_diversity: 2,
  });
  const totalValuation = useMemo(
    () => form.land_size_feddan * form.asking_price_egp_per_feddan,
    [form.land_size_feddan, form.asking_price_egp_per_feddan]
  );
  const saveListing = useMutation({
    mutationFn: async () => {
      const models = form.investment_models.length ? form.investment_models : (["fractional_land"] as const);
      const fv = featureVectorPayload(form);
      const created = await api.createListing({
        name: form.name.trim() || `${form.primary_crop} parcel — ${form.governorate}`,
        description: `${form.primary_crop} operation (${form.land_size_feddan} feddan) in ${form.governorate}. Posted via Keheilan listing wizard.`,
        governorate: form.governorate,
        coordinates_lat: form.coordinates_lat,
        coordinates_lon: form.coordinates_lon,
        land_size_feddan: form.land_size_feddan,
        primary_crop: form.primary_crop,
        secondary_crops: [],
        years_operating: form.years_operating,
        current_use_status: form.current_use_status,
        asking_price_egp_per_feddan: form.asking_price_egp_per_feddan,
        total_valuation_egp: totalValuation,
        current_annual_lease_egp: form.current_annual_lease_egp || null,
        investment_models: models as typeof form.investment_models,
        min_investment_egp: form.min_investment_egp,
        target_raise_egp: form.target_raise_egp,
        feature_vector: fv,
      });
      try {
        await api.scoreFull(created.id);
      } catch {
        console.warn("[ListingWizard] scoreFull failed — listing saved without persisted score");
      }
      return created;
    },
    onSuccess: async (listing) => {
      await qc.invalidateQueries({ queryKey: ["listings"] });
      navigate(`/landowner/listings/${listing.id}/documents`);
    },
  });
  function update<K extends keyof typeof form>(k: K, v: (typeof form)[K]) {
    setForm((f) => ({ ...f, [k]: v }));
  }
  async function previewScoreNow() {
    setPreviewing(true);
    try {
      const result = await api.scorePreliminary({
        feature_vector: featureVectorPayload(form) as any,
        governorate: form.governorate,
        primary_crop: form.primary_crop,
        annual_lease_egp: form.current_annual_lease_egp || null,
        total_valuation_egp: totalValuation,
        investment_models: form.investment_models,
        preliminary: true,
      });
      setPreviewScore({
        composite: result.composite_score,
        std: result.score_std_dev,
        sub: result.sub_scores,
      });
    } catch (e) {
      console.error(e);
    } finally {
      setPreviewing(false);
    }
  }
  const saveErr =
    saveListing.error instanceof ApiError
      ? JSON.stringify(saveListing.error.payload ?? saveListing.error.message)
      : saveListing.error
        ? String(saveListing.error)
        : null;
  return (
    <div className="container-narrow py-8">
      <h1 className="font-display text-3xl text-ink">New Listing</h1>
      <ol className="mt-4 flex items-center gap-3 text-xs">
        {STEPS.map((s, i) => (
          <li key={s} className="flex items-center gap-2 flex-1">
            <span className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-[11px] ${
              i <= step ? "bg-primary text-white" : "bg-bg text-mute border border-line"
            }`}>
              {i + 1}
            </span>
            <span className={i <= step ? "text-ink" : "text-mute"}>{s}</span>
            {i < STEPS.length - 1 && <span className="flex-1 h-px bg-line" />}
          </li>
        ))}
      </ol>
      <section className="surface-elevated p-6 mt-5">
        {step === 0 && (
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Land name">
              <input className="input" value={form.name} onChange={(e) => update("name", e.target.value)} placeholder="e.g. Beheira Cotton Cooperative" />
            </Field>
            <Field label="Governorate">
              <select className="input" value={form.governorate} onChange={(e) => update("governorate", e.target.value)}>
                {GOVS.map((g) => <option key={g} value={g}>{g}</option>)}
              </select>
            </Field>
            <Field label="Primary crop">
              <select className="input" value={form.primary_crop} onChange={(e) => update("primary_crop", e.target.value)}>
                {CROPS.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </Field>
            <Field label="Land size (feddan)">
              <input type="number" className="input numeric" value={form.land_size_feddan}
                onChange={(e) => update("land_size_feddan", parseFloat(e.target.value) || 0)} />
            </Field>
            <Field label="Years operating">
              <input type="number" className="input numeric" value={form.years_operating}
                onChange={(e) => update("years_operating", parseInt(e.target.value) || 0)} />
            </Field>
            <Field label="Soil grade (1–5)">
              <input type="number" min={1} max={5} step={0.1} className="input numeric" value={form.x1_soil_grade}
                onChange={(e) => update("x1_soil_grade", parseFloat(e.target.value) || 1)} />
            </Field>
            <Field label="Water source">
              <select className="input" value={form.x5_water_source_type}
                onChange={(e) => update("x5_water_source_type", parseFloat(e.target.value))}>
                <option value={1}>Groundwater (well)</option>
                <option value={2}>Nile / canal</option>
                <option value={3}>Rain-fed</option>
              </select>
            </Field>
            <Field label="Irrigation coverage %">
              <input type="number" min={0} max={100} className="input numeric" value={form.x6_irrigation_pct}
                onChange={(e) => update("x6_irrigation_pct", parseFloat(e.target.value) || 0)} />
            </Field>
          </div>
        )}
        {step === 1 && (
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Asking price (EGP / feddan)">
              <input type="number" className="input numeric" value={form.asking_price_egp_per_feddan}
                onChange={(e) => update("asking_price_egp_per_feddan", parseFloat(e.target.value) || 0)} />
            </Field>
            <Field label="Total valuation (computed)">
              <div className="input numeric bg-bg">{totalValuation.toLocaleString()} EGP</div>
            </Field>
            <Field label="Current annual lease income (EGP, optional)">
              <input type="number" className="input numeric" value={form.current_annual_lease_egp}
                onChange={(e) => update("current_annual_lease_egp", parseFloat(e.target.value) || 0)} />
            </Field>
            <Field label="Minimum investment (EGP)">
              <input type="number" className="input numeric" value={form.min_investment_egp}
                onChange={(e) => update("min_investment_egp", parseFloat(e.target.value) || 0)} />
            </Field>
            <Field label="Target raise (EGP)">
              <input type="number" className="input numeric" value={form.target_raise_egp}
                onChange={(e) => update("target_raise_egp", parseFloat(e.target.value) || 0)} />
            </Field>
            <Field label="Investment model(s)">
              <div className="flex flex-wrap gap-2">
                {(["fractional_land", "farm_operations", "hybrid"] as const).map((m) => (
                  <label key={m} className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      className="accent-primary"
                      checked={form.investment_models.includes(m)}
                      onChange={(e) => {
                        const next = new Set(form.investment_models);
                        if (e.target.checked) next.add(m); else next.delete(m);
                        update("investment_models", Array.from(next) as any);
                      }}
                    />
                    {m.replace(/_/g, " ")}
                  </label>
                ))}
              </div>
            </Field>
          </div>
        )}
        {step === 2 && (
          <div>
            <p className="text-sm text-mute mb-3">
              Document uploads happen in the Document Center after the listing draft is saved.
              Required: title deed, title search, tax records, survey, soil map, yield history, owner ID, active use declaration.
            </p>
            <div className="surface p-4">
              <p className="text-xs text-mute">Preview FarmScore based on declared data only:</p>
              <button type="button" onClick={previewScoreNow} className="btn-accent mt-2" disabled={previewing}>
                {previewing ? "Scoring…" : "Generate preliminary FarmScore"}
              </button>
              {previewScore && (
                <div className="mt-4 flex items-center gap-4">
                  <FarmScoreBadge composite={previewScore.composite} std={previewScore.std} subScores={previewScore.sub} size={150} />
                  <p className="text-xs text-mute max-w-sm italic">
                    Preliminary — uncertainty is wider because no documents have been verified yet. Upload required documents to tighten the band.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
        {step === 3 && (
          <div>
            <h2 className="font-medium text-ink mb-2">Review your listing</h2>
            <dl className="grid sm:grid-cols-2 gap-y-2 text-sm">
              <Row k="Name">{form.name || "—"}</Row>
              <Row k="Governorate">{form.governorate}</Row>
              <Row k="Primary crop">{form.primary_crop}</Row>
              <Row k="Land size">{form.land_size_feddan} fed</Row>
              <Row k="Asking price">{form.asking_price_egp_per_feddan.toLocaleString()} EGP/fed</Row>
              <Row k="Target raise">{form.target_raise_egp.toLocaleString()} EGP</Row>
              <Row k="Models">{form.investment_models.join(", ") || "fractional_land"}</Row>
            </dl>
            <p className="text-xs text-mute italic mt-4">
              On submit we POST to the FastAPI backend (Supabase when configured); you must pick a concrete landowner in the persona menu so{" "}
              <span className="font-mono">X-User-Id</span> points at a seeded profile. Redirects to the Document Center afterward.
            </p>
          </div>
        )}
        {saveErr && (
          <p className="text-xs text-risk-speculative mt-4 break-words" role="alert">
            Could not save: {saveErr}
          </p>
        )}
        <div className="mt-6 flex justify-between">
          <button type="button" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0 || saveListing.isPending} className="btn-ghost">
            <ArrowLeft size={14} /> Back
          </button>
          {step < STEPS.length - 1 ? (
            <button type="button" onClick={() => setStep((s) => s + 1)} className="btn-primary" disabled={saveListing.isPending}>
              Continue <ArrowRight size={14} />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => saveListing.mutate()}
              disabled={saveListing.isPending}
              className="btn-primary"
            >
              {saveListing.isPending ? "Saving to API…" : <>Save draft <CheckCircle2 size={14} /></>}
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-xs uppercase tracking-widest text-mute">{label}</span>
      <div className="mt-1">{children}</div>
    </label>
  );
}
function Row({ k, children }: { k: string; children: React.ReactNode }) {
  return (
    <>
      <dt className="text-mute">{k}</dt>
      <dd className="text-ink numeric">{children}</dd>
    </>
  );
}
