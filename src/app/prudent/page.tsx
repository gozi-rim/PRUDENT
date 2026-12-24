import Link from "next/link";
import { AlertTriangle, FileClock } from "lucide-react";
import { requireUserContext } from "@/lib/auth";
import { fetchMarketIntelligence, fetchPortfolioSnapshot } from "@/lib/data";
import { formatNgn } from "@/lib/metrics";
import { createClient } from "@/lib/supabase/server";
import { formatShortDate } from "@/lib/utils";
import { MarketOverviewSection } from "@/components/market-overview-section";
import { MetricCard } from "@/components/metric-card";
import { NewTransactionModal } from "@/components/new-transaction-modal";
import { PortalShell } from "@/components/portal-shell";
import { AlertSeverityBadge, ReportStatusBadge } from "@/components/status-badge";
import { TransactionsTable } from "@/components/transactions-table";
import type { Organization } from "@/types/database";

export default async function PrudentDashboardPage() {
  const context = await requireUserContext(["prudent_admin"]);
  const snapshot = await fetchPortfolioSnapshot();
  const market = await fetchMarketIntelligence();

  const supabase = await createClient();
  const { data: orgsData } = await supabase
    .from("organizations")
    .select("*")
    .order("name");
  const orgs = (orgsData ?? []) as Organization[];
  const investees = orgs.filter((o) => o.type === "investee");
  const investors = orgs.filter((o) => o.type === "investor");

  return (
    <PortalShell
      role={context.profile.role}
      fullName={context.profile.full_name}
      organizationName={context.organization.name}
    >
      <div className="space-y-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-[#1E293B]">
              Management Overview
            </h1>
            <p className="mt-1 text-sm text-[#475569]">
              Monitor active facilities, review unverified draft reports, and manage portfolio exposure.
            </p>
          </div>
          <NewTransactionModal investees={investees} investors={investors} />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <MetricCard
            label="Capital Deployed"
            value={formatNgn(snapshot.portfolio.totalCapitalDeployedNgn)}
            sublabel={`${snapshot.rows.length} total transactions`}
          />
          <MetricCard
            label="Principal Repaid"
            value={formatNgn(snapshot.portfolio.totalPrincipalRepaidNgn)}
            tone="verified"
            sublabel="Verified settlements"
          />
          <MetricCard
            label="Outstanding Exposure"
            value={formatNgn(snapshot.portfolio.totalOutstandingExposureNgn)}
            sublabel="Dynamic balance"
          />
          <MetricCard
            label="Open Risk Alerts"
            value={String(snapshot.openAlerts.length)}
            tone={snapshot.openAlerts.length > 0 ? "risk" : "default"}
            sublabel="Require attention"
          />
          <MetricCard
            label="Pending Drafts"
            value={String(snapshot.draftReports.length)}
            tone={snapshot.draftReports.length > 0 ? "draft" : "default"}
            sublabel="Hidden from investors"
          />
        </div>

        <MarketOverviewSection
          prices={market.prices}
          canRefresh={true}
          title="Commodity Market Intelligence"
        />

        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#1E293B]">
              Monitored Transactions
            </h2>
            <span className="text-xs text-[#64748B]">
              Draft reports are excluded from verified procurement figures
            </span>
          </div>
          <TransactionsTable rows={snapshot.rows} />
        </section>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <section className="rounded-lg border border-[#E2E8F0] bg-white p-5">
            <div className="mb-4 flex items-center justify-between border-b border-[#E2E8F0] pb-3">
              <div className="flex items-center gap-2">
                <FileClock
                  className="h-4 w-4 text-[#A16207]"
                  strokeWidth={1.75}
                />
                <h2 className="text-sm font-semibold text-[#1E293B]">
                  Pending Draft Monitoring Reports
                </h2>
              </div>
              <span className="font-mono text-xs text-[#64748B]">
                {snapshot.draftReports.length}
              </span>
            </div>

            {snapshot.draftReports.length === 0 ? (
              <p className="py-4 text-center text-xs text-[#64748B]">
                No unverified draft reports waiting for review.
              </p>
            ) : (
              <div className="space-y-3">
                {snapshot.draftReports.map((draft) => (
                  <div
                    key={draft.id}
                    className="rounded-md border border-dashed border-[#CBD5E1] border-l-[3px] border-l-[#A16207] bg-white p-4"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="tabular-nums text-xs font-semibold text-[#1E293B]">
                          {draft.report_number}
                        </p>
                        <p className="text-xs text-[#475569]">
                          {draft.investee_name} ({draft.reference_code})
                        </p>
                      </div>
                      <ReportStatusBadge status={draft.status} />
                    </div>
                    <p className="mt-2 text-xs text-[#475569]">{draft.summary}</p>
                    <div className="mt-3 flex items-center justify-between text-xs">
                      <span className="tabular-nums text-[#64748B]">
                        Observed: {draft.observed_procurement_mt} MT |{" "}
                        {formatShortDate(draft.inspection_date)}
                      </span>
                      <Link
                        href={`/transactions/${draft.transaction_id}`}
                        className="font-medium text-[#0F2942] underline underline-offset-2 hover:text-[#1B3B5A]"
                      >
                        Review &amp; Publish
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-lg border border-[#E2E8F0] bg-white p-5">
            <div className="mb-4 flex items-center justify-between border-b border-[#E2E8F0] pb-3">
              <div className="flex items-center gap-2">
                <AlertTriangle
                  className="h-4 w-4 text-[#991B1B]"
                  strokeWidth={1.75}
                />
                <h2 className="text-sm font-semibold text-[#1E293B]">
                  Open Risk Alerts
                </h2>
              </div>
              <span className="font-mono text-xs text-[#64748B]">
                {snapshot.openAlerts.length}
              </span>
            </div>

            {snapshot.openAlerts.length === 0 ? (
              <p className="py-4 text-center text-xs text-[#64748B]">
                No open risk alerts across the portfolio.
              </p>
            ) : (
              <div className="space-y-3">
                {snapshot.openAlerts.map((alert) => (
                  <div
                    key={alert.id}
                    className="rounded-md border border-[#E2E8F0] border-l-[3px] border-l-[#991B1B] bg-white p-4"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-semibold text-[#1E293B]">
                          {alert.title}
                        </p>
                        <p className="text-xs text-[#475569]">
                          {alert.investee_name} ({alert.reference_code})
                        </p>
                      </div>
                      <AlertSeverityBadge severity={alert.severity} />
                    </div>
                    <p className="mt-2 text-xs text-[#475569]">
                      {alert.description}
                    </p>
                    <div className="mt-3 flex justify-end">
                      <Link
                        href={`/transactions/${alert.transaction_id}`}
                        className="text-xs font-medium text-[#0F2942] underline underline-offset-2 hover:text-[#1B3B5A]"
                      >
                        Open Transaction
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </PortalShell>
  );
}
