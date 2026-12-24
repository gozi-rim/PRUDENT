"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ClipboardList,
  Download,
  FileClock,
  FileText,
  Paperclip,
  Plus,
  Upload,
} from "lucide-react";
import { calculateMarketExposure, isPriceStale } from "@/lib/market-metrics";
import { formatNgn, formatUsd } from "@/lib/metrics";
import { cn, formatShortDate, formatTimestamp } from "@/lib/utils";
import { MarketPriceChart } from "@/components/market-price-chart";
import { MetricCard } from "@/components/metric-card";
import {
  AlertSeverityBadge,
  AlertStatusBadge,
  MilestoneStatusBadge,
  ReportStatusBadge,
  StatusBadge,
  TransactionStatusBadge,
} from "@/components/status-badge";
import type { TransactionDetailData } from "@/lib/data";
import type { MonitoringReport, UserRole } from "@/types/database";

interface TransactionDetailClientProps {
  detail: TransactionDetailData;
  userRole: UserRole;
  backPath: string;
}

type TabKey =
  | "monitoring"
  | "risks"
  | "repayments"
  | "milestones"
  | "market"
  | "audit";

export function TransactionDetailClient({
  detail,
  userRole,
  backPath,
}: TransactionDetailClientProps) {
  const router = useRouter();
  const isAdmin = userRole === "prudent_admin";
  const { transaction, metrics } = detail;

  const [activeTab, setActiveTab] = useState<TabKey>("monitoring");
  const [banner, setBanner] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Draft Report Form State
  const [observedMt, setObservedMt] = useState("");
  const [inspectionDate, setInspectionDate] = useState("2026-12-24");
  const [reportSummary, setReportSummary] = useState("");
  const [reportObservations, setReportObservations] = useState("");
  const [savingReport, setSavingReport] = useState(false);

  // Amendment Modal State
  const [amendingReport, setAmendingReport] = useState<MonitoringReport | null>(
    null
  );
  const [amendMt, setAmendMt] = useState("");
  const [amendSummary, setAmendSummary] = useState("");
  const [amendObservations, setAmendObservations] = useState("");
  const [amendReason, setAmendReason] = useState("");
  const [amendDate, setAmendDate] = useState("2026-12-24");

  // Manual Alert Form State
  const [alertSeverity, setAlertSeverity] = useState<
    "low" | "medium" | "high" | "critical"
  >("medium");
  const [alertTitle, setAlertTitle] = useState("");
  const [alertDesc, setAlertDesc] = useState("");

  // Recommendation Form State
  const [recTitle, setRecTitle] = useState("");
  const [recAction, setRecAction] = useState("");
  const [recPriority, setRecPriority] = useState<"standard" | "urgent">(
    "standard"
  );
  const [recAlertId, setRecAlertId] = useState("");

  // Repayment Form State
  const [repayAmount, setRepayAmount] = useState("");
  const [repayDate, setRepayDate] = useState("2026-12-24");
  const [repayRef, setRepayRef] = useState("");
  const [repayNotes, setRepayNotes] = useState("");

  // Milestone Form State
  const [msTitle, setMsTitle] = useState("");
  const [msTargetDate, setMsTargetDate] = useState("2027-03-15");
  const [msDesc, setMsDesc] = useState("");

  function showSuccess(text: string) {
    setBanner({ type: "success", text });
    router.refresh();
  }

  function showError(text: string) {
    setBanner({ type: "error", text });
  }

  async function handleSaveDraft(e: React.FormEvent) {
    e.preventDefault();
    setSavingReport(true);
    setBanner(null);
    try {
      const res = await fetch(`/api/transactions/${transaction.id}/reports`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          observed_procurement_mt: Number(observedMt),
          inspection_date: inspectionDate,
          summary: reportSummary,
          field_observations: reportObservations,
        }),
      });
      const payload = await res.json();
      if (!res.ok) {
        showError(payload.error ?? "Failed to save draft report.");
        return;
      }
      setObservedMt("");
      setReportSummary("");
      setReportObservations("");
      showSuccess(
        `Saved unverified draft ${payload.report.report_number}. Investors cannot see this record until you Verify & Publish.`
      );
    } catch {
      showError("Network error while saving draft report.");
    } finally {
      setSavingReport(false);
    }
  }

  async function handlePublishReport(reportId: string) {
    setBusyId(reportId);
    setBanner(null);
    try {
      const res = await fetch(`/api/reports/${reportId}/publish`, {
        method: "POST",
      });
      const payload = await res.json();
      if (!res.ok) {
        showError(payload.error ?? "Failed to publish report.");
        return;
      }
      const alertMsg = payload.triggeredAlert
        ? ` Automated risk alert triggered (${payload.shortfallPct}% shortfall exceeds threshold).`
        : "";
      showSuccess(
        `Verified and published ${payload.report.report_number}.${alertMsg}`
      );
    } catch {
      showError("Network error while publishing report.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleEvidenceUpload(
    reportId: string,
    fileList: FileList | null
  ) {
    if (!fileList || fileList.length === 0) return;
    const file = fileList[0];
    setBusyId(`upload-${reportId}`);
    setBanner(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("monitoring_report_id", reportId);
      formData.append("transaction_id", transaction.id);

      const res = await fetch("/api/evidence/upload", {
        method: "POST",
        body: formData,
      });
      const payload = await res.json();
      if (!res.ok) {
        showError(payload.error ?? "Failed to upload evidence file.");
        return;
      }
      showSuccess(`Uploaded supporting evidence: ${payload.evidence.file_name}.`);
    } catch {
      showError("Network error while uploading evidence.");
    } finally {
      setBusyId(null);
    }
  }

  function openAmendModal(report: MonitoringReport) {
    setAmendingReport(report);
    setAmendMt(String(report.observed_procurement_mt));
    setAmendSummary(report.summary);
    setAmendObservations(report.field_observations);
    setAmendDate(report.inspection_date);
    setAmendReason("");
  }

  async function handleAmendSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!amendingReport) return;
    setBusyId(`amend-${amendingReport.id}`);
    setBanner(null);
    try {
      const res = await fetch(`/api/reports/${amendingReport.id}/amend`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          observed_procurement_mt: Number(amendMt),
          summary: amendSummary,
          field_observations: amendObservations,
          inspection_date: amendDate,
          amendment_reason: amendReason,
        }),
      });
      const payload = await res.json();
      if (!res.ok) {
        showError(payload.error ?? "Failed to amend report.");
        return;
      }
      setAmendingReport(null);
      showSuccess(
        `Recorded amendment ${payload.report.report_number} linked to ${amendingReport.report_number}.`
      );
    } catch {
      showError("Network error while submitting amendment.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleCreateAlert(e: React.FormEvent) {
    e.preventDefault();
    setBusyId("create-alert");
    setBanner(null);
    try {
      const res = await fetch(`/api/transactions/${transaction.id}/alerts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          alert_type: "manual",
          severity: alertSeverity,
          title: alertTitle,
          description: alertDesc,
        }),
      });
      const payload = await res.json();
      if (!res.ok) {
        showError(payload.error ?? "Failed to create alert.");
        return;
      }
      setAlertTitle("");
      setAlertDesc("");
      showSuccess(`Created risk alert: ${payload.alert.title}.`);
    } catch {
      showError("Network error while creating alert.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleUpdateAlertStatus(
    alertId: string,
    status: "open" | "acknowledged" | "resolved"
  ) {
    setBusyId(`alert-${alertId}`);
    try {
      const res = await fetch(`/api/alerts/${alertId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) {
        const payload = await res.json();
        showError(payload.error ?? "Failed to update alert.");
        return;
      }
      showSuccess(`Alert status updated to ${status}.`);
    } finally {
      setBusyId(null);
    }
  }

  async function handleCreateRecommendation(e: React.FormEvent) {
    e.preventDefault();
    setBusyId("create-rec");
    setBanner(null);
    try {
      const res = await fetch(
        `/api/transactions/${transaction.id}/recommendations`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: recTitle,
            action_plan: recAction,
            priority: recPriority,
            risk_alert_id: recAlertId || null,
          }),
        }
      );
      const payload = await res.json();
      if (!res.ok) {
        showError(payload.error ?? "Failed to post recommendation.");
        return;
      }
      setRecTitle("");
      setRecAction("");
      setRecAlertId("");
      showSuccess(
        `Published recommendation "${payload.recommendation.title}" to Investor and Investee.`
      );
    } catch {
      showError("Network error while posting recommendation.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleRecordRepayment(e: React.FormEvent) {
    e.preventDefault();
    setBusyId("create-repayment");
    setBanner(null);
    try {
      const res = await fetch(`/api/transactions/${transaction.id}/repayments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount_ngn: Number(repayAmount),
          repayment_date: repayDate,
          payment_reference: repayRef,
          notes: repayNotes,
        }),
      });
      const payload = await res.json();
      if (!res.ok) {
        showError(payload.error ?? "Failed to record repayment.");
        return;
      }
      setRepayAmount("");
      setRepayRef("");
      setRepayNotes("");
      showSuccess(
        `Recorded repayment of ${formatNgn(Number(payload.repayment.amount_ngn))}. Remaining exposure: ${formatNgn(payload.outstandingAfter)}.`
      );
    } catch {
      showError("Network error while recording repayment.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleAddMilestone(e: React.FormEvent) {
    e.preventDefault();
    setBusyId("create-ms");
    setBanner(null);
    try {
      const res = await fetch(`/api/transactions/${transaction.id}/milestones`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: msTitle,
          target_date: msTargetDate,
          description: msDesc,
        }),
      });
      const payload = await res.json();
      if (!res.ok) {
        showError(payload.error ?? "Failed to add milestone.");
        return;
      }
      setMsTitle("");
      setMsDesc("");
      showSuccess(`Added milestone: ${payload.milestone.title}.`);
    } catch {
      showError("Network error while adding milestone.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleMilestoneStatus(
    milestoneId: string,
    status: "pending" | "in_progress" | "completed" | "delayed"
  ) {
    setBusyId(`ms-${milestoneId}`);
    try {
      const res = await fetch(`/api/milestones/${milestoneId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) {
        const payload = await res.json();
        showError(payload.error ?? "Failed to update milestone.");
        return;
      }
      showSuccess(`Milestone updated to ${status.replace("_", " ")}.`);
    } finally {
      setBusyId(null);
    }
  }

  const tabs: { key: TabKey; label: string; count?: number }[] = [
    {
      key: "monitoring",
      label: "Monitoring & Evidence",
      count: detail.reports.length,
    },
    {
      key: "risks",
      label: "Risks & Recommendations",
      count: detail.alerts.length + detail.recommendations.length,
    },
    { key: "repayments", label: "Repayments", count: detail.repayments.length },
    { key: "milestones", label: "Milestones", count: detail.milestones.length },
    { key: "market", label: "Market Intelligence" },
    { key: "audit", label: "Audit Trail", count: detail.auditLogs.length },
  ];

  const marketExposure = detail.marketPrice
    ? calculateMarketExposure(
        transaction,
        metrics.verifiedActualProcurementMt,
        detail.marketPrice
      )
    : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <Link
            href={backPath}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#475569] hover:text-[#0F2942]"
          >
            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
            Back to Portal
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl font-semibold tracking-tight text-[#1E293B]">
              {detail.investeeOrg?.name ?? "Transaction"}
            </h1>
            <span className="rounded border border-[#CBD5E1] bg-[#EDF2F7] px-2 py-0.5 font-mono text-xs font-medium text-[#0F2942]">
              {transaction.reference_code}
            </span>
            <TransactionStatusBadge status={transaction.status} />
          </div>
          <p className="mt-1 text-sm text-[#475569]">
            {transaction.commodity_name} | {transaction.commercial_activity}
          </p>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#64748B]">
            <span>
              Authorized Investor:{" "}
              <strong className="text-[#1E293B]">
                {detail.investorOrg?.name ?? "N/A"}
              </strong>
            </span>
            <span className="font-mono">
              Term: {formatShortDate(transaction.start_date)} to{" "}
              {formatShortDate(transaction.maturity_date)}
            </span>
            <span className="font-mono">
              Deviation Alert Threshold: {transaction.deviation_threshold_pct}%
            </span>
          </div>
        </div>
      </div>

      {banner ? (
        <div
          role="status"
          className={cn(
            "rounded-md border px-4 py-3 text-xs font-medium",
            banner.type === "success"
              ? "border-[#CBD5E1] border-l-[3px] border-l-[#1E6B45] bg-white text-[#1E293B]"
              : "border-[#CBD5E1] border-l-[3px] border-l-[#991B1B] bg-white text-[#991B1B]"
          )}
        >
          {banner.text}
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          label="Capital Deployed"
          value={formatNgn(metrics.capitalDeployedNgn)}
          sublabel="Total facility size"
        />
        <MetricCard
          label="Principal Repaid"
          value={formatNgn(metrics.principalRepaidNgn)}
          tone="verified"
          sublabel={`${metrics.repaymentProgressPct}% repaid`}
        />
        <MetricCard
          label="Outstanding Principal"
          value={formatNgn(metrics.outstandingPrincipalNgn)}
          sublabel="Remaining exposure"
        />
        <MetricCard
          label="Verified Procurement"
          value={`${metrics.verifiedActualProcurementMt} / ${metrics.expectedProcurementMt} MT`}
          tone={metrics.exceedsDeviationThreshold ? "risk" : "default"}
          sublabel={
            metrics.publishedReportCount === 0
              ? "No verified report published yet"
              : metrics.shortfallPct > 0
                ? `${metrics.shortfallPct}% shortfall (threshold ${transaction.deviation_threshold_pct}%)`
                : "On target"
          }
        />
      </div>

      {/* Tabs */}
      <div className="border-b border-[#E2E8F0]">
        <nav
          className="-mb-px flex gap-1 overflow-x-auto"
          aria-label="Transaction workspace tabs"
        >
          {tabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={cn(
                "flex items-center gap-1.5 whitespace-nowrap border-b-2 px-3 py-2.5 text-xs font-medium transition-colors",
                activeTab === tab.key
                  ? "border-[#0F2942] text-[#0F2942]"
                  : "border-transparent text-[#64748B] hover:border-[#CBD5E1] hover:text-[#1E293B]"
              )}
            >
              {tab.label}
              {tab.count !== undefined ? (
                <span className="rounded bg-[#F1F5F9] px-1.5 py-0.5 font-mono text-[10px] text-[#475569]">
                  {tab.count}
                </span>
              ) : null}
            </button>
          ))}
        </nav>
      </div>

      {/* TAB 1: MONITORING & EVIDENCE */}
      {activeTab === "monitoring" ? (
        <div className="space-y-6">
          {isAdmin ? (
            <form
              onSubmit={handleSaveDraft}
              className="space-y-4 rounded-lg border border-dashed border-[#CBD5E1] border-l-[3px] border-l-[#A16207] bg-white p-5"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <FileClock
                    className="h-4 w-4 text-[#A16207]"
                    strokeWidth={1.75}
                  />
                  <h2 className="text-sm font-semibold text-[#1E293B]">
                    Record New Monitoring Exercise (Saved as Draft)
                  </h2>
                </div>
                <StatusBadge variant="draft">Draft Workflow</StatusBadge>
              </div>
              <p className="text-xs text-[#475569]">
                New reports save as unverified drafts. They are hidden from investors and investees and excluded from procurement math until you click Verify &amp; Publish.
              </p>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#1E293B]">
                    Observed Procurement (MT)
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    step="any"
                    value={observedMt}
                    onChange={(e) => setObservedMt(e.target.value)}
                    placeholder={`Expected: ${transaction.expected_procurement_mt}`}
                    className="w-full rounded-md border border-[#CBD5E1] bg-white px-3 py-2 font-mono text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#1E293B]">
                    Inspection Date
                  </label>
                  <input
                    type="date"
                    required
                    value={inspectionDate}
                    onChange={(e) => setInspectionDate(e.target.value)}
                    className="w-full rounded-md border border-[#CBD5E1] bg-white px-3 py-2 font-mono text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#1E293B]">
                  Executive Summary
                </label>
                <input
                  type="text"
                  required
                  value={reportSummary}
                  onChange={(e) => setReportSummary(e.target.value)}
                  placeholder="Brief finding from field inspection"
                  className="w-full rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#1E293B]">
                  Detailed Field Observations
                </label>
                <textarea
                  required
                  rows={3}
                  value={reportObservations}
                  onChange={(e) => setReportObservations(e.target.value)}
                  placeholder="Physical count, storage conditions, moisture/quality checks, weighbridge notes."
                  className="w-full rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-sm"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={savingReport}
                  className="inline-flex items-center gap-2 rounded-md border border-[#0F2942] bg-white px-4 py-2 text-xs font-medium text-[#0F2942] transition-colors hover:bg-[#EDF2F7] active:scale-[0.98] disabled:opacity-60"
                >
                  {savingReport ? "Saving Draft..." : "Save as Draft"}
                </button>
              </div>
            </form>
          ) : null}

          <div className="space-y-4">
            {detail.reports.length === 0 ? (
              <div className="rounded-lg border border-[#E2E8F0] bg-white p-8 text-center text-sm text-[#64748B]">
                No verified monitoring reports have been published for this transaction yet.
              </div>
            ) : (
              detail.reports.map((report) => {
                const isDraft = report.status === "draft";
                const attachedFiles = detail.evidenceFiles.filter(
                  (f) => f.monitoring_report_id === report.id
                );

                return (
                  <div
                    key={report.id}
                    className={cn(
                      "rounded-lg border p-5",
                      isDraft
                        ? "border-dashed border-[#CBD5E1] border-l-[3px] border-l-[#A16207] bg-white"
                        : "border-[#E2E8F0] bg-white"
                    )}
                  >
                    <div className="flex flex-col justify-between gap-3 border-b border-[#E2E8F0]/80 pb-3 sm:flex-row sm:items-start">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <FileText
                            className={cn(
                              "h-4 w-4",
                              isDraft ? "text-[#A16207]" : "text-[#0F2942]"
                            )}
                            strokeWidth={1.75}
                          />
                          <span className="font-mono text-sm font-semibold text-[#1E293B]">
                            {report.report_number}
                          </span>
                          <ReportStatusBadge status={report.status} />
                        </div>
                        <p className="mt-1 font-mono text-xs text-[#64748B]">
                          Inspection: {formatShortDate(report.inspection_date)}
                          {report.published_at
                            ? ` | Published: ${formatTimestamp(report.published_at)}`
                            : ""}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {isAdmin && isDraft ? (
                          <button
                            type="button"
                            disabled={busyId === report.id}
                            onClick={() => handlePublishReport(report.id)}
                            className="inline-flex items-center gap-1.5 rounded-md bg-[#0F2942] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#1B3B5A] active:scale-[0.98] disabled:opacity-60"
                          >
                            <CheckCircle2
                              className="h-3.5 w-3.5"
                              strokeWidth={1.75}
                            />
                            {busyId === report.id
                              ? "Publishing..."
                              : "Verify & Publish"}
                          </button>
                        ) : null}

                        {isAdmin && !isDraft ? (
                          <button
                            type="button"
                            onClick={() => openAmendModal(report)}
                            className="rounded-md border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-medium text-[#0F2942] hover:bg-[#EDF2F7]"
                          >
                            Amend Record
                          </button>
                        ) : null}
                      </div>
                    </div>

                    {isDraft ? (
                      <div className="mt-3 flex items-center gap-2 rounded-md border border-[#E2E8F0] bg-[#F7F9FB] px-3 py-2 text-xs text-[#475569]">
                        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#A16207]" aria-hidden="true" />
                        <span>
                          Unverified Draft: Hidden from Investor and Investee portals and excluded from all procurement shortfall and exposure metrics.
                        </span>
                      </div>
                    ) : null}

                    {report.amendment_reason ? (
                      <div className="mt-3 rounded-md border border-[#CBD5E1] bg-[#EDF2F7] px-3 py-2 text-xs text-[#0F2942]">
                        <strong>Amendment reason:</strong>{" "}
                        {report.amendment_reason}
                      </div>
                    ) : null}

                    <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-4">
                      <div className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-3">
                        <p className="text-[11px] uppercase tracking-wide text-[#64748B]">
                          Observed Volume
                        </p>
                        <p className="mt-1 font-mono text-base font-semibold text-[#1E293B]">
                          {report.observed_procurement_mt} MT
                        </p>
                      </div>
                      <div className="sm:col-span-3">
                        <p className="text-sm font-medium text-[#1E293B]">
                          {report.summary}
                        </p>
                        <p className="mt-1 text-xs leading-relaxed text-[#475569]">
                          {report.field_observations}
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 border-t border-[#E2E8F0]/80 pt-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="flex items-center gap-1.5 text-xs font-semibold text-[#1E293B]">
                          <Paperclip className="h-3.5 w-3.5" strokeWidth={1.75} />
                          Supporting Evidence ({attachedFiles.length})
                        </p>

                        {isAdmin ? (
                          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1 text-xs font-medium text-[#0F2942] hover:bg-[#EDF2F7]">
                            <Upload className="h-3 w-3" strokeWidth={1.75} />
                            {busyId === `upload-${report.id}`
                              ? "Uploading..."
                              : "Upload File"}
                            <input
                              type="file"
                              className="hidden"
                              accept=".pdf,.png,.jpg,.jpeg,.webp,.csv,.xlsx,.docx,.txt"
                              onChange={(e) => {
                                handleEvidenceUpload(report.id, e.target.files);
                                e.target.value = "";
                              }}
                            />
                          </label>
                        ) : null}
                      </div>

                      {attachedFiles.length === 0 ? (
                        <p className="mt-2 text-xs text-[#64748B]">
                          No evidence files attached to this report yet.
                        </p>
                      ) : (
                        <div className="mt-2 flex flex-wrap gap-2">
                          {attachedFiles.map((file) => (
                            <a
                              key={file.id}
                              href={`/api/evidence/${file.id}/download`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1.5 rounded-md border border-[#CBD5E1] bg-[#F8FAFC] px-2.5 py-1.5 text-xs font-medium text-[#0F2942] hover:bg-[#EDF2F7]"
                            >
                              <Download
                                className="h-3 w-3"
                                strokeWidth={1.75}
                              />
                              <span>{file.file_name}</span>
                              <span className="font-mono text-[10px] text-[#64748B]">
                                ({Math.max(1, Math.round(file.file_size_bytes / 1024))} KB)
                              </span>
                            </a>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      ) : null}

      {/* TAB 2: RISKS & RECOMMENDATIONS */}
      {activeTab === "risks" ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="space-y-4">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-[#1E293B]">
              <AlertTriangle
                className="h-4 w-4 text-[#991B1B]"
                strokeWidth={1.75}
              />
              Risk Alerts ({detail.alerts.length})
            </h2>

            {isAdmin ? (
              <form
                onSubmit={handleCreateAlert}
                className="space-y-3 rounded-lg border border-[#E2E8F0] bg-white p-4"
              >
                <p className="text-xs font-semibold text-[#1E293B]">
                  Log Manual Risk Alert
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <select
                    value={alertSeverity}
                    onChange={(e) =>
                      setAlertSeverity(
                        e.target.value as "low" | "medium" | "high" | "critical"
                      )
                    }
                    className="rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="critical">Critical</option>
                  </select>
                  <input
                    type="text"
                    required
                    placeholder="Alert title"
                    value={alertTitle}
                    onChange={(e) => setAlertTitle(e.target.value)}
                    className="rounded-md border border-[#CBD5E1] px-2.5 py-1.5 text-xs sm:col-span-2"
                  />
                </div>
                <textarea
                  required
                  rows={2}
                  placeholder="Describe the risk condition and evidence."
                  value={alertDesc}
                  onChange={(e) => setAlertDesc(e.target.value)}
                  className="w-full rounded-md border border-[#CBD5E1] px-2.5 py-1.5 text-xs"
                />
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={busyId === "create-alert"}
                    className="rounded-md border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-medium text-[#1E293B] hover:bg-[#F1F5F9]"
                  >
                    Create Alert
                  </button>
                </div>
              </form>
            ) : null}

            {detail.alerts.length === 0 ? (
              <div className="rounded-lg border border-[#E2E8F0] bg-white p-6 text-center text-xs text-[#64748B]">
                No risk alerts recorded for this transaction.
              </div>
            ) : (
              detail.alerts.map((alert) => (
                <div
                  key={alert.id}
                  className="rounded-lg border border-[#E2E8F0] border-l-[3px] border-l-[#991B1B] bg-white p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <p className="text-xs font-semibold text-[#1E293B]">
                      {alert.title}
                    </p>
                    <div className="flex items-center gap-1.5">
                      {alert.is_automated ? (
                        <StatusBadge variant="navy">Automated</StatusBadge>
                      ) : null}
                      <AlertSeverityBadge severity={alert.severity} />
                      <AlertStatusBadge status={alert.status} />
                    </div>
                  </div>
                  <p className="mt-2 text-xs text-[#475569]">
                    {alert.description}
                  </p>
                  {isAdmin ? (
                    <div className="mt-3 flex gap-2">
                      {alert.status === "open" ? (
                        <button
                          type="button"
                          onClick={() =>
                            handleUpdateAlertStatus(alert.id, "acknowledged")
                          }
                          className="rounded border border-[#CBD5E1] bg-white px-2 py-1 text-[11px] font-medium text-[#0F2942] hover:bg-[#EDF2F7]"
                        >
                          Acknowledge
                        </button>
                      ) : null}
                      {alert.status !== "resolved" ? (
                        <button
                          type="button"
                          onClick={() =>
                            handleUpdateAlertStatus(alert.id, "resolved")
                          }
                          className="rounded border border-[#CBD5E1] bg-white px-2 py-1 text-[11px] font-medium text-[#0F2942] hover:bg-[#EDF2F7]"
                        >
                          Mark Resolved
                        </button>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              ))
            )}
          </div>

          <div className="space-y-4">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-[#1E293B]">
              <CheckCircle2
                className="h-4 w-4 text-[#0F2942]"
                strokeWidth={1.75}
              />
              Prudent Recommendations ({detail.recommendations.length})
            </h2>

            {isAdmin ? (
              <form
                onSubmit={handleCreateRecommendation}
                className="space-y-3 rounded-lg border border-[#E2E8F0] bg-white p-4"
              >
                <p className="text-xs font-semibold text-[#1E293B]">
                  Publish Mitigation Recommendation
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <select
                    value={recPriority}
                    onChange={(e) =>
                      setRecPriority(e.target.value as "standard" | "urgent")
                    }
                    className="rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs"
                  >
                    <option value="standard">Standard</option>
                    <option value="urgent">Urgent</option>
                  </select>
                  <input
                    type="text"
                    required
                    placeholder="Recommendation title"
                    value={recTitle}
                    onChange={(e) => setRecTitle(e.target.value)}
                    className="rounded-md border border-[#CBD5E1] px-2.5 py-1.5 text-xs sm:col-span-2"
                  />
                </div>
                {detail.alerts.length > 0 ? (
                  <select
                    value={recAlertId}
                    onChange={(e) => setRecAlertId(e.target.value)}
                    className="w-full rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs"
                  >
                    <option value="">Link to alert (optional)</option>
                    {detail.alerts.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.title}
                      </option>
                    ))}
                  </select>
                ) : null}
                <textarea
                  required
                  rows={2}
                  placeholder="Recommended mitigation action visible to both Investor and Investee."
                  value={recAction}
                  onChange={(e) => setRecAction(e.target.value)}
                  className="w-full rounded-md border border-[#CBD5E1] px-2.5 py-1.5 text-xs"
                />
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={busyId === "create-rec"}
                    className="rounded-md bg-[#0F2942] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#1B3B5A]"
                  >
                    Publish Recommendation
                  </button>
                </div>
              </form>
            ) : null}

            {detail.recommendations.length === 0 ? (
              <div className="rounded-lg border border-[#E2E8F0] bg-white p-6 text-center text-xs text-[#64748B]">
                No recommendations posted yet.
              </div>
            ) : (
              detail.recommendations.map((rec) => (
                <div
                  key={rec.id}
                  className="rounded-lg border border-[#E2E8F0] bg-white p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-semibold text-[#1E293B]">
                      {rec.title}
                    </p>
                    <StatusBadge
                      variant={rec.priority === "urgent" ? "risk" : "navy"}
                      className="capitalize"
                    >
                      {rec.priority}
                    </StatusBadge>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-[#475569]">
                    {rec.action_plan}
                  </p>
                  <p className="mt-2 font-mono text-[10px] text-[#64748B]">
                    Posted {formatTimestamp(rec.created_at)}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      ) : null}

      {/* TAB 3: REPAYMENTS */}
      {activeTab === "repayments" ? (
        <div className="space-y-5">
          {isAdmin && metrics.outstandingPrincipalNgn > 0 ? (
            <form
              onSubmit={handleRecordRepayment}
              className="space-y-3 rounded-lg border border-[#E2E8F0] bg-white p-5"
            >
              <h2 className="text-sm font-semibold text-[#1E293B]">
                Record Principal Repayment
              </h2>
              <p className="text-xs text-[#64748B]">
                Current outstanding balance:{" "}
                <strong className="font-mono text-[#1E293B]">
                  {formatNgn(metrics.outstandingPrincipalNgn)}
                </strong>
              </p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                <input
                  type="number"
                  required
                  min="1"
                  max={metrics.outstandingPrincipalNgn}
                  step="any"
                  placeholder="Amount (₦)"
                  value={repayAmount}
                  onChange={(e) => setRepayAmount(e.target.value)}
                  className="rounded-md border border-[#CBD5E1] px-3 py-2 font-mono text-sm"
                />
                <input
                  type="date"
                  required
                  value={repayDate}
                  onChange={(e) => setRepayDate(e.target.value)}
                  className="rounded-md border border-[#CBD5E1] px-3 py-2 font-mono text-sm"
                />
                <input
                  type="text"
                  required
                  placeholder="Payment reference"
                  value={repayRef}
                  onChange={(e) => setRepayRef(e.target.value)}
                  className="rounded-md border border-[#CBD5E1] px-3 py-2 font-mono text-sm"
                />
                <input
                  type="text"
                  placeholder="Notes (optional)"
                  value={repayNotes}
                  onChange={(e) => setRepayNotes(e.target.value)}
                  className="rounded-md border border-[#CBD5E1] px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={busyId === "create-repayment"}
                  className="rounded-md bg-[#0F2942] px-4 py-2 text-xs font-medium text-white hover:bg-[#1B3B5A]"
                >
                  Record Repayment
                </button>
              </div>
            </form>
          ) : null}

          <div className="overflow-hidden rounded-lg border border-[#E2E8F0] bg-white">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-[#E2E8F0] text-left text-sm">
                <thead className="bg-[#F8FAFC] text-xs font-medium uppercase tracking-wide text-[#64748B]">
                  <tr>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Reference</th>
                    <th className="px-4 py-3 text-right">Amount</th>
                    <th className="px-4 py-3">Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {detail.repayments.length === 0 ? (
                    <tr>
                      <td
                        colSpan={4}
                        className="px-4 py-8 text-center text-xs text-[#64748B]"
                      >
                        No principal repayments recorded yet.
                      </td>
                    </tr>
                  ) : (
                    detail.repayments.map((rep) => (
                      <tr key={rep.id}>
                        <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-[#475569]">
                          {formatShortDate(rep.repayment_date)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-[#0F2942]">
                          {rep.payment_reference}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums text-xs font-semibold text-[#1E293B]">
                          {formatNgn(Number(rep.amount_ngn))}
                        </td>
                        <td className="px-4 py-3 text-xs text-[#475569]">
                          {rep.notes ?? "-"}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : null}

      {/* TAB 4: MILESTONES */}
      {activeTab === "milestones" ? (
        <div className="space-y-5">
          {isAdmin ? (
            <form
              onSubmit={handleAddMilestone}
              className="space-y-3 rounded-lg border border-[#E2E8F0] bg-white p-4"
            >
              <p className="text-xs font-semibold text-[#1E293B]">
                Add Milestone
              </p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <input
                  type="text"
                  required
                  placeholder="Milestone title"
                  value={msTitle}
                  onChange={(e) => setMsTitle(e.target.value)}
                  className="rounded-md border border-[#CBD5E1] px-3 py-2 text-xs"
                />
                <input
                  type="date"
                  required
                  value={msTargetDate}
                  onChange={(e) => setMsTargetDate(e.target.value)}
                  className="rounded-md border border-[#CBD5E1] px-3 py-2 font-mono text-xs"
                />
                <input
                  type="text"
                  placeholder="Description (optional)"
                  value={msDesc}
                  onChange={(e) => setMsDesc(e.target.value)}
                  className="rounded-md border border-[#CBD5E1] px-3 py-2 text-xs"
                />
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={busyId === "create-ms"}
                  className="inline-flex items-center gap-1 rounded-md bg-[#0F2942] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#1B3B5A]"
                >
                  <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
                  Add Milestone
                </button>
              </div>
            </form>
          ) : null}

          <div className="space-y-3">
            {detail.milestones.length === 0 ? (
              <div className="rounded-lg border border-[#E2E8F0] bg-white p-6 text-center text-xs text-[#64748B]">
                No milestones defined for this transaction.
              </div>
            ) : (
              detail.milestones.map((ms) => (
                <div
                  key={ms.id}
                  className="flex flex-col justify-between gap-3 rounded-lg border border-[#E2E8F0] bg-white p-4 sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium text-[#1E293B]">
                        {ms.title}
                      </p>
                      <MilestoneStatusBadge status={ms.status} />
                    </div>
                    {ms.description ? (
                      <p className="mt-1 text-xs text-[#475569]">
                        {ms.description}
                      </p>
                    ) : null}
                    <p className="mt-1 font-mono text-[11px] text-[#64748B]">
                      Target date: {formatShortDate(ms.target_date)}
                    </p>
                  </div>
                  {isAdmin ? (
                    <select
                      value={ms.status}
                      disabled={busyId === `ms-${ms.id}`}
                      onChange={(e) =>
                        handleMilestoneStatus(
                          ms.id,
                          e.target.value as
                            | "pending"
                            | "in_progress"
                            | "completed"
                            | "delayed"
                        )
                      }
                      className="rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs"
                    >
                      <option value="pending">Pending</option>
                      <option value="in_progress">In Progress</option>
                      <option value="completed">Completed</option>
                      <option value="delayed">Delayed</option>
                    </select>
                  ) : null}
                </div>
              ))
            )}
          </div>
        </div>
      ) : null}

      {/* TAB 5: MARKET INTELLIGENCE */}
      {activeTab === "market" ? (
        <div className="space-y-5">
          {!detail.marketPrice || !marketExposure ? (
            <div className="rounded-lg border border-[#E2E8F0] bg-white p-8 text-center text-sm text-[#64748B]">
              No market price benchmark is configured for {transaction.commodity_name} yet.
            </div>
          ) : (
            <>
              <div className="rounded-lg border border-[#E2E8F0] bg-white p-5">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-sm font-semibold text-[#1E293B]">
                        {detail.marketPrice.commodity_name} Benchmark Price
                      </h2>
                      <StatusBadge
                        variant={
                          detail.marketPrice.is_simulated ? "neutral" : "verified"
                        }
                      >
                        {detail.marketPrice.is_simulated
                          ? "Simulated / Reference Data"
                          : "Live Market Data"}
                      </StatusBadge>
                    </div>
                    <p className="mt-1 text-xs text-[#64748B]">
                      Source: {detail.marketPrice.source_name} | Unit:{" "}
                      {detail.marketPrice.unit}
                    </p>
                    <p className="mt-0.5 tabular-nums text-xs text-[#64748B]">
                      Last updated: {formatTimestamp(detail.marketPrice.fetched_at)}{" "}
                      | FX: 1 USD = {formatNgn(Number(detail.marketPrice.fx_rate_usd_ngn))}
                    </p>
                  </div>
                  <div className="text-left sm:text-right">
                    <p className="tabular-nums text-2xl font-semibold tracking-tight text-[#1E293B]">
                      {formatNgn(marketExposure.prevailingPriceNgnPerMt)}
                    </p>
                    <p className="tabular-nums text-xs text-[#475569]">
                      {formatUsd(marketExposure.prevailingPriceUsdPerMt)} per MT
                    </p>
                  </div>
                </div>

                {isPriceStale(detail.marketPrice.fetched_at, 12) ? (
                  <div className="mt-3 flex items-center gap-2 rounded-md border border-[#E2E8F0] bg-[#F7F9FB] px-3 py-2 text-xs text-[#475569]">
                    <span
                      className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#A16207]"
                      aria-hidden="true"
                    />
                    Cached snapshot is older than 12 hours. Refresh market data from the Prudent portal when external feeds are reachable.
                  </div>
                ) : null}

                {marketExposure.isAdversePriceAlertTriggered ? (
                  <div className="mt-3 flex items-center gap-2 rounded-md border border-[#E2E8F0] border-l-[3px] border-l-[#991B1B] bg-white px-3 py-2 text-xs text-[#991B1B]">
                    Prevailing market price is{" "}
                    {marketExposure.priceDropBelowProjectedPct.toFixed(1)}% below
                    projected selling price (exceeds the{" "}
                    {transaction.price_alert_threshold_pct ?? 10}% threshold).
                  </div>
                ) : null}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <MetricCard
                  label="Procurement Price"
                  value={
                    marketExposure.procurementPriceNgnPerMt !== null
                      ? formatNgn(marketExposure.procurementPriceNgnPerMt)
                      : "N/A"
                  }
                  sublabel="Per metric tonne"
                />
                <MetricCard
                  label="Projected Selling Price"
                  value={
                    marketExposure.projectedSellingPriceNgnPerMt !== null
                      ? formatNgn(marketExposure.projectedSellingPriceNgnPerMt)
                      : "N/A"
                  }
                  sublabel="Target exit price per MT"
                />
                <MetricCard
                  label="Est. Unit Margin"
                  value={
                    marketExposure.estimatedUnitMarginNgn !== null
                      ? formatNgn(marketExposure.estimatedUnitMarginNgn)
                      : "N/A"
                  }
                  tone={
                    marketExposure.estimatedUnitMarginNgn !== null &&
                    marketExposure.estimatedUnitMarginNgn < 0
                      ? "risk"
                      : "verified"
                  }
                  sublabel={
                    marketExposure.estimatedMarginPct !== null
                      ? `${marketExposure.estimatedMarginPct}% vs procurement cost`
                      : "Prevailing minus procurement"
                  }
                />
                <MetricCard
                  label="Est. Inventory Value"
                  value={formatNgn(marketExposure.estimatedInventoryValueNgn)}
                  sublabel={`Based on ${marketExposure.valuationVolumeMt} MT`}
                />
              </div>

              <MarketPriceChart
                commodityName={detail.marketPrice.commodity_name}
                history={detail.priceHistory}
                isSimulated={detail.marketPrice.is_simulated}
              />
            </>
          )}
        </div>
      ) : null}

      {/* TAB 6: AUDIT TRAIL */}
      {activeTab === "audit" ? (
        <div className="overflow-hidden rounded-lg border border-[#E2E8F0] bg-white">
          <div className="flex items-center gap-2 border-b border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-xs font-semibold text-[#1E293B]">
            <ClipboardList className="h-4 w-4" strokeWidth={1.75} />
            Transaction Activity &amp; Verification Log
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-[#E2E8F0] text-left text-sm">
              <thead className="bg-[#F8FAFC] text-xs font-medium uppercase tracking-wide text-[#64748B]">
                <tr>
                  <th className="px-4 py-3">Timestamp</th>
                  <th className="px-4 py-3">Action</th>
                  <th className="px-4 py-3">Summary</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {detail.auditLogs.length === 0 ? (
                  <tr>
                    <td
                      colSpan={3}
                      className="px-4 py-8 text-center text-xs text-[#64748B]"
                    >
                      No audit events logged yet.
                    </td>
                  </tr>
                ) : (
                  detail.auditLogs.map((log) => (
                    <tr key={log.id}>
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-[#64748B]">
                        {formatTimestamp(log.created_at)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <StatusBadge
                          variant={
                            log.action.includes("alert")
                              ? "risk"
                              : log.action.includes("publish") ||
                                  log.action.includes("repayment")
                                ? "verified"
                                : log.action.includes("draft")
                                  ? "draft"
                                  : "navy"
                          }
                        >
                          {log.action.replaceAll("_", " ")}
                        </StatusBadge>
                      </td>
                      <td className="px-4 py-3 text-xs text-[#475569]">
                        {log.summary}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      {/* Amend Modal */}
      {amendingReport ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1E293B]/45 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg rounded-lg border border-[#E2E8F0] bg-white p-6 shadow-lg">
            <h3 className="text-base font-semibold text-[#1E293B]">
              Amend Published Report ({amendingReport.report_number})
            </h3>
            <p className="mt-1 text-xs text-[#64748B]">
              The original report remains preserved in history. This creates a linked verified amendment.
            </p>
            <form onSubmit={handleAmendSubmit} className="mt-4 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#1E293B]">
                    Corrected Volume (MT)
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    step="any"
                    value={amendMt}
                    onChange={(e) => setAmendMt(e.target.value)}
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 font-mono text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#1E293B]">
                    Inspection Date
                  </label>
                  <input
                    type="date"
                    required
                    value={amendDate}
                    onChange={(e) => setAmendDate(e.target.value)}
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 font-mono text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#1E293B]">
                  Reason for Amendment
                </label>
                <input
                  type="text"
                  required
                  value={amendReason}
                  onChange={(e) => setAmendReason(e.target.value)}
                  placeholder="e.g., Recount confirmed updated weighbridge receipt"
                  className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#1E293B]">
                  Updated Summary
                </label>
                <input
                  type="text"
                  required
                  value={amendSummary}
                  onChange={(e) => setAmendSummary(e.target.value)}
                  className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#1E293B]">
                  Updated Field Observations
                </label>
                <textarea
                  required
                  rows={3}
                  value={amendObservations}
                  onChange={(e) => setAmendObservations(e.target.value)}
                  className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAmendingReport(null)}
                  className="rounded-md border border-[#CBD5E1] px-3 py-1.5 text-xs font-medium text-[#475569]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busyId === `amend-${amendingReport.id}`}
                  className="rounded-md bg-[#0F2942] px-4 py-1.5 text-xs font-medium text-white hover:bg-[#1B3B5A]"
                >
                  Publish Amendment
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
