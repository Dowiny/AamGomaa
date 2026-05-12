import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useState } from "react";
import { ChevronDown, User, Briefcase, Tractor, ShieldCheck } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import clsx from "clsx";
import { api } from "@/lib/api";
import { getDefaultPersonas, usePersona } from "@/lib/mock-user";
const ROLE_ICON = {
    guest: User,
    investor: Briefcase,
    landowner: Tractor,
    admin: ShieldCheck,
};
export default function PersonaSwitcher() {
    const [persona, setPersona] = usePersona();
    const [open, setOpen] = useState(false);
    const investorsQ = useQuery({
        queryKey: ["users", "investor"],
        queryFn: () => api.listUsers("investor"),
    });
    const landownersQ = useQuery({
        queryKey: ["users", "landowner"],
        queryFn: () => api.listUsers("landowner"),
    });
    useEffect(() => {
        function onDocClick(e) {
            if (!e.target.closest("[data-persona-menu]"))
                setOpen(false);
        }
        document.addEventListener("click", onDocClick);
        return () => document.removeEventListener("click", onDocClick);
    }, []);
    const personaFromUser = (u, defaultRole) => ({
        role: defaultRole,
        userId: u.id,
        displayName: u.full_name,
    });
    /** Generic "Investor/Landowner" row sends no X-User-Id → portfolio + listing ownership breaks. Attach first seeded UUID. */
    useEffect(() => {
        const firstInv = investorsQ.data?.[0];
        const hit = persona.role === "investor" &&
            persona.userId === "" &&
            persona.displayName === "Investor" &&
            firstInv;
        if (hit)
            setPersona(personaFromUser(firstInv, "investor"));
    }, [investorsQ.data, persona.displayName, persona.role, persona.userId, setPersona]);
    useEffect(() => {
        const firstLo = landownersQ.data?.[0];
        const hit = persona.role === "landowner" &&
            persona.userId === "" &&
            persona.displayName === "Landowner" &&
            firstLo;
        if (hit)
            setPersona(personaFromUser(firstLo, "landowner"));
    }, [landownersQ.data, persona.displayName, persona.role, persona.userId, setPersona]);
    const Icon = ROLE_ICON[persona.role] ?? User;
    const pick = (p) => {
        setPersona(p);
        setOpen(false);
    };
    return (_jsxs("div", { className: "relative", "data-persona-menu": true, children: [_jsxs("button", { type: "button", onClick: () => setOpen((o) => !o), className: "flex items-center gap-2 px-3 py-1.5 rounded-md border border-line bg-surface hover:bg-bg transition text-sm", children: [_jsx(Icon, { size: 16, className: "text-mute" }), _jsx("span", { className: "hidden sm:inline text-ink", children: persona.displayName }), _jsx(ChevronDown, { size: 14, className: "text-mute" })] }), open && (_jsxs("div", { className: "absolute right-0 mt-2 w-72 surface-elevated p-2 z-50 max-h-[70vh] overflow-y-auto", children: [_jsx(Section, { title: "System", children: getDefaultPersonas().map((p) => (_jsx(PersonaRow, { label: p.displayName, role: p.role, onClick: () => pick(p), selected: persona.role === p.role && persona.userId === p.userId }, p.role + p.userId))) }), (investorsQ.data?.length ?? 0) > 0 && (_jsx(Section, { title: "Investors (mock)", children: investorsQ.data.map((u) => (_jsx(PersonaRow, { label: u.full_name, sub: u.email, role: "investor", onClick: () => pick(personaFromUser(u, "investor")), selected: persona.userId === u.id }, u.id))) })), (landownersQ.data?.length ?? 0) > 0 && (_jsx(Section, { title: "Landowners (mock)", children: landownersQ.data.slice(0, 12).map((u) => (_jsx(PersonaRow, { label: u.full_name, sub: u.governorate, role: "landowner", onClick: () => pick(personaFromUser(u, "landowner")), selected: persona.userId === u.id }, u.id))) }))] }))] }));
}
function Section({ title, children }) {
    return (_jsxs("div", { className: "mb-2 last:mb-0", children: [_jsx("div", { className: "text-[10px] uppercase tracking-widest text-mute px-2 py-1", children: title }), _jsx("div", { children: children })] }));
}
function PersonaRow({ label, sub, role, selected, onClick, }) {
    const Icon = ROLE_ICON[role] ?? User;
    return (_jsxs("button", { type: "button", onClick: onClick, className: clsx("w-full flex items-center gap-2 px-2 py-1.5 rounded-md text-left text-sm transition", selected ? "bg-primary-50 text-primary-700" : "hover:bg-bg text-ink"), children: [_jsx(Icon, { size: 14, className: "text-mute" }), _jsxs("span", { className: "flex-1 min-w-0", children: [_jsx("span", { className: "block truncate", children: label }), sub && _jsx("span", { className: "block text-[11px] text-mute truncate", children: sub })] })] }));
}
