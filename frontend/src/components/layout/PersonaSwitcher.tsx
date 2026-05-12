import { useEffect, useState } from "react";

import { ChevronDown, User, Briefcase, Tractor, ShieldCheck } from "lucide-react";

import { useQuery } from "@tanstack/react-query";

import clsx from "clsx";

import { api, UserBrief } from "@/lib/api";

import { Persona, getDefaultPersonas, usePersona } from "@/lib/mock-user";



const ROLE_ICON = {

  guest: User,

  investor: Briefcase,

  landowner: Tractor,

  admin: ShieldCheck,

} as const;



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

    function onDocClick(e: MouseEvent) {

      if (!(e.target as HTMLElement).closest("[data-persona-menu]")) setOpen(false);

    }

    document.addEventListener("click", onDocClick);

    return () => document.removeEventListener("click", onDocClick);

  }, []);



  const personaFromUser = (u: UserBrief, defaultRole: Persona["role"]): Persona => ({

    role: defaultRole,

    userId: u.id,

    displayName: u.full_name,

  });



  /** Generic "Investor/Landowner" row sends no X-User-Id → portfolio + listing ownership breaks. Attach first seeded UUID. */

  useEffect(() => {

    const firstInv = investorsQ.data?.[0];

    const hit =

      persona.role === "investor" &&

      persona.userId === "" &&

      persona.displayName === "Investor" &&

      firstInv;

    if (hit) setPersona(personaFromUser(firstInv, "investor"));

  }, [investorsQ.data, persona.displayName, persona.role, persona.userId, setPersona]);



  useEffect(() => {

    const firstLo = landownersQ.data?.[0];

    const hit =

      persona.role === "landowner" &&

      persona.userId === "" &&

      persona.displayName === "Landowner" &&

      firstLo;

    if (hit) setPersona(personaFromUser(firstLo, "landowner"));

  }, [landownersQ.data, persona.displayName, persona.role, persona.userId, setPersona]);



  const Icon = ROLE_ICON[persona.role] ?? User;



  const pick = (p: Persona) => {

    setPersona(p);

    setOpen(false);

  };



  return (

    <div className="relative" data-persona-menu>

      <button

        type="button"

        onClick={() => setOpen((o) => !o)}

        className="flex items-center gap-2 px-3 py-1.5 rounded-md border border-line bg-surface hover:bg-bg transition text-sm"

      >

        <Icon size={16} className="text-mute" />

        <span className="hidden sm:inline text-ink">{persona.displayName}</span>

        <ChevronDown size={14} className="text-mute" />

      </button>

      {open && (

        <div className="absolute right-0 mt-2 w-72 surface-elevated p-2 z-50 max-h-[70vh] overflow-y-auto">

          <Section title="System">

            {getDefaultPersonas().map((p) => (

              <PersonaRow

                key={p.role + p.userId}

                label={p.displayName}

                role={p.role}

                onClick={() => pick(p)}

                selected={persona.role === p.role && persona.userId === p.userId}

              />

            ))}

          </Section>



          {(investorsQ.data?.length ?? 0) > 0 && (

            <Section title="Investors (mock)">

              {investorsQ.data!.map((u) => (

                <PersonaRow

                  key={u.id}

                  label={u.full_name}

                  sub={u.email}

                  role="investor"

                  onClick={() => pick(personaFromUser(u, "investor"))}

                  selected={persona.userId === u.id}

                />

              ))}

            </Section>

          )}



          {(landownersQ.data?.length ?? 0) > 0 && (

            <Section title="Landowners (mock)">

              {landownersQ.data!.slice(0, 12).map((u) => (

                <PersonaRow

                  key={u.id}

                  label={u.full_name}

                  sub={u.governorate}

                  role="landowner"

                  onClick={() => pick(personaFromUser(u, "landowner"))}

                  selected={persona.userId === u.id}

                />

              ))}

            </Section>

          )}

        </div>

      )}

    </div>

  );

}



function Section({ title, children }: { title: string; children: React.ReactNode }) {

  return (

    <div className="mb-2 last:mb-0">

      <div className="text-[10px] uppercase tracking-widest text-mute px-2 py-1">{title}</div>

      <div>{children}</div>

    </div>

  );

}



function PersonaRow({

  label,

  sub,

  role,

  selected,

  onClick,

}: {

  label: string;

  sub?: string;

  role: Persona["role"];

  selected?: boolean;

  onClick: () => void;

}) {

  const Icon = ROLE_ICON[role] ?? User;

  return (

    <button

      type="button"

      onClick={onClick}

      className={clsx(

        "w-full flex items-center gap-2 px-2 py-1.5 rounded-md text-left text-sm transition",

        selected ? "bg-primary-50 text-primary-700" : "hover:bg-bg text-ink",

      )}

    >

      <Icon size={14} className="text-mute" />

      <span className="flex-1 min-w-0">

        <span className="block truncate">{label}</span>

        {sub && <span className="block text-[11px] text-mute truncate">{sub}</span>}

      </span>

    </button>

  );

}

