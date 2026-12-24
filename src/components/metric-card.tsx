import { cn } from "@/lib/utils";

interface MetricCardProps {
  label: string;
  value: string;
  sublabel?: string;
  tone?: "default" | "verified" | "draft" | "risk";
  mono?: boolean;
}

const DOT_CLASSES = {
  default: "",
  verified: "bg-[#1E6B45]",
  draft: "bg-[#A16207]",
  risk: "bg-[#991B1B]",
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
          "mt-2 text-2xl font-semibold tracking-tight text-[#1E293B]",
          mono && "tabular-nums"
        )}
      >
        {value}
      </p>
      {sublabel ? (
        <p className="mt-1 flex items-center gap-1.5 text-xs text-[#64748B]">
          {tone !== "default" ? (
            <span
              className={cn(
                "h-1.5 w-1.5 shrink-0 rounded-full",
                DOT_CLASSES[tone]
              )}
              aria-hidden="true"
            />
          ) : null}
          <span>{sublabel}</span>
        </p>
      ) : null}
    </div>
  );
}
