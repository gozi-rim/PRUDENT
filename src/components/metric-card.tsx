import { cn } from "@/lib/utils";

interface MetricCardProps {
  label: string;
  value: string;
  sublabel?: string;
  tone?: "default" | "verified" | "draft" | "risk";
  mono?: boolean;
}

const TONE_VALUE_CLASSES = {
  default: "text-[#0F172A]",
  verified: "text-[#15803D]",
  draft: "text-[#B45309]",
  risk: "text-[#B91C1C]",
};

export function MetricCard({
  label,
  value,
  sublabel,
  tone = "default",
  mono = true,
}: MetricCardProps) {
  return (
    <div className="rounded-lg border border-[#E2E8F0] bg-white p-5">
      <p className="text-xs font-medium uppercase tracking-wide text-[#64748B]">
        {label}
      </p>
      <p
        className={cn(
          "mt-2 text-2xl font-semibold tracking-tight",
          mono && "font-mono",
          TONE_VALUE_CLASSES[tone]
        )}
      >
        {value}
      </p>
      {sublabel ? (
        <p className="mt-1 text-xs text-[#475569]">{sublabel}</p>
      ) : null}
    </div>
  );
}
