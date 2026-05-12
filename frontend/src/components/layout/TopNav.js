import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Link, NavLink } from "react-router-dom";
import PersonaSwitcher from "./PersonaSwitcher";
import { usePersona } from "@/lib/mock-user";
export default function TopNav() {
    const [persona] = usePersona();
    const links = [
        { to: "/marketplace", label: "Marketplace" },
        persona.role === "investor" && { to: "/investor/portfolio", label: "Portfolio" },
        persona.role === "landowner" && { to: "/landowner/dashboard", label: "My listings" },
        persona.role === "landowner" && { to: "/landowner/listings/new", label: "New listing" },
        persona.role === "admin" && { to: "/admin", label: "Admin" },
    ].filter(Boolean);
    return (_jsx("header", { className: "sticky top-0 z-40 bg-surface/80 backdrop-blur-md border-b border-line", children: _jsxs("div", { className: "container-wide flex items-center h-16 gap-6", children: [_jsxs(Link, { to: "/", className: "flex items-center gap-2 group", children: [_jsx("span", { className: "inline-flex items-center justify-center w-9 h-9 rounded-md bg-bg overflow-hidden border border-line shrink-0", children: _jsx("img", { src: "/brand-logo.png", alt: "", width: 36, height: 36, className: "w-full h-full object-contain" }) }), _jsxs("div", { className: "leading-tight min-w-0", children: [_jsx("div", { className: "font-display text-lg text-ink", dir: "auto", children: "\u0639\u0645 \u062C\u0645\u0639\u0629" }), _jsx("div", { className: "text-[10px] uppercase tracking-widest text-mute -mt-0.5", children: "FarmScore Marketplace" })] })] }), _jsx("nav", { className: "hidden md:flex items-center gap-1 ml-4", children: links.map((l) => (_jsx(NavLink, { to: l.to, className: ({ isActive }) => `px-3 py-2 rounded-md text-sm transition ${isActive ? "bg-primary-50 text-primary-700" : "text-ink hover:bg-bg"}`, children: l.label }, `${l.to}-${l.label}`))) }), _jsx("div", { className: "ml-auto flex items-center gap-3", children: _jsx(PersonaSwitcher, {}) })] }) }));
}
