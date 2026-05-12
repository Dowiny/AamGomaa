import clsx from "clsx";
import { CheckCircle2, Circle } from "lucide-react";

type Props = {
  pct: number;
  uploadedRequired?: string[];
  uploadedOptional?: string[];
  missingRequired?: string[];
  missingOptional?: string[];
  showSlots?: boolean;
  className?: string;
};

const REQUIRED = [
  "D1_title_deed", "D2_title_search", "D3_tax_records", "D4_property_survey",
  "D5_soil_map", "D6_yield_history", "D8_owner_identity", "D9_active_use_declaration",
];
const OPTIONAL = [
  "D7_lease_agreement", "O1_env_assessment", "O2_water_rights", "O3_irrigation_map",
  "O4_soil_test", "O5_pesticide_records", "O6_water_quality", "O7_organic_cert", "O8_past_land_use",
];

function shortLabel(slot: string): string {
  return slot.split("_")[0];
}

export default function CompletenessMeter({
  pct,
  uploadedRequired = [],
  uploadedOptional = [],
  showSlots = true,
  className,
}: Props) {
  const uploadedSet = new Set([...uploadedRequired, ...uploadedOptional]);

  return (
    <div className={clsx("space-y-3", className)}>
      <div>
        <div className="flex items-center justify-between text-xs text-mute mb-1">
          <span className="uppercase tracking-wider">Document completeness</span>
          <span className="numeric text-ink font-medium">{pct.toFixed(0)}%</span>
        </div>
        <div className="h-2 bg-line rounded-full overflow-hidden">
          <div
            className="h-full bg-primary transition-[width] duration-700 ease-out"
            style={{ width: `${Math.min(100, Math.max(0, pct))}%` }}
          />
        </div>
        <p className="text-[11px] text-mute mt-1.5 italic">
          Higher completeness increases FarmScore accuracy and investor confidence.
        </p>
      </div>

      {showSlots && (
        <div className="space-y-2">
          <SlotRow title="Required" items={REQUIRED} uploadedSet={uploadedSet} />
          <SlotRow title="Optional (boosts sub-scores)" items={OPTIONAL} uploadedSet={uploadedSet} />
        </div>
      )}
    </div>
  );
}

function SlotRow({
  title,
  items,
  uploadedSet,
}: {
  title: string;
  items: string[];
  uploadedSet: Set<string>;
}) {
  return (
    <div>
      <div className="text-[11px] uppercase tracking-wider text-mute mb-1">{title}</div>
      <div className="flex flex-wrap gap-1.5">
        {items.map((slot) => {
          const has = uploadedSet.has(slot);
          const Icon = has ? CheckCircle2 : Circle;
          return (
            <span
              key={slot}
              title={slot.replace(/^[A-Z]\d+_/, "").replace(/_/g, " ")}
              className={clsx(
                "inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-medium border",
                has
                  ? "bg-primary-50 border-primary-100 text-primary-700"
                  : "bg-bg border-line text-mute"
              )}
            >
              <Icon size={10} strokeWidth={2.4} />
              {shortLabel(slot)}
            </span>
          );
        })}
      </div>
    </div>
  );
}
