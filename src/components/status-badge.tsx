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

const VARIANT_CLASSES: Record<BadgeProps["variant"], string> = {
  verified: "border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]",
  draft: "border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]",
  risk: "border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]",
  navy: "border-[#CBD5E1] bg-[#F0F4F8] text-[#0F2942]",
  neutral: "border-[#CBD5E1] bg-[#F1F5F9] text-[#475569]",
};

export function StatusBadge({ children, variant, className }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center whitespace-nowrap rounded-md border px-2 py-0.5 text-xs font-medium",
        VARIANT_CLASSES[variant],
        className
      )}
    >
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
      <StatusBadge variant="draft" className="border-dashed font-semibold">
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
