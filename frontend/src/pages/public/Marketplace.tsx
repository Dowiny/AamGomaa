import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { LayoutGrid, MapIcon, SlidersHorizontal } from "lucide-react";
import clsx from "clsx";
import { api, FarmScore, Listing } from "@/lib/api";
import ListingCard from "@/components/ListingCard";
import MapView from "@/components/MapView";
import { useNavigate } from "react-router-dom";

const ALL_BANDS = ["low", "moderate", "high", "speculative"] as const;
const ALL_MODELS = [
  { v: "fractional_land", label: "Fractional Land" },
  { v: "farm_operations", label: "Farm Operations" },
  { v: "hybrid", label: "Hybrid" },
] as const;

export default function Marketplace() {
  const navigate = useNavigate();
  const [view, setView] = useState<"grid" | "map">("grid");
  const [minScore, setMinScore] = useState(0);
  const [bands, setBands] = useState<Set<string>>(new Set(ALL_BANDS));
  const [models, setModels] = useState<Set<string>>(new Set(ALL_MODELS.map((m) => m.v)));
  const [governorate, setGovernorate] = useState<string>("");
  const [crop, setCrop] = useState<string>("");

  const listingsQ = useQuery({
    queryKey: ["listings", "active"],
    queryFn: () => api.listListings({ status: "active" }),
  });

  const allListings = listingsQ.data || [];

  // Fetch scores in parallel (one query per listing — cached separately)
  const scoresQ = useQuery({
    queryKey: ["scores", "all", allListings.map((l) => l.id).join(",")],
    queryFn: async () => {
      const entries = await Promise.all(
        allListings.map(async (l) => {
          try {
            const s = await api.getScore(l.id);
            return [l.id, s] as const;
          } catch {
            return [l.id, null] as const;
          }
        })
      );
      return Object.fromEntries(entries) as Record<string, FarmScore | null>;
    },
    enabled: allListings.length > 0,
  });

  const scoresByListing = useMemo(() => scoresQ.data || {}, [scoresQ.data]);

  const governorates = useMemo(
    () => Array.from(new Set(allListings.map((l) => l.governorate))).sort(),
    [allListings]
  );
  const crops = useMemo(
    () => Array.from(new Set(allListings.map((l) => l.primary_crop))).sort(),
    [allListings]
  );

  const filtered = useMemo(() => {
    return allListings.filter((l) => {
      if (governorate && l.governorate !== governorate) return false;
      if (crop && l.primary_crop !== crop) return false;
      if (!(l.investment_models ?? []).some((m) => models.has(m))) return false;
      const score = scoresByListing[l.id];
      if (score) {
        if (score.composite_score < minScore) return false;
        if (!bands.has(score.risk_band)) return false;
      }
      return true;
    });
  }, [allListings, governorate, crop, models, bands, minScore, scoresByListing]);

  return (
    <div className="container-wide py-8">
      <header className="flex flex-wrap items-end justify-between gap-3 mb-6">
        <div>
          <h1 className="font-display text-3xl text-ink">Marketplace</h1>
          <p className="text-sm text-mute">
            {listingsQ.isLoading ? "Loading…" : `${filtered.length} of ${allListings.length} active listings`}
          </p>
        </div>
        <ViewToggle view={view} setView={setView} />
      </header>

      <div className="grid lg:grid-cols-[260px,1fr] gap-6">
        <aside className="surface p-4 h-fit sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto">
          <div className="flex items-center gap-2 text-sm font-medium text-ink mb-3">
            <SlidersHorizontal size={14} />
            Filters
          </div>

          <FilterBlock title={`Min FarmScore: ${minScore}`}>
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={minScore}
              onChange={(e) => setMinScore(parseInt(e.target.value))}
              className="w-full accent-primary"
            />
          </FilterBlock>

          <FilterBlock title="Risk band">
            <div className="grid grid-cols-2 gap-1.5">
              {ALL_BANDS.map((b) => (
                <Checkbox
                  key={b}
                  checked={bands.has(b)}
                  onChange={(checked) => {
                    const next = new Set(bands);
                    if (checked) next.add(b);
                    else next.delete(b);
                    setBands(next);
                  }}
                >
                  {b}
                </Checkbox>
              ))}
            </div>
          </FilterBlock>

          <FilterBlock title="Investment model">
            <div className="space-y-1">
              {ALL_MODELS.map((m) => (
                <Checkbox
                  key={m.v}
                  checked={models.has(m.v)}
                  onChange={(checked) => {
                    const next = new Set(models);
                    if (checked) next.add(m.v);
                    else next.delete(m.v);
                    setModels(next);
                  }}
                >
                  {m.label}
                </Checkbox>
              ))}
            </div>
          </FilterBlock>

          <FilterBlock title="Governorate">
            <select
              className="input"
              value={governorate}
              onChange={(e) => setGovernorate(e.target.value)}
            >
              <option value="">All</option>
              {governorates.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </FilterBlock>

          <FilterBlock title="Primary crop">
            <select className="input" value={crop} onChange={(e) => setCrop(e.target.value)}>
              <option value="">All</option>
              {crops.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </FilterBlock>
        </aside>

        <section>
          {view === "grid" ? (
            <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-5">
              {filtered.map((l) => (
                <ListingCard key={l.id} listing={l} farmscore={scoresByListing[l.id]} />
              ))}
              {filtered.length === 0 && !listingsQ.isLoading && (
                <div className="col-span-full text-center py-12 text-mute">
                  No listings match the current filters.
                </div>
              )}
            </div>
          ) : (
            <MapView
              listings={filtered}
              scoresByListingId={scoresByListing}
              onListingClick={(id) => navigate(`/listings/${id}`)}
              height={640}
            />
          )}
        </section>
      </div>
    </div>
  );
}

function ViewToggle({
  view,
  setView,
}: {
  view: "grid" | "map";
  setView: (v: "grid" | "map") => void;
}) {
  return (
    <div className="inline-flex rounded-md border border-line bg-surface p-0.5">
      <button
        type="button"
        onClick={() => setView("grid")}
        className={clsx(
          "px-3 py-1.5 text-xs flex items-center gap-1.5 rounded transition",
          view === "grid" ? "bg-primary-50 text-primary-700" : "text-mute"
        )}
      >
        <LayoutGrid size={13} /> Grid
      </button>
      <button
        type="button"
        onClick={() => setView("map")}
        className={clsx(
          "px-3 py-1.5 text-xs flex items-center gap-1.5 rounded transition",
          view === "map" ? "bg-primary-50 text-primary-700" : "text-mute"
        )}
      >
        <MapIcon size={13} /> Map
      </button>
    </div>
  );
}

function FilterBlock({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mb-4 last:mb-0">
      <div className="text-[11px] uppercase tracking-wider text-mute mb-2">{title}</div>
      {children}
    </div>
  );
}

function Checkbox({
  checked,
  onChange,
  children,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  children: React.ReactNode;
}) {
  return (
    <label className="flex items-center gap-2 text-xs text-ink cursor-pointer capitalize">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="accent-primary"
      />
      {children}
    </label>
  );
}
