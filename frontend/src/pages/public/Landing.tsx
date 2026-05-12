import { Link } from "react-router-dom";
import { ArrowRight, Sparkles, ScanLine, TrendingUp, FileBadge2 } from "lucide-react";

export default function Landing() {
  return (
    <div>
      {/* HERO */}
      <section className="relative overflow-hidden">
        <div className="container-wide pt-16 pb-20 lg:pt-24 lg:pb-28 relative">
          <div className="grid lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-1 px-3 py-1 rounded-full border border-line bg-surface text-xs text-mute mb-5">
                <Sparkles size={12} className="text-accent" />
                AI-first fractional agriculture investing
              </div>
              <h1 className="font-display text-5xl lg:text-6xl leading-[1.05] text-ink">
                Egyptian farmland,<br />
                <span className="text-primary">scored by AI.</span><br />
                Owned by you.
              </h1>
              <p className="mt-5 text-lg text-mute max-w-2xl">
                The Keheilan FarmScore Marketplace runs every parcel through a
                Bayesian scoring engine and an AI Insights Engine — the same
                analyst-grade due diligence usually reserved for institutions,
                delivered at retail-fractional sizes.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link to="/marketplace" className="btn-primary">
                  Browse marketplace
                  <ArrowRight size={14} />
                </Link>
                <Link to="/landowner/onboarding" className="btn-ghost">
                  List my land
                </Link>
              </div>
              <div className="mt-10 grid grid-cols-3 gap-4 max-w-xl">
                <Metric label="Demo listings" value="20" />
                <Metric label="Governorates" value="9" />
                <Metric label="Investment models" value="3" />
              </div>
            </div>
            <div className="lg:col-span-5 hidden lg:block">
              <HeroVisual />
            </div>
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section className="bg-surface border-y border-line">
        <div className="container-wide py-16">
          <div className="grid md:grid-cols-3 gap-6">
            <Feature
              Icon={ScanLine}
              title="FarmScore Engine"
              copy="Bayesian Linear Regression over 15 features — soil, yield history, water access, legal, climate, operations. Updates online with every new listing."
            />
            <Feature
              Icon={Sparkles}
              title="AI Insights Engine"
              copy="Gemini-powered investment thesis, red-flag detection, comparables analysis, and tailored recommendations for landowners."
            />
            <Feature
              Icon={TrendingUp}
              title="Probabilistic returns"
              copy="P10 / P50 / P90 yield and appreciation ranges with confidence bands derived from the BLR posterior — not single-point guesses."
            />
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="container-wide py-16">
        <h2 className="font-display text-3xl text-ink mb-8">How it works</h2>
        <div className="grid md:grid-cols-3 gap-6">
          <Step n={1} title="Landowners upload documents">
            Title deeds, soil maps, yield records — OCR'd locally (English + Arabic),
            no API costs.
          </Step>
          <Step n={2} title="AI scores the listing">
            FarmScore composite + 6 sub-scores + risk band + ROI projection with
            confidence intervals. AI Insights generates four briefs per listing.
          </Step>
          <Step n={3} title="Investors allocate fractionally">
            Filter by FarmScore, risk band, governorate, crop, investment model.
            Invest from a few thousand EGP.
          </Step>
        </div>
      </section>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="font-display text-3xl text-ink leading-none">{value}</div>
      <div className="text-xs text-mute uppercase tracking-wider mt-1">{label}</div>
    </div>
  );
}

function Feature({
  Icon, title, copy,
}: { Icon: typeof Sparkles; title: string; copy: string }) {
  return (
    <div>
      <div className="w-10 h-10 rounded-md bg-primary-50 text-primary-700 flex items-center justify-center mb-3">
        <Icon size={18} strokeWidth={2.2} />
      </div>
      <h3 className="text-lg font-medium text-ink mb-1">{title}</h3>
      <p className="text-sm text-mute leading-relaxed">{copy}</p>
    </div>
  );
}

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <div className="surface p-6">
      <div className="w-8 h-8 rounded-full bg-accent text-white flex items-center justify-center font-display text-sm">
        {n}
      </div>
      <h3 className="mt-3 font-medium text-ink">{title}</h3>
      <p className="mt-1 text-sm text-mute leading-relaxed">{children}</p>
    </div>
  );
}

function HeroVisual() {
  // Minimalist SVG illustration: a stylized FarmScore ring + sub-score arcs
  return (
    <svg viewBox="0 0 400 400" className="w-full max-w-md mx-auto">
      <defs>
        <radialGradient id="bg" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#F1F5EE" />
          <stop offset="100%" stopColor="#FAFAF7" />
        </radialGradient>
      </defs>
      <rect width="400" height="400" fill="url(#bg)" rx="16" />
      <circle cx="200" cy="200" r="120" fill="none" stroke="#E7E5DD" strokeWidth="16" />
      <circle
        cx="200" cy="200" r="120"
        fill="none" stroke="#2D7D46" strokeWidth="16" strokeLinecap="round"
        strokeDasharray={`${(74 / 100) * 2 * Math.PI * 120} ${2 * Math.PI * 120}`}
        transform="rotate(-90 200 200)"
      />
      <text x="200" y="195" textAnchor="middle" fontFamily="DM Serif Display" fontSize="64" fill="#1A1A18">74</text>
      <text x="200" y="230" textAnchor="middle" fontFamily="IBM Plex Sans" fontSize="11" fill="#6B7368" letterSpacing="3">FARMSCORE</text>
      <text x="200" y="252" textAnchor="middle" fontFamily="DM Mono" fontSize="11" fill="#6B7368">± 6</text>
    </svg>
  );
}
