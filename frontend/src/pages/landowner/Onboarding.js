import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Link } from "react-router-dom";
import { ArrowRight, ShieldCheck, FileBadge2 } from "lucide-react";
export default function LandownerOnboarding() {
    return (_jsxs("div", { className: "container-narrow py-12", children: [_jsx("h1", { className: "font-display text-3xl text-ink", children: "Landowner Onboarding" }), _jsxs("p", { className: "text-sm text-mute", children: ["Two steps before you can list. KYB is mocked for the demo \u2014 you'll appear as ", _jsx("span", { className: "text-risk-low", children: "Verified" }), " in seconds."] }), _jsxs("div", { className: "grid md:grid-cols-2 gap-5 mt-8", children: [_jsx(Step, { icon: ShieldCheck, title: "Step 1 \u2014 Identity / KYB", children: "National ID + company registration (for agribusinesses) + selfie liveness. Mocked: instantly verified." }), _jsx(Step, { icon: FileBadge2, title: "Step 2 \u2014 Create your listing", children: "Land details, financials, document upload center, FarmScore preview. Listing goes to admin review." })] }), _jsx("div", { className: "mt-8 flex justify-end", children: _jsxs(Link, { to: "/landowner/listings/new", className: "btn-primary", children: ["Start a new listing ", _jsx(ArrowRight, { size: 14 })] }) })] }));
}
function Step({ icon: Icon, title, children, }) {
    return (_jsxs("div", { className: "surface p-5", children: [_jsx("div", { className: "w-10 h-10 rounded-md bg-primary-50 text-primary-700 flex items-center justify-center mb-2", children: _jsx(Icon, { size: 18 }) }), _jsx("h2", { className: "font-medium text-ink", children: title }), _jsx("p", { className: "text-sm text-mute leading-relaxed mt-1", children: children })] }));
}
