import { ReactNode } from "react";
import clsx from "clsx";
import { Sparkles, AlertTriangle, AlertCircle, AlertOctagon, ScaleIcon, Lightbulb, FileText } from "lucide-react";

const VARIANT_META = {
  thesis: { label: "Investment Thesis", Icon: FileText, accent: "border-l-accent" },
  red_flags: { label: "Red Flag Alerts", Icon: AlertTriangle, accent: "border-l-risk-high" },
  comparables: { label: "Comparable Analysis", Icon: ScaleIcon, accent: "border-l-primary" },
  recommendations: { label: "Landowner Recommendations", Icon: Lightbulb, accent: "border-l-accent" },
} as const;

export type AIInsightVariant = keyof typeof VARIANT_META;

export default function AIInsightCard({
  variant,
  children,
  generatedAt,
  loading,
  className,
}: {
  variant: AIInsightVariant;
  children: ReactNode;
  generatedAt?: string | null;
  loading?: boolean;
  className?: string;
}) {
  const meta = VARIANT_META[variant];
  const { Icon } = meta;
  return (
    <section
      className={clsx(
        "surface p-5 border-l-4",
        meta.accent,
        className
      )}
    >
      <header className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          <Icon size={16} className="text-ink/70" strokeWidth={2.2} />
          <h3 className="text-sm font-semibold tracking-wide text-ink">{meta.label}</h3>
        </div>
        <span className="text-[10px] uppercase tracking-widest text-mute flex items-center gap-1">
          <Sparkles size={10} />
          AI Generated
        </span>
      </header>
      <div className="text-sm text-ink leading-relaxed">
        {loading ? <Skeleton /> : children}
      </div>
      {generatedAt && (
        <div className="mt-3 text-[10px] text-mute">
          Refreshed {new Date(generatedAt).toLocaleString()}
        </div>
      )}
    </section>
  );
}

function Skeleton() {
  return (
    <div className="space-y-2 animate-pulse">
      <div className="h-3 rounded bg-line w-11/12" />
      <div className="h-3 rounded bg-line w-10/12" />
      <div className="h-3 rounded bg-line w-9/12" />
      <div className="h-3 rounded bg-line w-7/12" />
    </div>
  );
}

export function RedFlagRow({
  flag,
  severity,
  detail,
}: {
  flag: string;
  severity: "low" | "medium" | "high";
  detail: string;
}) {
  const sev = {
    low: { label: "LOW", color: "text-risk-moderate", Icon: AlertCircle },
    medium: { label: "MEDIUM", color: "text-risk-high", Icon: AlertTriangle },
    high: { label: "HIGH", color: "text-risk-speculative", Icon: AlertOctagon },
  }[severity] || { label: severity.toUpperCase(), color: "text-mute", Icon: AlertCircle };
  const { Icon } = sev;
  return (
    <div className="py-2 first:pt-0 last:pb-0 border-b border-line last:border-b-0">
      <div className="flex items-center gap-2">
        <Icon size={14} className={sev.color} strokeWidth={2.2} />
        <span className="font-medium text-ink text-sm">{flag}</span>
        <span className={clsx("text-[10px] font-semibold tracking-widest", sev.color)}>{sev.label}</span>
      </div>
      <p className="text-xs text-mute mt-1 pl-6">{detail}</p>
    </div>
  );
}
