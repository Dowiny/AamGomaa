import clsx from "clsx";
import { Shield, ShieldAlert, ShieldX, ShieldCheck } from "lucide-react";

type Band = "low" | "moderate" | "high" | "speculative" | string;

const COPY: Record<string, { label: string; cls: string; Icon: typeof Shield }> = {
  low: { label: "Low Risk", cls: "badge-risk-low", Icon: ShieldCheck },
  moderate: { label: "Moderate Risk", cls: "badge-risk-moderate", Icon: Shield },
  high: { label: "High Risk", cls: "badge-risk-high", Icon: ShieldAlert },
  speculative: { label: "Speculative", cls: "badge-risk-speculative", Icon: ShieldX },
};

export default function RiskBandPill({
  band,
  size = "md",
  className,
}: {
  band: Band;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const meta = COPY[band] || COPY.moderate;
  const { Icon } = meta;
  const sizeCls =
    size === "sm" ? "text-[10px] px-2 py-0.5"
      : size === "lg" ? "text-sm px-3 py-1"
      : "text-xs px-2.5 py-0.5";
  return (
    <span className={clsx("badge", meta.cls, sizeCls, className)}>
      <Icon size={size === "lg" ? 14 : 12} strokeWidth={2.2} />
      {meta.label}
    </span>
  );
}
