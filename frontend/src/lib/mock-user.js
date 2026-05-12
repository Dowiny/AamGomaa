/**
 * Dev-only persona switcher. Stores the active mock user in localStorage and
 * sends it as `X-User-Id` to the backend. Replaced by real Supabase Auth later.
 */
import { useEffect, useState } from "react";
const STORAGE_KEY = "keheilan_persona_v1";
const DEFAULT_PERSONAS = [
    { role: "guest", userId: "", displayName: "Guest (browsing)" },
    { role: "investor", userId: "", displayName: "Investor" },
    { role: "landowner", userId: "", displayName: "Landowner" },
    { role: "admin", userId: "00000000-0000-0000-0000-000000000001", displayName: "Admin" },
];
let _currentCache = null;
export function getCurrentPersona() {
    if (_currentCache)
        return _currentCache;
    try {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) {
            _currentCache = JSON.parse(stored);
            return _currentCache;
        }
    }
    catch { }
    _currentCache = DEFAULT_PERSONAS[0];
    return _currentCache;
}
export function setCurrentPersona(p) {
    _currentCache = p;
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(p));
    }
    catch { }
    window.dispatchEvent(new CustomEvent("persona-changed", { detail: p }));
}
export function getCurrentPersonaUserId() {
    const p = getCurrentPersona();
    return p.userId || "";
}
export function getDefaultPersonas() {
    return DEFAULT_PERSONAS;
}
/** Hook: get + listen for persona changes anywhere in the tree. */
export function usePersona() {
    const [p, setP] = useState(() => getCurrentPersona());
    useEffect(() => {
        function handler(ev) {
            const detail = ev.detail;
            setP(detail);
        }
        window.addEventListener("persona-changed", handler);
        return () => window.removeEventListener("persona-changed", handler);
    }, []);
    return [p, setCurrentPersona];
}
