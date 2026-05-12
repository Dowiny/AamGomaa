import { Link } from "react-router-dom";
import { ArrowRight, ShieldCheck, FileBadge2 } from "lucide-react";

export default function LandownerOnboarding() {
  return (
    <div className="container-narrow py-12">
      <h1 className="font-display text-3xl text-ink">Landowner Onboarding</h1>
      <p className="text-sm text-mute">
        Two steps before you can list. KYB is mocked for the demo — you'll appear as <span className="text-risk-low">Verified</span> in seconds.
      </p>

      <div className="grid md:grid-cols-2 gap-5 mt-8">
        <Step icon={ShieldCheck} title="Step 1 — Identity / KYB">
          National ID + company registration (for agribusinesses) + selfie liveness. Mocked: instantly verified.
        </Step>
        <Step icon={FileBadge2} title="Step 2 — Create your listing">
          Land details, financials, document upload center, FarmScore preview. Listing goes to admin review.
        </Step>
      </div>

      <div className="mt-8 flex justify-end">
        <Link to="/landowner/listings/new" className="btn-primary">
          Start a new listing <ArrowRight size={14} />
        </Link>
      </div>
    </div>
  );
}

function Step({
  icon: Icon, title, children,
}: { icon: typeof ShieldCheck; title: string; children: React.ReactNode }) {
  return (
    <div className="surface p-5">
      <div className="w-10 h-10 rounded-md bg-primary-50 text-primary-700 flex items-center justify-center mb-2">
        <Icon size={18} />
      </div>
      <h2 className="font-medium text-ink">{title}</h2>
      <p className="text-sm text-mute leading-relaxed mt-1">{children}</p>
    </div>
  );
}
