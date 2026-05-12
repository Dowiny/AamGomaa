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
  ].filter(Boolean) as { to: string; label: string }[];

  return (
    <header className="sticky top-0 z-40 bg-surface/80 backdrop-blur-md border-b border-line">
      <div className="container-wide flex items-center h-16 gap-6">
        <Link to="/" className="flex items-center gap-2 group">
          <span className="inline-flex items-center justify-center w-9 h-9 rounded-md bg-bg overflow-hidden border border-line shrink-0">
            <img
              src="/brand-logo.png"
              alt=""
              width={36}
              height={36}
              className="w-full h-full object-contain"
            />
          </span>
          <div className="leading-tight min-w-0">
            <div className="font-display text-lg text-ink" dir="auto">
              عم جمعة
            </div>
            <div className="text-[10px] uppercase tracking-widest text-mute -mt-0.5">FarmScore Marketplace</div>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-1 ml-4">
          {links.map((l) => (
            <NavLink
              key={`${l.to}-${l.label}`}
              to={l.to}
              className={({ isActive }) =>
                `px-3 py-2 rounded-md text-sm transition ${
                  isActive ? "bg-primary-50 text-primary-700" : "text-ink hover:bg-bg"
                }`
              }
            >
              {l.label}
            </NavLink>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-3">
          <PersonaSwitcher />
        </div>
      </div>
    </header>
  );
}
