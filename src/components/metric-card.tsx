import { cn } from "@/lib/utils";

interface MetricCardProps {
  label: string;
  value: string;
  sublabel?: string;
  tone?: "default" | "verified" | "draft" | "risk";
  mono?: boolean;
}

export function MetricCard({
  label,
  value,
  sublabel,
  tone = "default",
  mono = true,
}: MetricCardProps) {
  return (
    <div className="rounded-lg border border-[#E2E8F0] bg-white p-5 transition-colors duration-150 hover:border-[#CBD5E1]">
      <p className="text-xs font-medium uppercase tracking-wide text-[#64748B]">
        {label}
      </p>
      <p
        className={cn(
          "mt-2 text-2xl font-semibold tracking-tight text-[#1E293B]",
          mono && "tabular-nums"
        )}
      >
        {value}
      </p>
      {sublabel ? (
        <p
          className={cn(
            "mt-1 text-xs",
            tone === "risk" ? "text-[#991B1B]" : "text-[#64748B]"
          )}
        >
          {sublabel}
        </p>
      ) : null}
    </div>
  );
}
