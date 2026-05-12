import { useState } from "react";
import { CheckCircle2, ArrowRight, ShieldCheck, Briefcase, Wallet } from "lucide-react";
import { Link } from "react-router-dom";

const STEPS = ["Identity", "Risk Profile", "Wallet"] as const;

export default function InvestorOnboarding() {
  const [step, setStep] = useState(0);
  const [done, setDone] = useState(false);

  if (done) {
    return (
      <div className="container-narrow py-16 text-center">
        <CheckCircle2 size={48} className="text-risk-low mx-auto mb-4" />
        <h1 className="font-display text-3xl text-ink">You're set</h1>
        <p className="text-mute mt-2">Your investor profile is verified. Time to browse the marketplace.</p>
        <div className="mt-6">
          <Link to="/marketplace" className="btn-primary">
            Browse marketplace <ArrowRight size={14} />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container-narrow py-10">
      <h1 className="font-display text-3xl text-ink">Investor Onboarding</h1>
      <p className="text-mute text-sm">3 steps · ~5 minutes · KYC is mocked for the demo</p>

      <ol className="mt-6 flex items-center gap-3 text-xs">
        {STEPS.map((s, i) => (
          <li key={s} className="flex items-center gap-3 flex-1">
            <span
              className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-[11px] ${
                i <= step ? "bg-primary text-white" : "bg-bg text-mute border border-line"
              }`}
            >
              {i + 1}
            </span>
            <span className={i <= step ? "text-ink" : "text-mute"}>{s}</span>
            {i < STEPS.length - 1 && <span className="flex-1 h-px bg-line" />}
          </li>
        ))}
      </ol>

      <section className="surface-elevated p-6 mt-6">
        {step === 0 && <IdentityStep />}
        {step === 1 && <RiskStep />}
        {step === 2 && <WalletStep />}

        <div className="mt-6 flex justify-between">
          <button
            type="button"
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            disabled={step === 0}
            className="btn-ghost"
          >
            Back
          </button>
          {step < STEPS.length - 1 ? (
            <button type="button" onClick={() => setStep((s) => s + 1)} className="btn-primary">
              Continue <ArrowRight size={14} />
            </button>
          ) : (
            <button type="button" onClick={() => setDone(true)} className="btn-primary">
              Finish <CheckCircle2 size={14} />
            </button>
          )}
        </div>
      </section>
    </div>
  );
}

function IdentityStep() {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 text-ink">
        <ShieldCheck size={16} /> <h2 className="font-medium text-base">Identity verification</h2>
      </div>
      <Row label="Full name">
        <input className="input" defaultValue="Sara El-Sayed" />
      </Row>
      <Row label="National ID">
        <input className="input" placeholder="14-digit national ID" />
      </Row>
      <Row label="Email">
        <input className="input" type="email" placeholder="you@example.com" />
      </Row>
      <p className="text-xs text-mute italic">
        Selfie + liveness check via Onfido is mocked for the demo. Status: <span className="text-risk-low">Verified</span>.
      </p>
    </div>
  );
}

function RiskStep() {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 text-ink">
        <Briefcase size={16} /> <h2 className="font-medium text-base">Risk profile</h2>
      </div>
      <Row label="Investment horizon">
        <select className="input" defaultValue="5">
          <option value="1">1 year</option>
          <option value="3">3 years</option>
          <option value="5">5 years</option>
          <option value="7">7 years</option>
          <option value="10">10+ years</option>
        </select>
      </Row>
      <Row label="Risk tolerance">
        <select className="input" defaultValue="balanced">
          <option value="conservative">Conservative</option>
          <option value="balanced">Balanced</option>
          <option value="growth">Growth</option>
          <option value="aggressive">Aggressive</option>
        </select>
      </Row>
      <Row label="Target annual return">
        <select className="input" defaultValue="10">
          <option value="6">~6%</option>
          <option value="8">~8%</option>
          <option value="10">~10%</option>
          <option value="12">~12%</option>
          <option value="15">15%+</option>
        </select>
      </Row>
    </div>
  );
}

function WalletStep() {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 text-ink">
        <Wallet size={16} /> <h2 className="font-medium text-base">Funding source</h2>
      </div>
      <p className="text-sm text-mute">
        For the hackathon demo, funding is mocked. Real Instapay / Fawry integration is on the production roadmap.
      </p>
      <div className="surface p-3 text-sm">
        Linked: <span className="text-ink font-medium">Demo Wallet · EGP 250,000 available</span>
      </div>
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-xs uppercase tracking-widest text-mute">{label}</span>
      <div className="mt-1">{children}</div>
    </label>
  );
}
