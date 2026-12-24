import { cn } from "@/lib/utils";
import type {
  MilestoneStatus,
  MonitoringReportStatus,
  RiskAlertSeverity,
  RiskAlertStatus,
  TransactionStatus,
} from "@/types/database";

interface BadgeProps {
  children: React.ReactNode;
  variant: "verified" | "draft" | "risk" | "navy" | "neutral";
  className?: string;
}

const DOT_CLASSES: Record<BadgeProps["variant"], string> = {
  verified: "bg-[#1E6B45]",
  draft: "bg-[#A16207]",
  risk: "bg-[#991B1B]",
  navy: "bg-[#0F2942]",
  neutral: "bg-[#94A3B8]",
};

export function StatusBadge({ children, variant, className }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border bg-[#F8FAFC] px-2 py-0.5 text-xs font-medium text-[#334155]",
        variant === "draft"
          ? "border-dashed border-[#CBD5E1]"
          : "border-[#E2E8F0]",
        className
      )}
    >
      <span
        className={cn("h-1.5 w-1.5 shrink-0 rounded-full", DOT_CLASSES[variant])}
        aria-hidden="true"
      />
      {children}
    </span>
  );
}

export function TransactionStatusBadge({
  status,
}: {
  status: TransactionStatus;
}) {
  if (status === "at_risk") return <StatusBadge variant="risk">At Risk</StatusBadge>;
  if (status === "completed")
    return <StatusBadge variant="navy">Completed</StatusBadge>;
  return <StatusBadge variant="verified">Active</StatusBadge>;
}

export function ReportStatusBadge({
  status,
}: {
  status: MonitoringReportStatus;
}) {
  if (status === "draft") {
    return (
      <StatusBadge variant="draft" className="font-semibold">
        Draft (Unverified)
      </StatusBadge>
    );
  }
  if (status === "amended") {
    return <StatusBadge variant="navy">Amended (Verified)</StatusBadge>;
  }
  return <StatusBadge variant="verified">Verified &amp; Published</StatusBadge>;
}

export function AlertSeverityBadge({
  severity,
}: {
  severity: RiskAlertSeverity;
}) {
  if (severity === "critical" || severity === "high") {
    return (
      <StatusBadge variant="risk" className="capitalize">
        {severity}
      </StatusBadge>
    );
  }
  if (severity === "medium") {
    return (
      <StatusBadge variant="draft" className="capitalize">
        {severity}
      </StatusBadge>
    );
  }
  return (
    <StatusBadge variant="neutral" className="capitalize">
      {severity}
    </StatusBadge>
  );
}

export function AlertStatusBadge({ status }: { status: RiskAlertStatus }) {
  if (status === "resolved")
    return <StatusBadge variant="verified">Resolved</StatusBadge>;
  if (status === "acknowledged")
    return <StatusBadge variant="navy">Acknowledged</StatusBadge>;
  return <StatusBadge variant="risk">Open</StatusBadge>;
}

export function MilestoneStatusBadge({ status }: { status: MilestoneStatus }) {
  if (status === "completed")
    return <StatusBadge variant="verified">Completed</StatusBadge>;
  if (status === "delayed")
    return <StatusBadge variant="risk">Delayed</StatusBadge>;
  if (status === "in_progress")
    return <StatusBadge variant="navy">In Progress</StatusBadge>;
  return <StatusBadge variant="neutral">Pending</StatusBadge>;
}
