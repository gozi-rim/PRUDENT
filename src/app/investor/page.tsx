import Link from "next/link";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { requireUserContext } from "@/lib/auth";
import { fetchMarketIntelligence, fetchPortfolioSnapshot } from "@/lib/data";
import { formatNgn } from "@/lib/metrics";
import { MarketOverviewSection } from "@/components/market-overview-section";
import { MetricCard } from "@/components/metric-card";
import { PortalShell } from "@/components/portal-shell";
import { AlertSeverityBadge } from "@/components/status-badge";
import { TransactionsTable } from "@/components/transactions-table";

export default async function InvestorDashboardPage() {
  const context = await requireUserContext(["investor"]);
  const snapshot = await fetchPortfolioSnapshot();
  const commodityCodes = Array.from(
    new Set(snapshot.rows.map((r) => r.transaction.commodity_code))
  );
  const market =
    commodityCodes.length > 0
      ? await fetchMarketIntelligence(commodityCodes)
      : { prices: [], historyByCode: {} };

  return (
    <PortalShell
      role={context.profile.role}
      fullName={context.profile.full_name}
      organizationName={context.organization.name}
    >
      <div className="space-y-6">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#1E293B]">
            {context.organization.name} Portfolio
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            Consolidated oversight of transactions contractually shared with your organization.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <MetricCard
            label="Total Capital Deployed"
            value={formatNgn(snapshot.portfolio.totalCapitalDeployedNgn)}
            sublabel={`${snapshot.rows.length} assigned transactions`}
          />
          <MetricCard
            label="Total Principal Repaid"
            value={formatNgn(snapshot.portfolio.totalPrincipalRepaidNgn)}
            tone="verified"
            sublabel="Verified repayments"
          />
          <MetricCard
            label="Total Outstanding Exposure"
            value={formatNgn(snapshot.portfolio.totalOutstandingExposureNgn)}
            sublabel="Live exposure balance"
          />
          <MetricCard
            label="Active Risk Alerts"
            value={String(snapshot.openAlerts.length)}
            tone={snapshot.openAlerts.length > 0 ? "risk" : "default"}
            sublabel={`${snapshot.portfolio.atRiskTransactionCount} transaction(s) flagged`}
          />
        </div>

        {market.prices.length > 0 ? (
          <MarketOverviewSection
            prices={market.prices}
            canRefresh={false}
            title="Relevant Commodity Market Prices"
          />
        ) : null}

        <section className="space-y-3">
          <h2 className="text-sm font-semibold text-[#1E293B]">
            Assigned Transactions
          </h2>
          <TransactionsTable
            rows={snapshot.rows}
            emptyMessage="No transactions are currently assigned to your account."
          />
        </section>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <section className="rounded-lg border border-[#E2E8F0] bg-white p-5">
            <div className="mb-4 flex items-center gap-2 border-b border-[#E2E8F0] pb-3">
              <AlertTriangle
                className="h-4 w-4 text-[#991B1B]"
                strokeWidth={1.75}
              />
              <h2 className="text-sm font-semibold text-[#1E293B]">
                Portfolio Risk Alerts
              </h2>
            </div>

            {snapshot.openAlerts.length === 0 ? (
              <p className="py-4 text-center text-xs text-[#64748B]">
                No open risk alerts on your portfolio.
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
                        className="text-xs font-medium text-[#0F2942] underline underline-offset-2"
                      >
                        View Transaction
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-lg border border-[#E2E8F0] bg-white p-5">
            <div className="mb-4 flex items-center gap-2 border-b border-[#E2E8F0] pb-3">
              <CheckCircle2
                className="h-4 w-4 text-[#0F2942]"
                strokeWidth={1.75}
              />
              <h2 className="text-sm font-semibold text-[#1E293B]">
                Prudent Recommendations
              </h2>
            </div>

            {snapshot.recommendations.length === 0 ? (
              <p className="py-4 text-center text-xs text-[#64748B]">
                No active recommendations published yet.
              </p>
            ) : (
              <div className="space-y-3">
                {snapshot.recommendations.map((rec) => (
                  <div
                    key={rec.id}
                    className="rounded-md border border-[#E2E8F0] bg-[#F7F9FB] p-4"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-semibold text-[#1E293B]">
                        {rec.title}
                      </p>
                      <span className="rounded border border-[#CBD5E1] bg-white px-2 py-0.5 text-[11px] font-medium capitalize text-[#0F2942]">
                        {rec.priority}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-[#64748B]">
                      {rec.investee_name} ({rec.reference_code})
                    </p>
                    <p className="mt-2 text-xs text-[#475569]">
                      {rec.action_plan}
                    </p>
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
